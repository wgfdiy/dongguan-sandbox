const { chromium } = require('playwright-core');
const launch = options=>chromium.launch({executablePath:process.env.DG_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,...options});
const {pathToFileURL}=require('url'),path=require('path'),fs=require('fs');
const absoluteFile=path.resolve('dist/dongguan-sandbox.html');
const clean=path.resolve('check/独立断网测试');
fs.mkdirSync(clean,{recursive:true});
async function open({file=absoluteFile,cap=true,w=1500,h=900,separate=true,touch=false}={}){
 const b=await launch({args:['--disable-background-networking','--disable-sync','--enable-webgl','--use-angle=d3d11','--disable-features=Translate']});
 const ctx=await b.newContext({viewport:{width:w,height:h},offline:true,hasTouch:touch});
 const p=await ctx.newPage();let events={requests:[],errors:[],pageerrors:[],failed:[],warnings:[]},t0=Date.now();
 p.on('websocket',ws=>events.requests.push(ws.url().slice(0,300)));
 p.on('pageerror',e=>{let s=String(e.stack||e).slice(0,3900);events.pageerrors.push(s);console.log('PageError',s)});
 p.on('console',msg=>{if(msg.type()==='error'||msg.type()==='warning'){
  const s=msg.text().slice(0,2700);if(msg.type()==='error'){events.errors.push(s);if(events.errors.length<5)console.log('ERROR',s)}
  else {events.warnings.push(s);if(events.warnings.length<5)console.log('WARN',s)}}});
 p.on('request',r=>{if(/^https?:|^wss?:/i.test(r.url()))events.requests.push(r.url().slice(0,300))});
 p.on('requestfailed',r=>events.failed.push(r.url().slice(0,300)));
 let filename=file;if(separate){filename=path.join(clean,'dongguan-sandbox.html');fs.copyFileSync(file,filename)}
 const url=pathToFileURL(filename).href+(cap?'?capture=1':'');
 await p.goto(url,{waitUntil:'domcontentloaded',timeout:100000});
 await p.waitForFunction(()=>window.cityReady||document.getElementById('warning')?.innerText,{},{timeout:65000});
 if(await p.evaluate(()=>!window.cityReady)){console.log('FAIL',await p.locator('#warning').innerText());await b.close();throw Error('not ready')}
 console.log('READY',Date.now()-t0,await p.evaluate(()=>[window.cityLoadMs,window.cityStats().render,window.cityStats().gpu]));
 return {b,ctx,p,events,ms:Date.now()-t0,url};
}
const frame=async(p,opts)=>p.evaluate(o=>window.sandboxCapture.frame(o),opts);
const snap=async(p,file,opt={})=>{if(Object.keys(opt).length)await frame(p,opt);await p.screenshot({path:file,...file.endsWith('.jpg')?{quality:94}:{},animations:'disabled',timeout:30000});console.log(file)};
module.exports={open,frame,snap};
