const {open,frame}=require('./run.cjs'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const step=1.25;
const all=[
 ['skyline',{preset:1} ], ['ridge',{preset:2}], ['cbd',{preset:3}],['river',{preset:4}],
 ['D01',{focus:1}],['D05',{focus:5}],['D10',{focus:10}],['D11',{focus:11}],['D12',{focus:12}],
 ['bridge',{eye:[-2859,1401,76],aim:[-2994,1358,14],fov:42}],
 ['neighbour',{eye:[2080,-589,121],aim:[1598,-612,17],fov:41}],
 ['scape',{eye:[-1221,2388,115],aim:[-1368,2544,23],fov:46}],
 ...[2,3,4,6,7,8,9].map(id=>['D'+String(id).padStart(2,'0'),{focus:id}])
];
const start=Date.now(),name=process.argv[2]||'micro',steps=+(process.argv[3]||15),targets=process.argv.slice(4);
const places=targets.length?all.filter(p=>targets.includes(p[0])):all;
const dir=path.join('check',name);
fs.mkdirSync(dir,{recursive:true});
const write=(f,x)=>fs.writeFileSync(path.join(dir,f),JSON.stringify(x));
const png=(f,x)=>fs.writeFileSync(path.join(dir,f),Buffer.from(x.split(',')[1],'base64'));
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
(async()=>{
 const targetFile=process.env.DG_TEST_FILE||'dist/dongguan-sandbox.html';const {b,p,events,ms}=await open({file:targetFile,w:1152,h:720,cap:true});
 try{
 const res={start:new Date().toISOString(),browser:b.version(),offline:await p.evaluate(()=>!navigator.onLine),ms,step,steps,cases:[],sha256:hash(fs.readFileSync(targetFile))};
 const meta=await p.evaluate(()=>cityStats());res.render=meta.render;res.gpu=meta.gpu;
 for(const [caseID,opts] of places)for(const night of [false,true]){
  const id=caseID+(night?'-n':'-d');
  const pose=await frame(p,{...opts,night,show:7.25,flow:19.1,ui:false,labels:false});
  const row={id,pose,frames:[],static:[],motion:[],minGuard:1e5};
  const [x,y,z]=pose.eye,[tx,ty,tz]=pose.aim;
  const r=Math.hypot(x-tx,y-ty),a0=Math.atan2(y-ty,x-tx),da=2*Math.asin(step/(2*r));
  const eye=k=>[tx+r*Math.cos(a0+da*k),ty+r*Math.sin(a0+da*k),z];
  for(let j=0;j<steps;j++){
   const k=j-Math.floor(steps/2);
   const q=await p.evaluate(({eye,aim,fov})=>{
    const c=sandboxCapture;c.frame({eye,aim,fov});const im=c.snapshot(true);im.guard=c.stats().clearance;return im
   },{eye:eye(k),aim:pose.aim,fov:pose.fov});
   const tag=id+'-'+String(j).padStart(2,'0');
   png(tag+'.png',q.color);png(tag+'-z.png',q.depth);
   row.frames.push({tag,...q.meta});row.minGuard=Math.min(row.minGuard,q.guard);
   if(j===0){
    const same=await p.evaluate(()=>sandboxCapture.snapshot(true));
    row.static.push({sameColor:hash(q.color)===hash(same.color),sameDepth:hash(q.depth)===hash(same.depth)});
    if(q.color!==same.color)png(tag+'-static.png',same.color)
   }
   if(j){const a=row.frames[j-1].eye,b=q.meta.eye;row.motion.push(Math.hypot(...a.map((v,u)=>v-b[u])))}
  }
  console.log(id,steps,'guard',row.minGuard,row.static,Date.now()-start);
  res.cases.push(row);write('run.json',{...res,events})
 }
 res.elapsed=Date.now()-start;write('run.json',{...res,events});console.log('DONE',res.cases.length,events);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});