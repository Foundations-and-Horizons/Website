(function(root) {
'use strict';
const KEYS={profile:'barn-ready-profile-v1',entries:'barn-ready-entries-v1',rodeos:'barn-ready-rodeos-v1',barrelRuns:'turn-burn-runs',horses:'turn-burn-horses',travel:'turn-burn-travel',arenaInfo:'turn-burn-arena-info'};
const groups=['entries','rodeos','barrelRuns','horses','travel'];
const forbidden=new Set(['__proto__','constructor','prototype']);
const strings=new Set(['id','date','startDate','endDate','name','event','eventId','rodeoName','arena','rodeoId','horseId','status','kind','round','notes','technique','videoLink','category','role','type','partner','stock','hazer','registeredName','contractor','ground','barrel1Notes','barrel2Notes','barrel3Notes','className','ribbon']);
const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const scalar=v=>v===null||(typeof v==='string'&&v.length<=100000)||typeof v==='boolean'||(typeof v==='number'&&Number.isFinite(v));
const invalid=()=>new Error('That file is not a complete Barn Ready records backup. No changes were made.');
function validUrl(v){if(!v)return true;try{return ['http:','https:'].includes(new URL(v).protocol);}catch(_){return false;}}
function validate(pack){
 if(!object(pack)||pack.app!=='Barn Ready'||Object.keys(pack).some(k=>forbidden.has(k)))throw invalid();
 for(const group of groups){
  const rows=pack[group];
  if(!Array.isArray(rows)||rows.length>100000)throw invalid();
  for(const row of rows){
   if(!object(row)||typeof row.id!=='string'||!/^[a-zA-Z0-9:_-]{1,200}$/.test(row.id))throw invalid();
   if(Object.entries(row).some(([k,v])=>forbidden.has(k)||!scalar(v)||(strings.has(k)&&v!==null&&typeof v!=='string')))throw invalid();
   if(!validUrl(row.videoLink))throw invalid();
  }
 }
 const profile=pack.profile;
 if(!object(profile)||Object.keys(profile).some(k=>forbidden.has(k))||typeof profile.name!=='string'||typeof profile.school!=='string'||!Array.isArray(profile.events)||!profile.events.every(v=>typeof v==='string')||!['header','heeler','both'].includes(profile.teamRole)||!object(pack.arenaInfo))throw invalid();
 for(const [name,row] of Object.entries(pack.arenaInfo)){
  if(forbidden.has(name)||!object(row)||Object.entries(row).some(([k,v])=>forbidden.has(k)||!scalar(v))||typeof row.type!=='string'||typeof row.notes!=='string')throw invalid();
 }
 return pack;
}
function plan(storage,input){
 const pack=validate(input),changes=[],summary={added:0,skipped:0};
 const read=(name,fallback)=>{
  const raw=storage.getItem(KEYS[name]);
  try{return {raw,value:raw===null?fallback:JSON.parse(raw)};}
  catch(_){throw new Error('A saved record on this device could not be read. Nothing was changed.');}
 };
 function change(name,raw,value){changes.push({key:KEYS[name],raw,value:JSON.stringify(value)});}
 for(const name of groups){
  const {raw,value}=read(name,[]);
  if(!Array.isArray(value))throw new Error('Existing records could not be read. Nothing was changed.');
  const merged=value.slice(),seen=new Set(value.map(row=>row?.id));
  for(const row of pack[name]){
   if(seen.has(row.id)){summary.skipped++;continue;}
   seen.add(row.id);merged.push(row);summary.added++;
  }
  if(merged.length!==value.length)change(name,raw,merged);
 }
 const arena=read('arenaInfo',{});
 if(!object(arena.value))throw new Error('Existing arena notes could not be read. Nothing was changed.');
 const merged={...arena.value};
 // Preserve notes from installs that have not yet run the legacy arena migration.
 if(arena.raw===null){
  const raw=storage.getItem('turn-burn-arena-notes');
  let old={};try{if(raw!==null)old=JSON.parse(raw);}catch(_){throw new Error('Existing arena notes could not be read. Nothing was changed.');}
  if(!object(old))throw new Error('Existing arena notes could not be read. Nothing was changed.');
  for(const [name,note] of Object.entries(old)) if(!forbidden.has(name))merged[name]={type:'',notes:String(note||'')};
 }
 let newArena=0;
 for(const [name,row] of Object.entries(pack.arenaInfo)){
  if(own(merged,name)){summary.skipped++;continue;}
  merged[name]=row;summary.added++;newArena++;
 }
 if(newArena)change('arenaInfo',arena.raw,merged);
 if(storage.getItem(KEYS.profile)===null){
  const {name,school,events,teamRole}=pack.profile;
  change('profile',null,{name,school,events,teamRole});summary.added++;
 }
 return {changes,summary};
}
function apply(storage,changes){
 for(const {key,raw} of changes)if(storage.getItem(key)!==raw)throw new Error('Records changed while this screen was open. Choose the backup again.');
 const written=[];
 try{
  for(const row of changes){storage.setItem(row.key,row.value);written.push(row);}
 }catch(_){
  let rolledBack=true;
  for(const {key,raw} of written.reverse()) try{raw===null?storage.removeItem(key):storage.setItem(key,raw);}catch(_){rolledBack=false;}
  throw new Error(rolledBack?'Could not restore. Device storage may be full or unavailable. No changes were made.':'Restore could not finish. Keep your backup and check your records before trying again.');
 }
}
if(typeof module!=='undefined'&&module.exports){module.exports={validate,plan,apply};return;}
const d=root.document;
let offline=false;
function decorate(){
 const footer=d.querySelector('#app footer.footer');
 if(!footer||!footer.querySelector('[data-action=export]'))return;
 if(!footer.querySelector('[data-barn-restore]')){
  const button=d.createElement('button');
  button.type='button';button.className='text-button';button.dataset.barnRestore='1';button.textContent='Restore a backup';
  footer.append(' · ',button);
 }
 if(offline&&!footer.querySelector('[data-barn-ready-offline]')){
  const badge=d.createElement('span');badge.dataset.barnReadyOffline='1';badge.textContent='Offline ready';footer.append(' · ',badge);
 }
}
function openRestore(){
 if(d.querySelector('dialog'))return;
 const modal=d.createElement('dialog');modal.className='barn-restore';modal.setAttribute('aria-labelledby','barn-restore-title');
 modal.innerHTML='<div class="dialog-head"><h2 id="barn-restore-title">Restore a backup</h2><button class="close" type="button" data-dismiss aria-label="Close dialog">×</button></div><div class="dialog-body"><p>Choose a Barn Ready JSON export. New records will be added. Records already on this device are kept.</p><label class="field"><span>Backup file</span><input type="file" accept=".json,application/json"></label><p role="status" aria-live="polite"></p><div class="bottom-actions"><button class="button light" type="button" data-dismiss>Cancel</button><button class="button" type="button" data-restore disabled>Add to my records</button></div></div>';
 d.body.append(modal);
 let pack=null,selected=0;
 const input=modal.querySelector('input'),status=modal.querySelector('[role=status]'),restore=modal.querySelector('[data-restore]');
 modal.querySelectorAll('[data-dismiss]').forEach(b=>b.onclick=()=>modal.close());
 modal.addEventListener('close',()=>modal.remove(),{once:true});
 input.onchange=async()=>{
  const token=++selected;pack=null;restore.disabled=true;
  const file=input.files[0];
  if(!file){status.textContent='';return;}
  try{
   if(file.size>25000000)throw new Error('This backup is too large to restore on this device.');
   const text=await file.text();if(token!==selected)return;
   try{pack=JSON.parse(text);}catch(_){throw invalid();}
   const {summary}=plan(root.localStorage,pack);
   status.textContent=(summary.added?summary.added+' new item'+(summary.added===1?'':'s')+' to add. ':'Nothing new to add. ')+(summary.skipped?summary.skipped+' already on this device will be kept.':'');
   restore.disabled=!summary.added;
  }catch(error){pack=null;status.textContent=error.message;}
 };
 restore.onclick=()=>{
  if(!pack)return;
  try{
   const {changes,summary}=plan(root.localStorage,pack);
   apply(root.localStorage,changes);
   modal.close();modal.remove();root.dispatchEvent(new Event('storage'));
   const notice=d.getElementById('notice');
   if(notice){
    const message=summary.added?'Backup restored. Existing records were kept.':'No new records to restore.';
    notice.textContent=message;setTimeout(()=>{if(notice.textContent===message)notice.textContent='';},4500);
   }
  }catch(error){status.textContent=error.message;restore.disabled=true;}
 };
 modal.showModal();
}
const app=d.getElementById('app');
if(app){new MutationObserver(decorate).observe(app,{childList:true});decorate();}
d.addEventListener('click',event=>{if(event.target.closest('[data-barn-restore]'))openRestore();});
if('serviceWorker' in root.navigator){
 root.navigator.serviceWorker.register('/barn-ready-offline.js',{scope:'/rodeo',updateViaCache:'none'})
 .then(()=>root.navigator.serviceWorker.ready).then(()=>{offline=true;decorate();}).catch(()=>{});
}
})(typeof window!=='undefined'?window:globalThis);
