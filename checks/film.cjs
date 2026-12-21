const {open,frame}=require('./run.cjs'),fs=require('fs'),path=require('path'),crypto=require('crypto'),{spawn}=require('child_process'),{once}=require('events');
const meta=JSON.parse(fs.readFileSync('checks/frames.json'));
const clip=(s,e,desc,a,b,flow=0)=>({s,e,desc,a,b,flow});
const p=id=>meta.frames.find(x=>x.id===id).pose;
const A=(eye,aim,fov)=>({eye,aim,fov});
function orbit(q,da=0,r=1,up=0,fov=q.fov,targetDelta=[0,0,0]){
 const [x,y,z]=q.eye.map((v,i)=>v-q.aim[i]),a=da*Math.PI/180;
 const aim=q.aim.map((v,i)=>v+targetDelta[i]);
 return A([q.aim[0]+(x*Math.cos(a)-y*Math.sin(a))*r,q.aim[1]+(x*Math.sin(a)+y*Math.cos(a))*r,q.eye[2]+up],aim,fov)
}
const view=i=>p('01-四机位/P'+i+'-D'),site=i=>p('05-地标夜景/D'+String(i).padStart(2,'0')+'-N');
const {sin,cos}=Math,pi=Math.PI;
const scenic=[
 clip(0,6,'金鳌洲与国贸',orbit(view(4),-11,.82,-12,39,[-37,15,1]),orbit(view(4),14,1.12,24,37,[17,-12,8]),5),
 clip(6,12,'莞水与两岸',A([-1964,2070,117],[-1273,2555,19],29),A([-1858,2215,155],[-1290,2612,20],30),18),
 clip(12,18,'黄旗山上的灯笼',A([2556,-102,205],[1143,-191,70],40),A([2538,-85,198],[865,-327,77],44),20),
 clip(18,24,'中心区与行政建筑',A([340,-460,306],[198,400,24],51),A([147,-328,285],[125,458,21],47),11),
 clip(24,30,'东莞大道',orbit(view(3),-8,1.05,-40,40,[7,-40,2]),orbit(view(3),9,.95,42,38,[-30,10,5]),1),
 clip(30,36,'国贸中心与台商大厦',orbit(site(1),-31,.87,45,40),orbit(site(1),-10,.96,14,39),28),
 clip(36,41,'莞城与园林',orbit(site(10),-23,1.1,8,42),orbit(site(10),12,1.22,14,41),9),
 clip(41,48,'千家灯火',orbit(view(1),3,.94,-34,22),orbit(view(1),0,1,0,24),32)
];
const daylight=[
 clip(0,5,'山水城廓',orbit(view(1),-3,1.04,57,25),orbit(view(1),3,.961,-42,22),5),
 clip(5,9,'万江古塔',orbit(view(4),-7,.89,-7,39,[-45,17,3]),orbit(view(4),11,1,12,36,[9,-5,6]),0),
 clip(9,13,'莞水飞鹭',A([-1286,2602,32],[-1269,2676,22],30),A([-1302,2586,28],[-1271,2647,20],30),0),
 clip(13,17,'岭南庭院',orbit(site(10),-17,1.04,8,45),orbit(site(10),10,1.15,13,44),4),
 clip(17,21,'西正路城楼',orbit(site(11),-22,1.26,12,41),orbit(site(11),10,1.08,4,42),6),
 clip(21,26,'旗峰远眺',A([2552,-104,205],[735,-216,85],43),A([2538,-84,197],[837,-344,93],44),18),
 clip(26,30,'广场北望',A([62,-72,135],[149,540,29],40),A([87,24,139],[150,522,25],41),0),
 clip(30,34,'玉兰剧院',orbit(site(5),-21,1.05,27,40),orbit(site(5),7,1.1,13,41),17),
 clip(34,38,'阅读空间',orbit(site(6),-12,1.06,34,39),orbit(site(6),17,1.04,18,39),24),
 clip(38,43,'南城与东城',orbit(view(3),-7,.92,-12,39),orbit(view(3),7,1,39,40),0),
 clip(43,48,'归舟',A([-1478,2512,37],[-1392,2586,29],42),A([-1558,2540,54],[-1387,2580,33],43),0)
];
function pose(c,t,night){
 const u=(t-c.s)/(c.e-c.s),s=u-.055*sin(2*pi*u),mix=(x,y)=>x+(y-x)*s;
 const {a,b}=c,interpolate=(x,y)=>x.map((v,i)=>mix(v,y[i]));
 return {eye:interpolate(a.eye,b.eye),aim:interpolate(a.aim,b.aim),fov:mix(a.fov,b.fov),ui:false,labels:false,night,show:t,flow:c.flow+t-c.s}
}
const mode=process.argv[2]||'pre',check=mode==='pre',fps=24,dir='check/aerial';
const out=path.resolve('check/films');
fs.mkdirSync(dir,{recursive:true});fs.mkdirSync(out,{recursive:true});
(async()=>{
 const {b,p,events,ms}=await open({w:check?960:1536,h:check?540:864,cap:true});
 try{
 const res={start:new Date(),version:b.version(),sha256:crypto.createHash('sha256').update(fs.readFileSync('dist/dongguan-sandbox.html')).digest('hex'),offline:await p.evaluate(()=>!navigator.onLine),ms,events,clips:[]};
 for(const night of (check?[true,false]:[mode==='night'])){
  const which=night?'N':'D',list=night?scenic:daylight;
  let encoder;
  if(!check){
   const basename=night?'莞邑四幕-48秒灯光秀':'旗山莞水-48秒日景';
   const file=path.join(out,basename+'.mp4');
   encoder=spawn('ffmpeg',['-y','-hide_banner','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-an','-vcodec','libx264','-preset','medium','-threads','5','-crf','16','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart','-metadata','title='+basename,'-metadata','comment=© OpenStreetMap contributors (ODbL) / Copernicus / CBMF / 3D-GloBFP. See THIRD_PARTY_NOTICES.md in the accompanying archive.',file],{windowsHide:true,stdio:['pipe','ignore','inherit']});
  }
  for(let ix=0;ix<list.length;ix++){
   const c=list[ix],count=check?9:fps*(c.e-c.s);
   const log={which,ix,...c,count,min:1e6,guards:[],tag:[]};
   for(let i=0;i<count;i++){
    const tag=which+'-'+String(ix+1).padStart(2,'0')+'-'+String(i).padStart(3,'0'),opts=pose(c,check?c.s+i/(count-1)*(c.e-c.s):c.s+i/fps,night);
    const png=check?[0,4,8].includes(i):false;
    let a=await p.evaluate(({opts,snap,pre})=>{
     const q=sandboxCapture;q.frame(opts);
     const s=cityStats();return {gap:s.clearance,width:s.render.width,height:s.render.height,jpeg:snap?document.getElementById('map').toDataURL('image/jpeg',pre?.9:.978).split(',')[1]:null}
    },{opts,snap:png||!check,pre:check});
    if(a.gap<0)log.guards.push([tag,a.gap]);log.min=Math.min(a.gap,log.min);
    if(a.jpeg){
     const data=Buffer.from(a.jpeg,'base64');
     if(!check){
      if(a.width!==1920||a.height!==1080)throw Error('film viewport');
      if(!encoder.stdin.write(data))await once(encoder.stdin,'drain')
     }
     if(png||i===0||i===Math.floor(count/2)||i===count-1){
      const k=(check?'test-':'shot-')+tag;
      fs.writeFileSync(dir+'/'+k+'.jpg',data);log.tag.push(k)
     }
    }
   }
   res.clips.push(log);console.log(which,ix+1,c.desc,log.min.toFixed(3),count,new Date().toISOString());
   fs.writeFileSync(dir+'/film-'+mode+'.json',JSON.stringify(res))
  }
  if(encoder){encoder.stdin.end();const [code]=await once(encoder,'exit');if(code)throw Error('ffmpeg '+code)}
 }
 res.end=new Date();fs.writeFileSync(dir+'/film-'+mode+'.json',JSON.stringify(res));console.log('DONE',events)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
