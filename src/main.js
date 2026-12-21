import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {U,V,$,capture,data,readJSON,clamp,mod,enu,layersOf,interp} from './core.js';
import {createSky,createPost} from './sky.js';
import {specs,makeGround,facades,architecture} from './blocks.js';
import {forest,animateCity} from './motion.js';
import {water} from './water.js';
import {occluders} from './visibility.js';
import {panelUI} from './ui.js';
import {lightingSamples} from './audit.js';
const BOOT=performance.now();
function progress(text,f){$('loading').textContent=text;$('progress').style.width=f+'%'}
function failed(err){
 $('splash').hidden=false;$('splash').style.opacity=1;
 progress('三维场景未能启动',100);
 $('warning').textContent=err.message||String(err);console.error(err)
}
async function start(){
 const canvas=$('map');
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:capture});
 if(!gl||!window.DecompressionStream)throw new Error('请在支持 WebGL 2 与本地解压的新版 Edge、Chrome、Firefox 或 Safari 中打开，确认已启用图形加速。');
 const debug=gl.getExtension('WEBGL_debug_renderer_info'),gpu=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'unknown';
 const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:false,alpha:false});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.info.autoReset=false;
 const camera=new T.PerspectiveCamera(41,innerWidth/innerHeight,4,25000);
 const scene=new T.Scene(),groups=layersOf(scene),presets=readJSON('presets'),cards=readJSON('cards');
 const controls=new OrbitControls(camera,canvas);
 controls.enableDamping=true;controls.dampingFactor=.114;
 controls.minPolarAngle=.055;controls.maxPolarAngle=Math.PI*.493;
 controls.minDistance=21;controls.maxDistance=10300;
 controls.screenSpacePanning=false;
 controls.rotateSpeed=.56;controls.zoomSpeed=.96;controls.panSpeed=.78;
 controls.target.copy(V(...presets[0].aim));camera.position.copy(V(...presets[0].eye));controls.update();
 let eco=/(SwiftShader|llvmpipe|Microsoft Basic Render)/i.test(gpu);
 let current=0,offsetFlag=false,lerp=null,manual=false,viewRoll=0;
 const sky=createSky(scene,renderer),post=createPost(renderer);
 const animated={show:true,all:!matchMedia('(prefers-reduced-motion: reduce)').matches};
 let panel,renderNow=()=>{},invalidate=()=>{},freeCamera=false;
 function resize(){
  const w=innerWidth,h=innerHeight;
  camera.aspect=w/h;
  camera.clearViewOffset();
  if(offsetFlag){
   const dx=w>740?Math.min(196,w*.224):0;
   const dy=w>740?0:Math.min(h*.24,280);
   camera.setViewOffset(w,h,dx,dy,w,h)
  }
  camera.updateProjectionMatrix();
  let dpr=eco?.8:Math.min(Math.max(devicePixelRatio,/(GeForce|Radeon RX|Arc\(TM\))/i.test(gpu)?1.25:1),1.65);
  post.setAO(eco?0:.535);
  dpr=Math.min(dpr,Math.sqrt((eco?1210000:3480000)/(w*h)));
  const supersample=!eco && /(GeForce RTX|Radeon RX [67]|Arc\(TM\))/i.test(gpu);
  const density=supersample?clamp(Math.sqrt(4570000/(w*h*dpr*dpr)),1,1.50):1;
  post.resize(w,h,dpr,density);invalidate();
 }
 function offset(on){offsetFlag=on;resize()}
 resize();window.addEventListener('resize',resize);
 progress('正在读取卫星影像、山体和水道',17);
 const blockData=data('set-buildings');
 const loaded=Promise.all([makeGround(scene,groups,blockData),water(groups.river),architecture(groups.architecture,cards)]);
 const [buildings,lib,positions,base,transit,motion]=await Promise.all([blockData,...['proto','treesall','base','transit','motion'].map(k=>data('set-'+k))]);
 progress('正在组合 '+buildings.length.toLocaleString('zh-CN')+' 个建筑体量与十二处地标',43);
 const blocks=facades(buildings,groups.blocks);
 const [ground,mirror,models]=await loaded;
 progress('正在铺设林冠、街道与滨水航线',72);
 const trees=await forest(groups.trees,lib,positions,base);
 const dynamics=animateCity(groups,lib,motion,transit,blocks.beacons);
 let dirty=true;
 invalidate=()=>{
  mirror.invalidate();trees.invalidate();renderer.shadowMap.needsUpdate=true;dirty=true
 };
 function height(x,z){
  return base.ground[clamp(Math.round((4440+z)/20),0,312)][clamp(Math.round((x+3600)/20),0,420)]*.01
 }
 const asVec=x=>Array.isArray(x)?V(...x):V(x.x,x.y,x.z);
 const portrait=()=>innerWidth/innerHeight<.87;
 function setCamera(eye,aim,fov,roll=0){
  controls.enableDamping=false;controls.update();controls.enableDamping=true;
  camera.up.set(0,1,0);camera.position.copy(asVec(eye));controls.target.copy(asVec(aim));camera.fov=fov||40;camera.updateProjectionMatrix();
  camera.lookAt(controls.target);controls.update();viewRoll=roll;
  if(viewRoll)camera.rotateZ(viewRoll);
  camera.updateMatrixWorld(true);dirty=true
 }
 function transition(p,smooth){
  if(smooth&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const dist=asVec(p.eye).distanceTo(camera.position);
   lerp={start:performance.now(),duration:clamp(645+dist*.19,780,1680),
   old:camera.position.clone(),oldAim:controls.target.clone(),oldFov:camera.fov,p,peak:Math.min(830,dist*.132)};
   manual=false;viewRoll=0;freeCamera=false;
  }else {lerp=null;setCamera(p.eye,p.aim,p.fov,p.roll||0);mirror.invalidate()}
 }
 function preset(i,smooth=false){
  const p=presets[i];if(!p)return;
  current=i;panel?.mark(i);
  const pose={...p};
  if(portrait())Object.assign(pose,[{aim:[845,180,58],fov:49},{eye:[2560,-80,207],aim:[747,-390,95],fov:58},{aim:[1061,-226,115],fov:56},{aim:[-1323,2549,34],fov:56}][i]);
  transition(pose,smooth)
 }
 const angles=[-147,-48,-94,177,12,62,-101,-41,-123,-49,-14,-63];
 const distances=[899,564,537,231,248,228,204,229,387,98,62,106];
 const tilt=[21,22,29,18,19,19,18,18,21,44,16,15];
 function focusPose(id,delta=0,customEl=0,distScale=1){
  if(id===13){const a=(delta+24)*Math.PI/180,d=distScale*(portrait()?62:48),e=(customEl||17)*Math.PI/180;return {eye:[2479.04+Math.cos(a)*Math.cos(e)*d,-83.22+Math.sin(a)*Math.cos(e)*d,184.15+d*Math.sin(e)],aim:[2479.04,-83.22,184.15],fov:portrait()?57:38}}
  const c=cards[id-1],i=id-1;
  let [x,y]=c.pos;
  const a=(angles[i]+delta)*Math.PI/180,el=(customEl||tilt[i])*Math.PI/180;
  let d=distances[i]*distScale;
  const height=[201,143,29,13,20,16,14,14,15,7,6,24][i]+6;
  if(id===1)y+=37;if(id===3)y+=18;
  if(portrait())d*=i===0||i===1||i===11?1.245:1.615;
  return {eye:[x+Math.cos(a)*Math.cos(el)*d,y+Math.sin(a)*Math.cos(el)*d,height+d*Math.sin(el)],aim:[x,y,height],fov:portrait()?56:39}
 }
 function focus(id,smooth=false,delta=0,el=0,dist=1){
  if(id!==13&&!cards[id-1])return;
  current=-1;panel?.mark(-1);transition(focusPose(id,delta,el,dist),smooth)
 }
 function zoom(f){const eye=camera.position.clone().sub(controls.target).multiplyScalar(f).add(controls.target);
  transition({eye:enu(eye),aim:enu(controls.target),fov:camera.fov},true)}
 function north(){
  const v=camera.position.clone().sub(controls.target);const p=V(0,-Math.hypot(v.x,v.z),v.y).add(controls.target);
  transition({eye:enu(p),aim:enu(controls.target),fov:camera.fov},true)
 }
 const cover=occluders(camera,groups,buildings,models,height);
 let usedGuards=0;
 function protect(){
  const eye=camera.position,origin=controls.target,floor=cover.safe(eye);
  if(eye.y>=floor-.0001)return;
  usedGuards++;
  const vector=eye.clone().sub(origin).normalize();
  if(!lerp&&floor>height(eye.x,eye.z)+5.01&&floor-eye.y>2.8){
   const other=eye.clone();let last=0;
   for(let f=4;f<Math.min(106,Math.max(24,(floor-eye.y)*1.7));f+=5){
    other.copy(eye).addScaledVector(vector,f);
    if(cover.safe(other)<=other.y){
     let b=f;
     for(let k=0;k<5;k++){
      const lo=(last+b)*.5;other.copy(eye).addScaledVector(vector,lo);
      if(cover.safe(other)<=other.y)b=lo;else last=lo;
     }
     eye.addScaledVector(vector,b);return
    }
    last=f
   }
  }
  eye.y=floor;
 }
 const app={occluded:cover,camera,controls,groups,presets,cards,park:readJSON('park'),animated,offset,zoom,north,preset,focus,invalidate,
  night(v){sky.set(!!v);invalidate()},
  eco(v){eco=v;resize()}
 };
 panel=panelUI(app);preset(0);
 if(eco)$('eco').setAttribute('aria-pressed','true');
 const ray=new T.Raycaster(),mouse=new T.Vector2();
 function picked(e){
  if(!groups.architecture.visible)return null;
  mouse.set(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1);ray.setFromCamera(mouse,camera);
  const hit=ray.intersectObjects(groups.architecture.children,true)[0];if(!hit)return;
  const hitB=groups.blocks.visible?ray.intersectObjects(groups.blocks.children.filter(o=>o.name==='roof'||o.name==='街区立面'))[0]:null;
  if(hitB&&hitB.distance<hit.distance-.08)return null;
  return hit.object.userData.site
 }
 let startAt=null,mouseMs=0;
 const touching=new Set();
 canvas.addEventListener('pointerdown',e=>{
  touching.add(e.pointerId);startAt=e.button===0&&touching.size===1?[e.clientX,e.clientY,e.pointerId]:null
 });
 canvas.addEventListener('pointercancel',e=>{touching.delete(e.pointerId);startAt=null});
 window.addEventListener('blur',()=>{touching.clear();startAt=null});
 canvas.addEventListener('pointermove',e=>{if(e.buttons&&startAt&&Math.hypot(startAt[0]-e.clientX,startAt[1]-e.clientY)>=5)startAt=null;
  if(e.buttons||e.pointerType==='touch'||e.timeStamp-mouseMs<123)return;mouseMs=e.timeStamp;canvas.classList.toggle('hand',!!picked(e))});
 canvas.addEventListener('pointerup',e=>{touching.delete(e.pointerId);if(startAt&&startAt[2]===e.pointerId&&Math.hypot(startAt[0]-e.clientX,startAt[1]-e.clientY)<5){let id=picked(e);if(id)panel.openFile(id)}startAt=null});
 controls.addEventListener('start',()=>{lerp=null;manual=false;viewRoll=0;freeCamera=false});
 controls.addEventListener('change',()=>{dirty=true});
 function updateFlight(now){
  if(lerp){
   const {start,duration,old,oldAim,oldFov,p,peak}=lerp;
   const q=clamp((now-start)/duration,0,1),t=q*q*(3-2*q);
   const e=old.clone().lerp(asVec(p.eye),t);
   e.y+=Math.sin(t*Math.PI)*peak;
   const aim=oldAim.clone().lerp(asVec(p.aim),t);
   camera.position.copy(e);controls.target.copy(aim);
   camera.fov=interp(oldFov,p.fov,t);camera.updateProjectionMatrix();
   if(q>=1){lerp=null;mirror.invalidate()}
  }
  if(!manual){
   controls.update();
   const target=controls.target;
   const diff=target.clone().clamp(new T.Vector3(-3570,4,-4410),new T.Vector3(4770,550,1770)).sub(target);
   camera.position.add(diff);target.add(diff);
   if(!freeCamera)protect();
   camera.lookAt(target);
  }
  camera.updateMatrixWorld(true);
 }
 function draw(force=false){
  const dist=camera.position.distanceTo(controls.target);
  const gap=Math.max(.85,(camera.position.y-height(camera.position.x,camera.position.z))*.43);
  const near=clamp(dist*.0115,.68,Math.min(gap,48));
  if(Math.abs(camera.near-near)>1e-6){camera.near=near;camera.updateProjectionMatrix()}
  camera.updateMatrixWorld(true);renderer.info.reset();
  U.uPixelAngle.value=2*Math.tan(camera.fov*Math.PI/360)/canvas.height;
  trees.update(camera,force);ground.update(camera);dynamics.update(camera);
  sky.quantize(camera,controls.target,false);if(force)mirror.invalidate();
  post.draw(scene,camera);panel.update();dirty=false
 }
 let previous=performance.now(),frames=0,ms=[];
 document.addEventListener('visibilitychange',()=>{previous=performance.now()});
 function loop(now){
  const frameMs=now-previous;
  const dt=document.hidden?0:clamp(frameMs*.001,0,1.25);
  previous=now;
  if(!manual){
   if(animated.all){
    U.uFlow.value+=dt;
    if(U.uNight.value&&animated.show)U.uTime.value=mod(U.uTime.value+dt,48);
   }
   updateFlight(now);
   if(dirty||animated.all||lerp)draw();
   if(frameMs>0){ms.push(frameMs);if(ms.length>300)ms.shift()}
   frames++;
  }else if(dirty)draw(true);
  requestAnimationFrame(loop)
 }
 function sync(){manual=true;lerp=null;draw(true);return pose()}
 function pose(){return {eye:enu(camera.position),aim:enu(controls.target),fov:camera.fov,roll:viewRoll}}
 function assets(){
  const geometries=new Set(),materials=new Set(),objects=new Set();
  scene.traverse(o=>{objects.add(o.id);if(o.geometry)geometries.add(o.geometry.id);
   if(o.material)for(const m of [].concat(o.material))materials.add(m.id)
  });
  const measure=s=>({n:s.size,first:Math.min(...s),last:Math.max(...s),sum:[...s].reduce((a,b)=>a+b,0)});
  return {geometries:measure(geometries),materials:measure(materials),objects:measure(objects)}
 }
 window.cityInventory=assets;
 function stats(){
  return {gpu,capture,eco,near:camera.near,clearance:camera.position.y-cover.safe(camera.position),usedGuards,version:T.REVISION,ready:window.cityReady,frames,ms:[...ms],pose:pose(),show:U.uTime.value,flow:U.uFlow.value,
  night:!!U.uNight.value,play:!!animated.all,manual,selected:panel.selected(),shadow:sky.stats(),reflection:mirror.stats(),render:post.stats(),trees:trees.stats(),motion:dynamics.stats(),counts:blocks.counts,
  landmarks:models.map((c,i)=>({id:i+1,materials:c.children.length,position:enu(c.position),tiles:c.children.filter(q=>q.material.userData.tile>=0).map(q=>q.material.userData)})),
  geometry:renderer.info.memory.geometries,textures:renderer.info.memory.textures,programs:renderer.info.programs.length,
  layer:Object.fromEntries(Object.entries(groups).map(([k,g])=>[k,g.visible]))}
 }
 const api={
  trafficAt:dynamics.trafficAt,trafficCoverageAt:dynamics.trafficCoverageAt,
  compareOrder(reverse=false){
   const sort=(a,b)=>(a.groupOrder-b.groupOrder)||(a.renderOrder-b.renderOrder)||(b.material.id-a.material.id)||(b.z-a.z)||(b.id-a.id);
   renderer.setOpaqueSort(reverse?sort:null);
   invalidate();return sync()
  },
  lightingSamples(){return lightingSamples(renderer,buildings,cards)},
  setNight(v){panel.night(!!v);return sync()},
  setLabels(v){panel.setLayer('tags',!!v);return sync()},
  layer(k,v){panel.setLayer(k,!!v);return sync()},
  setPose(p){setCamera(p.eye,p.aim,p.fov??camera.fov,p.roll||0);return sync()},
  time(showSec,waterSec=showSec){U.uTime.value=mod(showSec,48);U.uFlow.value=waterSec;return sync()},
  preset(i){panel.closeFile();preset(+i-1);return sync()},
  focus(id,delta=0,elev=0,scale=1){panel.closeFile();focus(id,false,delta,elev,scale);return sync()},
  showUI(v){panel.clean(!v,true);return sync()},
  open(id){panel.openFile(id);focus(id,false);return sync()},
  close(){panel.closeFile();return sync()},
  pause(){animated.all=false;panel.playback();return sync()},
  resume(){animated.all=true;animated.show=true;panel.playback();previous=performance.now();manual=false;dirty=true},
  render:sync,stats,pose,
  snapshot(depth=false){
   const pose0=sync();
   const color=canvas.toDataURL('image/png');
   return {color,depth:depth?post.depthImage():null,
    meta:{...pose0,width:canvas.width,height:canvas.height,near:camera.near,far:camera.far,view:camera.matrixWorldInverse.toArray(),projection:camera.projectionMatrix.toArray(),show:U.uTime.value,flow:U.uFlow.value,night:!!U.uNight.value}}
  },
  frame(opts={}){
   if('night' in opts)panel.night(opts.night);
   if('ui' in opts)panel.clean(!opts.ui,true);
   if('labels' in opts)panel.setLayer('tags',!!opts.labels);
   if(opts.preset){panel.closeFile();preset(opts.preset-1)}
   if(opts.focus){panel.closeFile();focus(opts.focus,false,opts.delta||0,opts.elev||0,opts.scale||1)}
   if(opts.eye)setCamera(opts.eye,opts.aim,opts.fov||camera.fov,opts.roll||0);
   if('show' in opts)U.uTime.value=mod(opts.show,48);
   if('flow' in opts)U.uFlow.value=opts.flow;
   if('ao' in opts)post.setAO(opts.ao);
   return sync()
  }
 };
 if(capture){window.sandboxCapture=api;window.__CITY_CAPTURE__=api}
 window.cityStats=stats;
 progress('校准光影与机位',94);
 await new Promise(r=>requestAnimationFrame(r));updateFlight(performance.now());draw(true);
 if(capture){manual=true;animated.all=false;panel.playback()}
 progress('准备就绪',100);
 const splash=$('splash');splash.style.opacity=0;setTimeout(()=>{splash.hidden=true;window.cityReady=true;window.cityLoadMs=performance.now()-BOOT},430);
 previous=performance.now();requestAnimationFrame(loop);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed(new Error('图形设备连接中断，请重新打开页面。'))});
}
start().catch(failed)