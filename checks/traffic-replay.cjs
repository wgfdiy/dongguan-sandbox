const {open}=require('./run.cjs'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const dir='check/traffic';
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const target=process.env.DG_TEST_FILE||'dist/dongguan-sandbox.html';
 const {b,p,events,ms}=await open({file:target,cap:true,w:1152,h:720});
 try{
  const readn=await p.evaluate(()=>cityStats().motion.cars);
  const rec={html:hash(fs.readFileSync(target)),version:b.version(),offline:await p.evaluate(()=>!navigator.onLine),initialTime:ms,nframes:1152,start:0,cars:readn,rate:24,evaluations:1152*readn,attributes:['East (m)','North (m)','Up (m)','yaw ENU (rad)','pitch (rad)','scale'],encoding:'Float64 little endian',source:'sandboxCapture.trafficAt(i/24)',events};
  const f=path.join(dir,'web-vehicles.f64');
  const fd=fs.openSync(f,'w');
  for(let i=0;i<1152;i+=16){
   let s=await p.evaluate(({n,start})=>{
    const v=new Float64Array(16*6*n);
    const enc=a=>{if(a.toBase64)return a.toBase64();let z='';for(let j=0;j<a.length;j+=8192)z+=String.fromCharCode(...a.subarray(j,j+8192));return btoa(z)};
    for(let k=0;k<16;k++){
      const data=sandboxCapture.trafficAt((start+k)/24);
      if(data.length!==6*n||!data.every(Number.isFinite))throw Error('Missing or invalid data');
      v.set(data,k*6*n)
    }
    return enc(new Uint8Array(v.buffer));
   },{n:readn,start:i});
   const data=Buffer.from(s,'base64');
   if(data.length!==readn*6*8*16)throw Error('Read length');
   fs.writeFileSync(fd,data);if(i%192===0)console.log(i)
  }
  fs.closeSync(fd);
  rec.sha=hash(fs.readFileSync(f));
  rec.recall=await p.evaluate(()=>{
   const a=sandboxCapture.trafficAt(0),b=sandboxCapture.trafficAt(0);
   let reject=false;
   try{sandboxCapture.trafficAt(Infinity)}catch(err){reject=err instanceof TypeError}
   return {same:a.every((x,j)=>x===b[j]),invalidRejected:reject}
  });
  fs.writeFileSync(path.join(dir,'web-vehicles.json'),JSON.stringify(rec));console.log(rec);
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exit(1)});

