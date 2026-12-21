const {open}=require('./run.cjs'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const src=require('./frames.json').frames;
const folder='check/ab';
fs.mkdirSync(folder,{recursive:true});
const birds=src.filter(v=>v.id.startsWith('07-生态/')&&+v.id.slice(-2)>=7);
const presets=src.filter(v=>v.id.startsWith('01-四机位'));
const reflections=src.filter(v=>v.id.startsWith('06-水岸/')&&[8,13,14].includes(+v.id.slice(-2)));
(async()=>{
 const d={start:new Date().toISOString(),sha256:sha('dist/dongguan-sandbox.html'),cases:[],controls:{},viewport:[1680,1008]};
 const {b,p,events,ms}=await open({cap:true,w:d.viewport[0],h:d.viewport[1]});
 try {
 d.browser=b.version();d.ms=ms;d.events=events;
 Object.assign(d,await p.evaluate(()=>({offline:!navigator.onLine,api:window.sandboxCapture===window.__CITY_CAPTURE__,gpu:cityStats().gpu,before:cityInventory()})));
 const test=async(v,key,ix,opts={})=>{
  let o={...v.options,...opts},id=v.id+'-'+ix;
  const result=await p.evaluate(async ({o,key,ix})=>{
   let c=window.sandboxCapture;
   c.frame(o);
   const stats=c.stats(),w=stats.render.width,h=stats.render.height;
   const a=document.createElement('canvas');a.width=w;a.height=h;
   const ctx=a.getContext('2d',{willReadFrequently:true});
   let roi=key==='architecture'?[700,777,890,882]:[0,0,1680,1008];
   let [x0,y0,x1,y1]=roi.map(v=>Math.round(v*w/1680)),im;
   async function capture(on,shot){
    c.layer(key,on);let u=c.snapshot().color;
    const i=new Image();i.src=u;await i.decode();ctx.drawImage(i,0,0);
    return [ctx.getImageData(x0,y0,x1-x0,y1-y0).data,shot?a.toDataURL('image/jpeg',.944):null]
   }
   const save=key==='architecture'||(key==='birds'&&[4,5,6].includes(ix)&&!o.preset);
   let [on,img1]=await capture(true,save),[off,img0]=await capture(false,save),[same]=await capture(true,false);
   let diff=0,s26=0,s60=0,m=0,err=0,sum=0,px=0,py=0,st=0;
   for(let j=0;j<on.length;j+=4){
    let dist=Math.max(Math.abs(on[j]-off[j]),Math.abs(on[j+1]-off[j+1]),Math.abs(on[j+2]-off[j+2]));
    if(on[j]!=same[j]||on[j+1]!=same[j+1]||on[j+2]!=same[j+2])err++;
    if(dist>0)diff++;
    if(dist>26){s26++;px+=x0+(j/4)%(x1-x0);py+=y0+Math.floor((j/4)/(x1-x0))}
    if(dist>60)s60++;
    m=Math.max(dist,m);sum+=dist;
   }
   return {w,h,roiDisplay:roi,roiPixels:on.length/4,compared:key,nonzero:diff,gt26:s26,gt60:s60,max:m,mean:sum/(on.length/4),stationaryChanged:err,centroid:s26?[px/s26,py/s26]:null,pose:stats.pose,clearance:stats.clearance,img1,img0}
  },{o,key,ix});
  const {img1,img0,...rest}=result;
  if(img1){
   const stem=key+'-'+v.id.split('/')[1];rest.evidence=stem;
   for(const [name,url] of [['on',img1],['off',img0]])fs.writeFileSync(path.join(folder,stem+'-'+name+'.jpg'),Buffer.from(url.split(',')[1],'base64'));
  }
  d.cases.push({id,desc:v.desc,options:o,...rest});
  console.log(id,rest.compared,rest.gt26,rest.gt60,rest.stationaryChanged);
 };
 for(const v of presets)for(const [i,flow]of [0,14,26,40].entries())await test(v,'birds',i,{flow});
 for(const [i,v] of birds.entries())await test(v,'birds',i);
 for(const [i,v] of reflections.entries())await test(v,'architecture',i);
 d.controls=await p.evaluate(async ()=>{
  let c=sandboxCapture;const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const state=()=>{let {manual,play,show,flow,pose}=c.stats();return {manual,play,show,flow,pose}};
  c.setNight(true);c.preset(3);c.time(47.9,47.9);
  let before=state();c.resume();await sleep(480);c.pause();let paused=state();await sleep(320);let after=state();
  let old=cityInventory(),lr=c.lightingSamples(),current=cityInventory();
  c.open(10);let open=c.stats().selected;c.close();let close=c.stats().selected;
  return {before,paused,after,resumeVerified:paused.flow>before.flow&&paused.show<2,pauseVerified:after.flow===paused.flow&&after.show===paused.show,open,close,old,current,n:lr.n,unchanged:JSON.stringify(old)===JSON.stringify(current)};
 });
 d.after=await p.evaluate(()=>cityInventory());d.finish=new Date().toISOString();
 console.log('results',d.controls.resumeVerified,d.controls.pauseVerified,d.controls.open,d.controls.close,d.controls.unchanged,events);
 fs.writeFileSync(folder+'/metrics.json',JSON.stringify(d,null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
