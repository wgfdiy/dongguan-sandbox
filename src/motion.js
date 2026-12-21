import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {U,V,xyz,attachShader,un,texture,clamp,interp,mod} from './core.js';
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),tmp=new T.Color(),dir=new T.Vector3(),pos=new T.Vector3();
function protoMesh([vs,idx,cs,tex]){
 const g=new T.BufferGeometry(),c=new Float32Array(cs.length*3);
 g.setAttribute('position',new T.Float32BufferAttribute(xyz(vs.slice()),3));
 cs.forEach((v,i)=>tmp.setHex(v).toArray(c,3*i));
 g.setAttribute('color',new T.BufferAttribute(c,3));g.setIndex(idx);
 if(tex.length)g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
 g.computeVertexNormals();g.computeBoundingSphere();return g
}
function newInstances(g,m,budget,name){
 const x=new T.InstancedMesh(g,m,budget);x.count=0;x.frustumCulled=false;x.name=name;
 x.instanceMatrix.setUsage(T.DynamicDrawUsage);return x
}
function submit(obj){
 obj.visible=obj.count>0;if(!obj.visible)return;
 obj.instanceMatrix.clearUpdateRanges();obj.instanceMatrix.addUpdateRange(0,obj.count*16);obj.instanceMatrix.needsUpdate=true;
}
function send(o,m){o.setMatrixAt(o.count++,m)}
function textureGeom(parts){return parts.length===1?parts[0]:mergeGeometries(parts,false)}
function foliage(leaf){
 const m=new T.MeshLambertMaterial({vertexColors:true,fog:true,side:T.DoubleSide});
 let depth;
 if(leaf){
  m.map=leaf;m.alphaTest=.283;m.alphaToCoverage=true;
  depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:leaf,alphaTest:.325,side:T.DoubleSide});
 }
 attachShader(m,'matte-foliage-'+(leaf?'1':'0'),U,'','uniform float uNight;','','',undefined,
  leaf?'outgoingLight=outgoingLight*vec3(.936,.94,.979)+diffuseColor.rgb*vec3(.897,.966,.77)*(.527-uNight*.428);outgoingLight=clamp(outgoingLight,vec3(.001),mix(vec3(.39,.52,.33),vec3(.052,.087,.042),uNight));':'outgoingLight+=diffuseColor.rgb*(.249-uNight*.207);outgoingLight=clamp(outgoingLight,vec3(.001),mix(vec3(.46,.51,.36),vec3(.065,.081,.048),uNight));',undefined,true);
 return {m,depth}
}
export async function forest(group,library,positions,base){
 const leaves=await Promise.all([0,1,2,3].map(i=>texture('leaf'+i,'png')));
 const styles={core:foliage(null)};
 for(let i=0;i<4;i++)styles['leaf'+i]=foliage(leaves[i]);
 const banks=new Map(),cells=new Map(),fr=new T.Frustum(),pv=new T.Matrix4();
 const G=base.ground;
 const height=(x,y)=>G[clamp(Math.round((4440-y)/20),0,312)][clamp(Math.round((x+3600)/20),0,420)]*.01;
 function reserve(x,y,z,k,v,s,a,hill){
  const id=(Math.floor((x+3600)/176)*100+Math.floor((y+1800)/176));
  if(!cells.has(id)){
   const cell={p:V((Math.floor((x+3600)/176)+.5)*176-3600,(Math.floor((y+1800)/176)+.5)*176-1800,z+5),rows:[]};
   cell.sphere=new T.Sphere(cell.p,169);cells.set(id,cell)
  }
  const key='p'+k+v;
  let list=banks.get(key);
  if(!list){list={key,n:0,lods:[]};banks.set(key,list)}
  list.n++;
  const m=new T.Matrix4();
  let c=Math.cos(a),sn=Math.sin(a),sx=s*(1+.12*Math.sin(x*3.32)),sz=s*(1+.11*Math.cos(y*2.68));
  const dx=hill?(height(x+17,y)-height(x-17,y))/34:0,dz=hill?(height(x,y-17)-height(x,y+17))/34:0;
  m.set(sx*c,0,sz*sn,x,
    (dx*c-dz*sn)*sx*.74,s,(dx*sn+dz*c)*sz*.74,z,
    -sx*sn,0,sz*c,-y,
    0,0,0,1);
  cells.get(id).rows.push({m,list,pt:V(x,y,z+6)})
 }
 for(const t of positions.trees)reserve(...t,false);
 for(const [x,y,z,v,scale,yaw] of positions.hill)reserve(x,y,z,5,v,scale,yaw,true);
 const draws=[];
 for(const bank of banks.values()){
  for(let level=0;level<3;level++){
   const buckets={};
   for(const [name,raw] of Object.entries(library[bank.key+'_'+level])){
    const field=name.startsWith('leaf')?name:'core';
    (buckets[field]??=[]).push(protoMesh(raw))
   }
   const objects=[];
   for(const [name,gs] of Object.entries(buckets)){
    const geo=textureGeom(gs);
    const {m,depth}=styles[name];
    const o=newInstances(geo,m,bank.n,bank.key+' LOD'+level+' · '+name);
    o.castShadow=level===0;o.receiveShadow=level<2;
    if(depth)o.customDepthMaterial=depth;
    group.add(o);draws.push(o);objects.push(o);
   }
   bank.lods.push(objects)
  }
 }
 const prevEye=new T.Vector3(0,1e6,0),prevDir=new T.Vector3();
 let active=[0,0,0],refresh=true,angle=0;
 function update(cam,force=false){
  if(!group.visible)return;
  cam.getWorldDirection(dir);
  if(!force&&!refresh&&prevEye.distanceToSquared(cam.position)<(cam.position.y<200?12:90)&&dir.dot(prevDir)>.99956&&angle===cam.fov)return;
  prevEye.copy(cam.position);prevDir.copy(dir);angle=cam.fov;refresh=false;
  pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fr.setFromProjectionMatrix(pv);
  for(const obj of draws)obj.count=0;
  active=[0,0,0];
  for(const c of cells.values()){
   let r2=c.p.distanceToSquared(cam.position);if(r2>7200**2||!fr.intersectsSphere(c.sphere))continue;
   for(const {pt,m,list} of c.rows){
    const d=pt.distanceToSquared(cam.position);
    if(d>5100**2 && pt.y<29||d>7000**2)continue;
    const level=d<257**2?0:d<695**2?1:2;
    active[level]++;for(const o of list.lods[level])send(o,m)
   }
  }
  for(const obj of draws)submit(obj)
 }
 return {update,invalidate(){refresh=true},stats:()=>({lod:active,trees:positions.trees.length,hill:positions.hill.length,variants:banks.size})}
}
function glowPoints(points,settings){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));
 const cfg={...U,tint:un(new T.Color(settings.color)),scale:un(settings.scale),constant:un(settings.min??1.86),pulse:un(settings.pulse||0)};
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:cfg,
 vertexShader:`uniform float scale,constant,uNight,uFlow,pulse;varying float gain;
 void main(){
  vec4 mv=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*mv;
  float size=clamp(scale/max(4.,-mv.z),constant,15.5);
  gl_PointSize=max(4.85,size);
  float fade=1.-smoothstep(2400.,5350.,-mv.z);
  gain=uNight*fade*mix(.85,1.46,smoothstep(1.,5.,size))*(1.-.52*smoothstep(7.,15.4,size));
  if(pulse>.5)gain=(.43+.57*uNight)*(.18+.94*pow(.5+.5*cos(uFlow*3.21+position.x*.03),5.));
  gain*=mix(.206,1.,smoothstep(1.61,4.85,size));
  if(pulse<.5)gain*=smoothstep(33.,164.,-mv.z)*mix(.175,.78,smoothstep(121.,498.,-mv.z));
 }`,
 fragmentShader:`uniform vec3 tint;varying float gain;void main(){
  float r=length(gl_PointCoord-.5);float a=(.531*exp(-r*r*14.)+1.32*exp(-r*r*127.))*gain;
  gl_FragColor=vec4(tint,a*(1.-smoothstep(.27,.5,r)));
 }`});
 const o=new T.Points(g,m);o.frustumCulled=false;return o
}
function loadPath(points,closed=false){
 const n=points.length,len=new Float32Array(n);
 for(let j=1;j<n;j++)len[j]=len[j-1]+dist(points[j-1],points[j]);
 const L=len[n-1];
 function at(s,lat=0){
  s=closed?mod(s,L):clamp(s,0,L);
  let l=0,h=n-1;
  while(l+1<h){const mid=(l+h)>>1;if(s>=len[mid])l=mid;else h=mid}
  const a=points[l],b=points[h],f=(s-len[l])/Math.max(.0001,len[h]-len[l]);
  const theta=Math.atan2(b[1]-a[1],b[0]-a[0]);
  const x=interp(a[0],b[0],f)-Math.sin(theta)*lat,y=interp(a[1],b[1],f)+Math.cos(theta)*lat;
  const z=a.length>2?interp(a[2],b[2],f):4.35;return {x,y,z,theta}
 }
 function tangent(s,spread=3){
  const p=at(s-spread),q=at(s+spread);
  return Math.atan2(q.y-p.y,q.x-p.x)
 }
 return {at,L,tangent}
}
function dynamicPart(lib,key,count,layer){
 const batches={};
 for(const [name,data] of Object.entries(lib[key])){
  const bucket=(key==='ferry'&&name==='glass')?'glass':['lamp','lum','tail','left','right','body'].includes(name)?name:'body';
  (batches[bucket]??=[]).push(protoMesh(data));
 }
 const result={};
 for(const [name,parts] of Object.entries(batches)){
  const bird=key==='egret'||key==='heron',bright=['lamp','tail','lum'].includes(name);
  const m=key==='ferry'&&!bright?new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:name==='glass'?.148:.45,metalness:name==='glass'?.4:.21}):new T.MeshLambertMaterial({vertexColors:true,side:bird?T.DoubleSide:T.FrontSide,flatShading:!bird});
  if(key==='ferry'&&name==='glass'){
   attachShader(m,'cabin',U,'','uniform float uNight;','','',undefined,
     'outgoingLight+=mix(vec3(.021,.055,.073),vec3(.17,.089,.036),uNight);');
  }
  if(bird||bright){
   attachShader(m,bird?'bird-ivory':name==='lum'?'strip-street':'strip-motor',U,'','uniform float uNight,uPixelAngle;','','',undefined,
    bird?'outgoingLight+=diffuseColor.rgb*mix(vec3(.74),vec3(.88,1.06,1.29),uNight);outgoingLight=clamp(outgoingLight,vec3(.002),vec3(1.58));':
      name==='lum'?
      'float mpp=uPixelAngle*length(vViewPosition); float emit=(.68-.644*smoothstep(.006,.049,mpp))*(1.-.86*smoothstep(.098,.35,mpp)); outgoingLight=outgoingLight*.657+diffuseColor.rgb*(.085+uNight*.89)*emit;':
      'float ledFalloff=1.-.956*smoothstep(.060,.455,uPixelAngle*length(vViewPosition)); outgoingLight+=diffuseColor.rgb*(.202+uNight*1.72)*ledFalloff;');
  }
  const geometry=textureGeom(parts);
  if(key.startsWith('car')){
   const entrance=new T.InstancedBufferAttribute(new Float32Array(count),1).setUsage(T.DynamicDrawUsage);
   geometry.setAttribute('dgEntry',entrance);
   m.alphaToCoverage=true;
   const old=m.onBeforeCompile,id=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>id+'-car-fade-r7-'+name;
   m.onBeforeCompile=sh=>{
    old(sh);
    sh.vertexShader='attribute float dgEntry;varying float vArrival;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvArrival=dgEntry;');
    sh.fragmentShader='varying float vArrival;\n'+sh.fragmentShader.replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.a=vArrival;');
   };
  }
  if(bird&&(name==='left'||name==='right')){
   const bends=new T.InstancedBufferAttribute(new Float32Array(count),1).setUsage(T.DynamicDrawUsage);
   geometry.setAttribute('wingCurl',bends);
   const old=m.onBeforeCompile;
   m.onBeforeCompile=sh=>{
    old(sh);
    sh.vertexShader='attribute float wingCurl;\n'+sh.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nfloat tip=smoothstep(.46,1.18,abs(position.z));transformed.y+=wingCurl*tip;transformed.x-=abs(wingCurl)*.24*tip;')
   };
   m.customProgramCacheKey=()=> 'white-feather-flex';
  }
  const inst=newInstances(geometry,m,count,key+' '+name);inst.receiveShadow=!bird;
  result[name]=inst;layer.add(inst)
 }
 return result
}
function wakeMotion(group){
 const vertex=[],coord=[],tri=[];
 for(const sign of [-1,1]){
  let s=vertex.length/3;
  for(let j=0;j<=18;j++){
   let u=j/18;
   for(let side of [-1,1]){
    vertex.push(-5.2-u*18,.12,(1.39+u*4.41+side*(.29+.73*u))*sign);
    coord.push(u,side*.5+.5)
   }
   if(j<18){let k=s+2*j;tri.push(k,k+1,k+2,k+2,k+1,k+3)}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertex,3));g.setAttribute('uv',new T.Float32BufferAttribute(coord,2));g.setIndex(tri);
 const m=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:U,blending:T.AdditiveBlending,
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float uNight,uFlow;varying vec2 vUv;void main(){
  float x=vUv.x,y=vUv.y;
  float k=(1.-x)*(1.-smoothstep(.0,.47,abs(y-.5+.13*sin(x*31.+uFlow*-2.))));
  k*=.41+.34*sin(x*43.-uFlow*4.)+.23*cos(y*27.-x*35.+uFlow*4.1);
  gl_FragColor=vec4(mix(vec3(.64,.8,.82),vec3(.12,.73,1.08),uNight),k*.67);
 }`});
 const o=new T.Mesh(g,m);o.renderOrder=9;group.add(o);return o
}
export function animateCity(groups,lib,data,transit,beacons){
 const traffic=groups.traffic;
 const lamp=dynamicPart(lib,'lamp',transit.lamps.length,traffic),m=new T.Matrix4(),body=new T.Object3D();
 const points=[];
 for(const [x,y,z,a,h] of transit.lamps){
  const ang=a*Math.PI/180,t=h/8;
  m.makeRotationY(ang);m.scale(dir.set(t,t,t));m.setPosition(x,z,-y);
  for(const part of Object.values(lamp))send(part,m);
  points.push(x+1.61*Math.cos(ang)*t,z+h-.029,-y-1.61*Math.sin(ang)*t)
 }
 for(const part of Object.values(lamp)){submit(part);part.frustumCulled=true;part.computeBoundingSphere()}
 points.length&&traffic.add(glowPoints(points,{color:0xffbc64,scale:2740,min:3.48}));
 beacons.push(1345.8,429.1,424.08,1020.96,295.6,681.63);
 traffic.add(glowPoints(beacons,{color:0xff3920,scale:2260,min:3.1,pulse:1}));
 const boats=dynamicPart(lib,'ferry',data.boats.length,traffic),lane=loadPath(data.loop,true);
 const cars=Array.from({length:5},(_,i)=>dynamicPart(lib,'car'+i,data.cars.filter(p=>p[4]===i).length,traffic));
 const lines=transit.routes.map(r=>loadPath(r[3]));
 const wakes=data.boats.map(()=>wakeMotion(traffic));
 const allVehicles=[...cars.flatMap(c=>Object.values(c)),...Object.values(boats)];
 const headlights=glowPoints(new Float32Array(data.cars.length*3),{color:0xffebc4,scale:1215,min:2.0});
 const reds=glowPoints(new Float32Array(data.cars.length*3),{color:0xfa4b1b,scale:978,min:1.74});
 traffic.add(headlights,reds);
 const routes=data.flocks.map(g=>({...g,line:loadPath(g.pts,true)})),cnt=routes.reduce((s,g)=>s+g.n,0),birds=Object.fromEntries(['egret','heron'].map(k=>[k,dynamicPart(lib,k,cnt,groups.birds)])),birdParts=Object.values(birds).flatMap(q=>Object.values(q));
 const obj=new T.Object3D(),wing=new T.Matrix4(),air=new T.Matrix4();
 const vessel=[],flockPoints=[];
 const cone=new T.Vector3(),vehicleVector=new T.Vector3();
 let activeCars=0;
 function vehiclePose([id,phase,speed,lat,model],t){
    const route=lines[id],d=mod(phase*route.L+t*speed,route.L);
    const here=route.at(d),lead=route.at(d+2.25),rear=route.at(d-2.25);
    const dx=lead.x-rear.x,dy=lead.y-rear.y,theta=Math.atan2(dy,dx);
    const x=here.x-Math.sin(theta)*lat,y=here.y+Math.cos(theta)*lat,z=here.z;
    const pitch=Math.atan2((lead.z-rear.z)*Math.sign(speed),Math.hypot(dx,dy));
    const rot=theta+(speed<0?Math.PI:0);
    const s=clamp((Math.min(d,route.L-d)-5.)/3.4,0,1);
    const ease=s*s*(3-2*s);
    return {x,y,z,rot,pitch,ease,model}
 }
 function trafficAt(t=U.uFlow.value){
  if(!Number.isFinite(t))throw new TypeError('请指定有限的动态秒数');
  const poses=new Float64Array(6*data.cars.length);
  for(let id=0;id<data.cars.length;id++){
   const {x,y,z,rot,pitch,ease}=vehiclePose(data.cars[id],t);
   const p=id*6;
   poses[p]=x;poses[p+1]=y;poses[p+2]=z;
   poses[p+3]=rot;poses[p+4]=pitch;poses[p+5]=1
  }
  return poses
 }
 function trafficCoverageAt(t=U.uFlow.value){
  if(!Number.isFinite(t))throw new TypeError('请指定有限的动态秒数');
  return Float32Array.from(data.cars,row=>vehiclePose(row,t).ease)
 }
 function update(camera){
  const t=U.uFlow.value;U.uTraffic.value=+traffic.visible;U.uBridge.value=+groups.roads.visible;
  if(traffic.visible){
   const head=headlights.geometry.attributes.position,red=reds.geometry.attributes.position;
   let total=0;for(const d of allVehicles)d.count=0;
   camera.getWorldDirection(cone);
   const diag=Math.atan(Math.tan(Math.PI*camera.fov/360)*Math.hypot(1,camera.aspect));
   const cosF=Math.cos(Math.min(Math.PI*.5,diag+.13)),eye=camera.position;
   activeCars=0;
   for(const c of data.cars){
    const {x,y,z,rot,pitch,ease,model}=vehiclePose(c,t);
    if(ease<.001)continue;
    vehicleVector.set(x-eye.x,z-eye.y,-y-eye.z);
    const dist2=vehicleVector.lengthSq();
    if(dist2>5200**2)continue;
    if(vehicleVector.dot(cone)<cosF*Math.sqrt(dist2)-5.6){
     vehicleVector.y=8.7-z-eye.y;
     if(vehicleVector.dot(cone)<cosF*vehicleVector.length()-8.6)continue;
    }
    activeCars++;

    m.makeRotationY(rot);m.multiply(wing.makeRotationZ(pitch));m.setPosition(x,z,-y);
    for(const part of Object.values(cars[model])){part.geometry.attributes.dgEntry.setX(part.count,ease);send(part,m)}
    if(ease>.83){
      const h=2.31*Math.sin(pitch);
      head.setXYZ(total,x+2.32*Math.cos(rot),z+.9+h,-y-2.32*Math.sin(rot));red.setXYZ(total,x-2.32*Math.cos(rot),z+.83-h,-y+2.32*Math.sin(rot));total++
    }
   }
   for(const l of [headlights,reds]){
    l.geometry.setDrawRange(0,total);l.geometry.attributes.position.needsUpdate=true;l.visible=U.uNight.value===1
   }
   vessel.length=0;
   for(let j=0;j<data.boats.length;j++){
    const s=mod(data.boats[j]*lane.L+t*3.78,lane.L),{x,y,z}=lane.at(s),heading=lane.tangent(s,1.1);
    const z0=z+.052*Math.sin(t*.85+j);
    body.position.set(x,z0,-y);body.rotation.set(.019*Math.sin(t*1.09+j),heading,.012*Math.cos(t*.87+j),'YXZ');
    body.updateMatrix();
    for(const part of Object.values(boats))send(part,body.matrix);
    const wake=wakes[j];wake.position.set(x,4.35,-y);wake.rotation.y=heading;
    wake.visible=Math.abs(Math.sin(lane.tangent(s+7)-lane.tangent(s-9)))<.35;
    U.uVessels.value[j].set(x,-y,Math.cos(heading),-Math.sin(heading));vessel.push([x,y,z0,heading,s])
   }
   for(const p of allVehicles){const q=p.geometry.attributes.dgEntry;if(q){q.clearUpdateRanges();q.addUpdateRange(0,p.count);q.needsUpdate=true}submit(p)}
  }
  if(groups.birds.visible){
   for(const part of birdParts)part.count=0;
   flockPoints.length=0;
   let fl=0;
   for(const {line,n,phase,rate,species,radius,spread,stagger,factor} of routes){
    const bird=birds[species];
    const s=phase*line.L+t*rate;
    const base=line.at(s);
    flockPoints.push([base.x,base.y,base.z]);
    const range=camera.position.distanceTo(pos.set(base.x,base.z,-base.y));
    if(range>4850){fl++;continue}
    const gain=Math.min(radius,1+range/210);
    for(let j=0;j<n;j++){
     const side=j%2===0?-1:1;
     const ss=s-j*stagger-.71*(Math.sin(j*1.39+fl)-Math.sin(fl));
     const q=line.at(ss),lat=side*(j*spread+factor*Math.sin(j*1.82+fl));
     const a=line.tangent(ss,5.1),d=line.tangent(ss+6,5.1)-line.tangent(ss-6,5.1);
     const x=q.x-lat*Math.sin(a),y=q.y+lat*Math.cos(a),z=q.z;
     const bank=clamp(Math.atan2(Math.sin(d),Math.cos(d))/12*rate*rate/9.81,-.61,.61);
     const off=fl*11.254+j*2.91,x1=.83+.13*Math.sin(off);
     obj.position.set(x,z+Math.cos(j*1.54)*1.28+.72*Math.sin(.81*t+off),-y);
     obj.rotation.set(bank,a,.079*Math.sin(t*.41+off),'YXZ');
     obj.scale.setScalar(gain*x1);
     obj.updateMatrix();send(bird.body,obj.matrix);
     const phi=t*((species==='egret'?5.08:5.72)+.22*Math.sin(off))+off;
     const glide=.195+.805*clamp(.54+.73*Math.sin(t*.79+off*.14),0,1);
     const flap=.06+.59*Math.sin(phi)*glide;
     const tip=-.18*Math.cos(phi-.45)*glide+.02;
     for(const l of [bird.left,bird.right])l.geometry.attributes.wingCurl.setX(l.count,tip);
     air.multiplyMatrices(obj.matrix,wing.makeRotationX(flap));send(bird.left,air);
     air.multiplyMatrices(obj.matrix,wing.makeRotationX(-flap));send(bird.right,air)
    }
    fl++
   }
   for(const p of birdParts){const flex=p.geometry.attributes.wingCurl;if(flex)flex.needsUpdate=true;submit(p)}
  }
 }
 return {update,trafficAt,trafficCoverageAt,stats:()=>({lamps:transit.lamps.length,cars:data.cars.length,activeCars,birds:cnt,visibleSet:birds.egret.body.count+birds.heron.body.count,egrets:birds.egret.body.count,herons:birds.heron.body.count,flocks:flockPoints,boats:vessel,length:lane.L})}
}