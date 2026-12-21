const fs = require("node:fs"), path=require("node:path"), crypto=require("node:crypto");
const { open }=require("./run.cjs");
const sha=data=>crypto.createHash("sha256").update(data).digest("hex");
const file = process.argv[2] || "dist/dongguan-sandbox.html";
const out = process.argv[3] || "check/compare.json";
const meta = JSON.parse(fs.readFileSync("checks/frames.json"));
const options=meta.frames.filter(q=>q.id.startsWith("05-")||q.id.startsWith("03-"));
const cases=[...options.filter(q=>q.id.startsWith("05-")).map(q=>({...q,id:q.id+"-day",options:{...q.options,night:false}})),...options];
(async()=>{
 const {p,b,ms,events}=await open({file:path.resolve(file),cap:true,w:1280,h:720});
 try{
  const data={file:path.basename(file),sha256:sha(fs.readFileSync(file)),start:new Date().toISOString(),ms,browser:b.version(),version:await p.evaluate(()=>cityStats().version),offline:await p.evaluate(()=>!navigator.onLine),events,frames:[]};
  for(const q of cases){
   const shot=await p.evaluate(o=>{
    const c=sandboxCapture;c.frame(o);
    const {color,depth,meta}=c.snapshot(true);
    return {color,depth,width:meta.width,height:meta.height,clearance:c.stats().clearance}
   },q.options);
   for(const k of ["color","depth"])shot[k]=sha(Buffer.from(shot[k].split(",")[1],"base64"));
   data.frames.push({id:q.id,...shot});
  }
  data.end=new Date().toISOString();
  fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(data,null,2));
  console.log("views",data.frames.length,"clearance",Math.min(...data.frames.map(q=>q.clearance)),events);
  if(!data.offline||Object.values(events).some(e=>e.length)||data.frames.some(q=>q.clearance<0))throw Error("请查看比对记录");
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
