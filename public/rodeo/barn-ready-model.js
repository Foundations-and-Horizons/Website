(function (root) {
  'use strict';
  const EVENT_GROUPS=[
    {id:'rodeo',name:'Rodeo'},
    {id:'speed',name:'Speed Events'},
    {id:'judged',name:'Judged Classes'}
  ];
  const EVENTS = [
    {id:'barrels',group:'speed',name:'Barrel Racing',brand:'Turn & Burn',type:'timed',color:'#BE4B23',symbol:'barrel',horse:true,tag:'Find your line. Finish strong.'},
    {id:'poles',group:'speed',name:'Pole Bending',brand:'Weave',type:'timed',color:'#665943',symbol:'poles',horse:true,tag:'Find your rhythm through the poles.'},
    {id:'breakaway',group:'rodeo',name:'Breakaway Roping',brand:'Bell Collar',type:'timed',color:'#2E7472',symbol:'loop',horse:true,tag:'A clean start. A quick catch.'},
    {id:'goats',group:'rodeo',name:'Goat Tying',brand:'Flank & Tie',type:'timed',color:'#84612D',symbol:'goat',horse:true,tag:'Dismount. Gather. Tie.'},
    {id:'tiedown',group:'rodeo',name:'Tie-Down Roping',brand:'Hooey',type:'timed',color:'#47637A',symbol:'calf',horse:true,tag:'Every catch. Every tie. Every finish.'},
    {id:'steer',group:'rodeo',name:'Steer Wrestling',brand:'Bulldoggin’',type:'timed',color:'#67703C',symbol:'steer',horse:true,tag:'From the box to the ground.'},
    {id:'team',group:'rodeo',name:'Team Roping',brand:'Head & Heel',type:'timed',color:'#7A4C3F',symbol:'team',horse:true,tag:'Two riders. One run.'},
    {id:'bareback',group:'rodeo',name:'Bareback Riding',brand:'Riggin’',type:'scored',color:'#786078',symbol:'bareback',horse:false,tag:'Track the ride. Build your score.'},
    {id:'saddle',group:'rodeo',name:'Saddle Bronc Riding',brand:'Bronc Rein',type:'scored',color:'#98603A',symbol:'saddle',horse:false,tag:'Rhythm from the first jump.'},
    {id:'bulls',group:'rodeo',name:'Bull Riding',brand:'Eight Seconds',type:'scored',color:'#494E56',symbol:'bull',horse:false,tag:'Every out is something to learn from.'},
    {id:"gymkhana",group:"speed",name:"Gymkhana Gig",brand:"Gymkhana Gig",type:"timed",color:"#2E7472",symbol:"gymkhana",horse:true,tag:"Agility against the clock."},
    {id:"keyhole",group:"speed",name:"Keyhole",brand:"Keyhole",type:"timed",color:"#7A4C3F",symbol:"keyhole",horse:true,tag:"Turn tight. Ride clean."},
    {id:"scurry",group:"speed",name:"Scurry",brand:"Scurry",type:"timed",color:"#47637A",symbol:"scurry",horse:true,tag:"A quick course and a clean finish."},
    {id:"quadrangle",group:"speed",name:"Quadrangle",brand:"Quadrangle",type:"timed",color:"#84612D",symbol:"quadrangle",horse:true,tag:"Ride the pattern. Find your pace."},
    {id:"pleasure",group:"judged",name:"Western Pleasure",brand:"Western Pleasure",type:"judged",color:"#765942",symbol:"pleasure",horse:true,tag:"Smooth gaits, manners, and an easy ride."},
    {id:"trail",group:"judged",name:"Trail",brand:"Trail",type:"judged",color:"#4F6550",symbol:"trail",horse:true,tag:"Keep a record of your obstacle work."},
    {id:"horsemanship",group:"judged",name:"Western Horsemanship",brand:"Western Horsemanship",type:"judged",color:"#47637A",symbol:"horsemanship",horse:true,tag:"Record your pattern and the judge’s feedback."},
    {id:"reining",group:"judged",name:"Reining",brand:"Reining",type:"judged",color:"#745148",symbol:"reining",horse:true,tag:"Track your patterns and results."},
    {id:"halter",group:"judged",name:"Halter",brand:"Halter",type:"judged",color:"#776055",symbol:"halter",horse:true,tag:"Log your halter class and placing."},
    {id:"showmanship",group:"judged",name:"Fitting & Showmanship",brand:"Fitting & Showmanship",type:"judged",color:"#786078",symbol:"showmanship",horse:true,tag:"Track your presentation and handling in hand."},
    {id:"snaffle",group:"judged",name:"Snaffle Bit",brand:"Snaffle Bit",type:"judged",color:"#56716D",symbol:"snaffle",horse:true,tag:"Log the class as it appears on the show bill."},
    {id:"other-class",group:"judged",name:"Other Class",brand:"Other Class",type:"judged",color:"#665943",symbol:"other-class",horse:true,tag:"Name a local class and record your result."}
  ];
  const KEYS={profile:'barn-ready-profile-v1',entries:'barn-ready-entries-v1',rodeos:'barn-ready-rodeos-v1'};
  function read(storage,key,fallback){try{const value=JSON.parse(storage.getItem(key));return value==null?fallback:value;}catch(_){return fallback;}}
  function readArray(storage,key){const a=read(storage,key,[]);return Array.isArray(a)?a:[];}
  function getProfile(storage){const p=read(storage,KEYS.profile,{});return {name:typeof p.name==='string'?p.name:'',school:typeof p.school==='string'?p.school:'',events:Array.isArray(p.events)?p.events.filter(id=>EVENTS.some(e=>e.id===id)):['barrels'],teamRole:['header','heeler','both'].includes(p.teamRole)?p.teamRole:'both'};}
  function rodeoKey(name,date){return String(name||'').trim().toLowerCase().replace(/\s+/g,' ')+'|'+String(date||'');}
  function legacyEntries(storage){return readArray(storage,'turn-burn-runs').map(r=>({...r,eventId:'barrels',rodeoName:r.event||'Unnamed rodeo',status:r.status||'qualified',kind:r.kind||'competition',penalty:Number(r.penaltySeconds)||0,legacy:true}));}
  function allEntries(storage){return legacyEntries(storage).concat(readArray(storage,KEYS.entries));}
  function allRodeos(storage){const saved=readArray(storage,KEYS.rodeos);const out=saved.slice();legacyEntries(storage).forEach(r=>{if(r.quickAt&&!r.event&&!r.rodeoId)return;if(!out.some(x=>x.id===r.rodeoId||rodeoKey(x.name,x.date)===rodeoKey(r.rodeoName,r.date)))out.push({id:'legacy:'+r.id,name:r.rodeoName,date:r.date||'',arena:r.arena||'',city:'',category:r.category||'college',expenses:0,legacy:true});});return out;}
  function eventEntries(storage,id){return allEntries(storage).filter(r=>r.eventId===id);}
  function seasonEntries(entries,season){if(season==='all')return entries;const year=Number(season);return entries.filter(r=>r.date>=year+'-07-01'&&r.date<=(year+1)+'-06-30');}
  function metrics(entries,rodeos){const counted=entries.filter(r=>r.kind!=='practice');const seen=new Set();const keys=new Set();counted.forEach(r=>{if(r.quickAt&&!r.rodeoId&&(!r.rodeoName||!r.event&&r.legacy))return;keys.add(rodeoKey(r.rodeoName,r.date));if(r.rodeoId)seen.add(r.rodeoId);});const costs=rodeos.filter(r=>seen.has(r.id)||keys.has(rodeoKey(r.name,r.date)));const winnings=counted.reduce((s,r)=>s+(Number(r.earnings)||0),0),fees=counted.reduce((s,r)=>s+(Number(r.entryFee)||0),0),expenses=costs.reduce((s,r)=>s+(Number(r.expenses)||0),0);const canonical=new Set(counted.filter(r=>!r.quickAt||r.rodeoId||r.rodeoName&&(!r.legacy||r.event)).map(r=>{const saved=rodeos.find(x=>x.id===r.rodeoId||rodeoKey(x.name,x.date)===rodeoKey(r.rodeoName,r.date));return saved?saved.id:rodeoKey(r.rodeoName,r.date);}));return {entries:counted.length,rodeos:canonical.size,winnings,fees,expenses,net:winnings-fees-expenses};}
  const JUDGED_RIBBONS=['Blue','Red','White','Orange'];
  function judgedResult(r){
    const number=value=>(typeof value==='number'||typeof value==='string'&&value.trim()!=='')?Number(value):NaN;
    const clean=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
    const p=number(r.placing),n=number(r.score), ribbon=clean(r.ribbon,48);
    return {
      placing:Number.isInteger(p)&&p>0&&p<=9999?p:null,
      ribbon:JUDGED_RIBBONS.find(value=>value.toLowerCase()===ribbon.toLowerCase())||ribbon,
      score:Number.isFinite(n)&&Math.abs(n)<=1000000?n:null,
      className:clean(r.className,120),partner:clean(r.partner,120)
    };
  }
  function resultValue(r,event){if(event.type==='judged'||r.status!=='qualified')return null;const n=Number(event.type==='scored'?r.score:r.time);return Number.isFinite(n)&&n>0?n+(event.type==='timed'?(Number(r.penalty)||0):0):null;}
  function eventStats(entries,event){const rows=entries.filter(r=>r.kind!=='practice');if(event.type==='judged'){
      const reported=rows.filter(r=>r.status==null||r.status==='qualified'||r.status==='judged'||r.status==='placed').map(judgedResult);
      const judged=reported.filter(r=>r.placing!==null||r.ribbon||r.score!==null).length;
      return {total:rows.length,qualified:judged,best:null,average:null,rate:rows.length?Math.round(judged/rows.length*100):0,
        judged,placed:reported.filter(r=>r.placing!==null).length,ribboned:reported.filter(r=>r.ribbon).length};
    }const values=rows.map(r=>resultValue(r,event)).filter(n=>n!==null);return {total:rows.length,qualified:values.length,best:values.length?(event.type==='scored'?Math.max(...values):Math.min(...values)):null,average:values.length?values.reduce((s,n)=>s+n,0)/values.length:null,rate:rows.length?Math.round(values.length/rows.length*100):0};}
  function validVideo(value){if(!value)return true;try{return ['https:','http:'].includes(new URL(value).protocol);}catch(_){return false;}}
  const api={EVENTS,EVENT_GROUPS,JUDGED_RIBBONS,judgedResult,KEYS,read,readArray,getProfile,rodeoKey,allEntries,allRodeos,eventEntries,seasonEntries,metrics,resultValue,eventStats,validVideo};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BarnReadyModel=api;
})(typeof window!=='undefined'?window:globalThis);
