const {open}=require('./run.cjs'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const saved=process.env.DG_TEST_FILE||'dist/dongguan-sandbox.html';
const input='check/micro/',source=JSON.parse(fs.readFileSync(input+'run.json','utf-8'));
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const hash=sha(fs.readFileSync(saved));if(source.sha256!==hash)throw Error('Different build');
(async()=>{
 const {b,p,events,ms}=await open({file:saved,cap:true,w:1152,h:720});
 let cases=[];
 const att={sha256:hash,start:new Date().toISOString(),browser:b.version(),offline:await p.evaluate(()=>!navigator.onLine),events,initial:ms,render:await p.evaluate(()=>cityStats().render),cases};
 const sample='check/points/frames.json';
 const map=fs.existsSync(sample)?JSON.parse(fs.readFileSync(sample)):{};
 const def='Opaque items sorted in reverse within the same groupOrder and renderOrder, leaving transparent ordering, triangle/instance submission order inside a mesh, and explicit render priorities intact. 8-bit RGBA linear byte comparisons, maximum absolute difference across RGB. Revert sorting and compare again as control.';
 att.method=def;
 const save=()=>fs.writeFileSync('check/opaque.json',JSON.stringify(att));
 try{
 for(const item of source.cases){
  const result={id:item.id,frames:[]};
  for(let i=0;i<item.frames.length;i++){
   const f=item.frames[i];
   const a=await p.evaluate(({f,points})=>{
    const api=window.sandboxCapture,c=document.querySelector('canvas#map'),gl=c.getContext('webgl2');
    const {width:w,height:h}=c;
    if(w!==1440||h!==900)throw Error('unexpected '+w+' '+h);
    api.frame({eye:f.eye,aim:f.aim,fov:f.fov,roll:f.roll,show:f.show,flow:f.flow,night:f.night,ui:false,labels:false});
    const read=()=>{
     if(gl.getParameter(gl.READ_FRAMEBUFFER_BINDING))throw Error('Target');
     const x=new Uint8Array(4*w*h);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,x);
     if(gl.getError())throw Error('gl.readPixels');return x
    }
    const orig=read();api.compareOrder(true);const rev=read();api.compareOrder(false);const ctrl=read();
    const delta=j=>Math.max(Math.abs(orig[j]-rev[j]),Math.abs(orig[j+1]-rev[j+1]),Math.abs(orig[j+2]-rev[j+2]));
    let hits=0,big=0,diff=0,restore=0,max=0,k=0,coordinates=[],affected=[];
    for(let i=0;i<orig.length;i+=4){
     const d=delta(i);
     if(d>0){
      diff++;
      if(d>max){max=d;k=i>>2}
      if(d>8)hits++;
      if(d>32){big++;if(coordinates.length<8)coordinates.push([(i>>2)%w,h-1-Math.floor((i>>2)/w),d])}
     }
     if(orig[i]!==ctrl[i]||orig[i+1]!==ctrl[i+1]||orig[i+2]!==ctrl[i+2])restore++;
    }
    for(const [id,s,x,y] of points){
     let peak=0;
     for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)peak=Math.max(peak,delta(((h-1-y-dy)*w+x+dx)*4));
     affected.push([id,s,x,y,delta(((h-1-y)*w+x)*4),peak]);
    }
    return {tag:f.tag,any:diff,gt8:hits,gt32:big,max,largestAt:max?[k%w,h-1-Math.floor(k/w)]:null,restoredDiff:restore,coordinates,affected}
   },{f,points:map[f.tag]||[]});
   result.frames.push(a)
  }
  const sub=key=>result.frames.reduce((a,x)=>a+x[key],0);
  console.log(item.id,sub('any'),sub('gt8'),sub('gt32'),Math.max(...result.frames.map(x=>x.max)),sub('restoredDiff'));
  cases.push(result);save()
 }
 const all=cases.flatMap(m=>m.frames),pts=all.flatMap(f=>f.affected);
 const sum=k=>all.reduce((s,f)=>s+f[k],0);
 att.summary={frames:all.length,pixels:all.length*1440*900,any:sum('any'),gt8:sum('gt8'),gt32:sum('gt32'),max:Math.max(...all.map(f=>f.max)),restoredDiff:sum('restoredDiff'),centres:pts.length,centresWithChange:pts.filter(r=>r[4]).length,patchWithChange:pts.filter(r=>r[5]).length,patchPeak:Math.max(0,...pts.map(q=>q[5]))};
 console.log('FINAL',att.summary,events);att.end=new Date().toISOString();save()
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
