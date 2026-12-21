const {open}=require('./run.cjs'),fs=require('fs'),crypto=require('crypto');
const src=process.env.DG_TEST_FILE||'dist/dongguan-sandbox.html';
const get=x=>JSON.parse(fs.readFileSync('check/'+x+'.json','utf8')),sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const order=get('opaque'), raw=get('micro/run'), seq=new Map(raw.cases.flatMap(x=>x.frames.map(f=>[f.tag,f])));
const where=order.cases.flatMap(x=>x.frames.filter(f=>f.gt32));
const layers=['architecture','blocks','roads','trees','river','traffic','birds'];
if(sha(src)!==order.sha256||order.sha256!==raw.sha256)throw Error('version');
(async()=>{
 const {b,p,events,ms}=await open({file:src,cap:true,w:1152,h:720});
 try{
  const report={sha256:order.sha256,start:new Date().toISOString(),browser:b.version(),offline:await p.evaluate(()=>!navigator.onLine),ms,events,layers,frames:where.length,observations:[]};
  const dif=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
  for(const ref of where){
   const f=seq.get(ref.tag);
   const test=await p.evaluate(({f,layers,points,full})=>{
    const api=sandboxCapture,can=document.getElementById("map"),gl=can.getContext('webgl2'),w=can.width,h=can.height;
    if(w!==1440||h!==900)throw Error("size");
    api.frame({eye:f.eye,aim:f.aim,fov:f.fov,roll:f.roll,show:f.show,flow:f.flow,night:f.night,ui:false,labels:false});
    function read(all=false){
     if(gl.getParameter(gl.READ_FRAMEBUFFER_BINDING))throw Error("framebuffer");
     let a=new Uint8Array(all?w*h*4:4);
     if(all){gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return a}
     return points.map(([x,y])=>{
      gl.readPixels(x,h-1-y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,a);return Array.from(a.slice(0,3))
     })
    }
    let start=read(full);api.compareOrder(true);let reverse=read(full);
    if(full){
     points=[];
     for(let i=0;i<start.length;i+=4){
      let d=Math.max(...[0,1,2].map(j=>Math.abs(start[i+j]-reverse[i+j])));
      if(d>32)points.push([(i/4)%w,h-1-Math.floor(i/4/w),d]);
     }
     const unpack=arr=>points.map(([x,y])=>{const k=((h-1-y)*w+x)*4;return Array.from(arr.slice(k,k+3))});
     start=unpack(start);reverse=unpack(reverse)
    }
    api.compareOrder(false);
    const end=read();
    const vals=[];
    for(const layer of layers){
     api.layer(layer,false);const a=read();api.compareOrder(true);const b=read();api.compareOrder(false);api.layer(layer,true);
     vals.push([a,b])
    }
    const restored=read();
    if(gl.getError())throw Error('gl.readPixels');
    return points.map(([x,y,d],i)=>({x,y,d,orig:start[i],rev:reverse[i],end:end[i],restored:restored[i],switched:vals.map(([a,b])=>[a[i],b[i]])}))
   },{f,layers,points:ref.coordinates,full:ref.gt32!==ref.coordinates.length});
   if(test.length!==ref.gt32)throw Error("count mismatch "+f.tag);
   for(const z of test){
    z.tag=f.tag;z.dup=dif(z.orig,z.rev);z.back=dif(z.orig,z.end);z.control=dif(z.orig,z.restored);z.off=z.switched.map(([a,b])=>dif(a,b));
    report.observations.push(z)
   }
   if(report.observations.length%20===0)console.log('processed',report.observations.length)
  }
  let v=report.observations;
  report.summary={events:v.length,matched:v.filter(x=>x.dup===x.d).length,restored:v.filter(x=>!x.back&&!x.control).length,max:Math.max(0,...v.map(x=>x.dup)),perLayer:layers.map((l,k)=>[l,v.filter(x=>x.off[k]<=32).length,v.filter(x=>x.off[k]===0).length]),day:v.filter(z=>z.tag.includes('-d-')).length,night:v.filter(z=>z.tag.includes('-n-')).length};
  report.finish=new Date().toISOString();
  fs.writeFileSync('check/orderLayers.json',JSON.stringify(report));console.log(report.summary,events)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})

