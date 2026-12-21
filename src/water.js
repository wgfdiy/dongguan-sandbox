import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {U,un,loadMesh,V,clamp,texture} from './core.js';
const waterShader={name:'莞水 · 流纹',uniforms:{color:un(null),tDiffuse:un(null),textureMatrix:un(null),uNight:un(0),uFlow:un(0),uSun:un(null)},
vertexShader:`
uniform mat4 textureMatrix;
varying vec4 vUv;
varying vec3 vPlace;
#include <fog_pars_vertex>
void main(){
 vPlace=(modelMatrix*vec4(position,1.)).xyz;
 vUv=textureMatrix*vec4(position,1.);
 vec4 mvPosition=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}
`,
fragmentShader:`
varying vec4 vUv;
varying vec3 vPlace;
uniform float uNight,uFlow;
uniform vec3 uSun;
uniform sampler2D tDiffuse,uShade;
uniform vec4 uVessels[5];
uniform float uTraffic,uBridge,uMirrorHeight,uClarity;
float waterHash(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
}
float detail(vec2 p){
 vec2 cell=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(waterHash(cell),waterHash(cell+vec2(1.,0.)),f.x),mix(waterHash(cell+vec2(0.,1.)),waterHash(cell+vec2(1.)),f.x),f.y)-.5;
}
#include <fog_pars_fragment>
vec3 mirrorSample(vec2 uv){
 vec3 c=texture2D(tDiffuse,uv).rgb;
 float lum=dot(c,vec3(.228,.682,.09));
 return c/(1.+max(0.,lum-mix(.69,.36,uNight))*.79);
}
float wave(float a){return sin(a)*(1.-smoothstep(.51,3.05,fwidth(a)));}
void main(){
 vec2 p=vPlace.xz;
 float time=uFlow;
 vec3 view=normalize(cameraPosition-vPlace);
 float range=length(cameraPosition-vPlace);
 vec2 wind=vec2(wave(dot(p,vec2(.184,.069))+time*.61)+.47*wave(dot(p,vec2(.273,-.289))-time*.714),
                wave(dot(p,vec2(.057,-.217))+time*.46)+.68*wave(dot(p,vec2(.48,.163))+time*.847));
 float swell=detail(p*.31+wind*.19+time*vec2(.38,.23));
 float current=detail(p*vec2(2.08,1.11)-time*vec2(.49,.13)+wind*.63);
 float near=1.-smoothstep(.161,.73,length(fwidth(p)));
 vec2 r=p+wind*.84+vec2(swell*.97,-.68*swell);
 float roll=wave(dot(r,vec2(.23,.51))+time*.763);
 float low=wave(dot(r,vec2(1.08,-.37))+time*1.29+.73*wind.y);
 float mid=wave(dot(r,vec2(.47,-2.93))+time*1.63+low*.48+wind.x*.66);
 float small=wave(dot(p+wind*.35,vec2(4.01,2.83))-time*2.38+.83*mid);
 float high=wave(dot(p+wind*.54,vec2(1.25,8.29))+time*3.07+low+mid);
 float grain=wave(dot(p+wind*.28,vec2(-8.9,10.79))-time*4.71+small+roll);
 float cap=wave(dot(p,vec2(-2.39,1.72))-time*2.18+wind.y+wind.x+high*.34);
 vec2 d=vec2(low*.373+small*.24+roll*.43+cap*.33+grain*.18+wind.y*.23,
              mid*.53+high*.254+low*.21+roll*.29+grain*.16+cap*.24+wind.x*.29);
 float farWave=smoothstep(.91,5.2,length(fwidth(p)));
 float dist=mix(.0081,.00043,smoothstep(84.,1520.,range));
 d+=vec2(current*.74+swell*.37,-.297*swell+current*.55)*near;
 float haze=smoothstep(255.,1075.,range);
 vec2 uv=vUv.xy/vUv.w+d*dist*(1.-farWave*.71)*(1.-haze*.55);
 vec2 q=clamp(uv,vec2(.004),vec2(.996));
 vec2 tap=vec2(.83/1024.,1.08/640.)*(.89+.28*farWave+.3*uNight+.55*haze);
 vec2 u=vec2(tap.x,.14*tap.y);
 vec2 v=vec2(-.13*tap.x,tap.y);
 vec3 reflection=mirrorSample(q).rgb*.25;
 reflection+=(mirrorSample(q+u).rgb+mirrorSample(q-u).rgb+
              mirrorSample(q+v).rgb+mirrorSample(q-v).rgb)*.125;
 reflection+=(mirrorSample(q+u+v).rgb+mirrorSample(q-u+v).rgb+
              mirrorSample(q+u-v).rgb+mirrorSample(q-u-v).rgb)*.0625;
 float bright=max(max(reflection.r,reflection.g),reflection.b);
 reflection/=1.+uNight*(.58+farWave*1.04)*max(bright-.27,0.);
 vec3 normal=normalize(vec3(d.x*.116,1.,d.y*.097));
 float f=pow(1.-clamp(dot(normal,view),0.,1.),3.);
 float facing=dot(normal,normalize(uSun+view));
 float grey=dot(reflection,vec3(.22,.69,.09));
 reflection=mix(mix(reflection,vec3(grey),.29)*vec3(.71,.831,.68),reflection,uNight);
 vec3 river=mix(vec3(.043,.107,.093)+.013*wind.y*vec3(.63,1.,.74),vec3(.004,.025,.049),uNight);
 river*=1.+.075*swell+.031*(roll+high)+.034*mid+.027*low+.028*cap+.088*current*near;
 float level=uClarity*(1.-smoothstep(.02,.36,abs(vPlace.y-uMirrorHeight)));
 float edge=1.-smoothstep(.46,.52,max(abs(uv.x-.5),abs(uv.y-.5)));
 vec3 skyWater=mix(vec3(.089,.174,.191),vec3(.294,.422,.528),clamp(reflect(-view,normal).y,0.,1.));
 skyWater=mix(skyWater,vec3(.016,.039,.071),uNight);
 reflection=mix(skyWater,reflection,edge*level*(1.-.24*haze*(1.-uNight)));
 vec3 color=mix(river,reflection,min(.93,mix(.315+.415*f,.519+.353*f,uNight)));
 color+=vec3(.97,.845,.63)*pow(max(0.,facing),mix(207.,89.,haze))*(1.-uNight)*(1.-haze*.83);
 float light=texture2D(uShade,(vec2(p.x,-p.y)+vec2(3600.,1800.))/vec2(8400.,6240.)).r;
 float contact=1.;
 if(uTraffic>.5)for(int k=0;k<5;k++){
   vec2 rel=p-uVessels[k].xy;
   vec2 forward=uVessels[k].zw;
   vec2 l=vec2(dot(rel,forward),dot(rel,vec2(forward.y,-forward.x)));
   l.x-=.24;l.y+=.08;
   float skin=length(l/vec2(7.74,2.32));
   float foam=exp(-17.*abs(skin-1.))*(.6+.38*current+.25*roll);
   contact=min(contact,.354+.646*smoothstep(.63,1.49,skin));
   color+=vec3(.166,.186,.175)*foam*(1.-.89*uNight);
 }
 float sunShade=mix(1.,light,uBridge*(1.-.83*uNight));
 color*=contact*(.323+.677*sunShade);
 color+=vec3(.016,.021,.017)*(1.-uNight)*smoothstep(.148,.63,current+.138*high)*near;

 gl_FragColor=vec4(color,1.);
 #include <fog_fragment>
}
`};
export async function water(group){
 const [geom,shade]=await Promise.all([loadMesh('river'),texture('wshadow','jpeg',true)]);
 const geometry=geom,indices=geom.index.array,positions=geom.attributes.position;
 const batches=[[],[]],cells=[new Map(),new Map()];
 const point=new T.Vector3();
 for(let i=0;i<indices.length;i+=3){
  const z=positions.getY(indices[i]),bucket=Math.abs(z-4.35)<.01?0:1;
  const a=indices[i],b=indices[i+1],c=indices[i+2];
  batches[bucket].push(a,b,c);
  const key=[Math.round(z*1000),Math.floor((positions.getX(a)+positions.getX(b)+positions.getX(c))/330),Math.floor((positions.getZ(a)+positions.getZ(b)+positions.getZ(c))/330)].join('/');
  const m=cells[bucket];let box=m.get(key);
  if(!box){box=new T.Box3();m.set(key,box)}
  for(let j of [a,b,c])box.expandByPoint(point.fromBufferAttribute(positions,j))
 }
 const frustum=new T.Frustum(),vp=new T.Matrix4(),shift=new T.Matrix4();
 const both=[];
 const count=[0,0],visible=[false,false],heights=[4.35,5.32];
 for(let i=0;i<2;i++){
  const base=i===0?4.35:5.32;
  const g=geometry.clone();g.setIndex(batches[i]);g.translate(0,-base,0);g.rotateX(Math.PI/2);
  g.computeBoundingSphere();
  const mirror=new Reflector(g,{shader:waterShader,textureWidth:i?768:1024,textureHeight:i?480:640,clipBias:.0014,multisample:4});
  mirror.rotation.x=-Math.PI/2;mirror.position.y=base;mirror.name=i?'公园水面':'莞水';mirror.material.fog=true;
  const u=mirror.material.uniforms;
  Object.assign(u,T.UniformsUtils.clone(T.UniformsLib.fog),{uFlow:U.uFlow,uNight:U.uNight,uSun:U.uSun,uShade:un(shade),uVessels:U.uVessels,uBridge:U.uBridge,uTraffic:U.uTraffic,uMirrorHeight:un(base),uClarity:un(0)});
  mirror.renderOrder=3;
  const update=mirror.onBeforeRender.bind(mirror),last=new T.Matrix4(),projection=new T.Matrix4();
  let prev=-900,urgent=true;
  mirror.onBeforeRender=(renderer,scene,camera,...args)=>{
   if(!camera.isPerspectiveCamera)return;
   frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   let d=Infinity,level=base;
   for(const b of cells[i].values()){
    if(b.min.y>=camera.position.y-.12||!frustum.intersectsBox(b))continue;
    const distance=b.distanceToPoint(camera.position);
    if(distance<d){d=distance;level=b.min.y}
   }
   visible[i]=isFinite(d);
   u.uClarity.value=i?1.-T.MathUtils.smoothstep(d,495,1160):+visible[i];
   if(u.uClarity.value<=0)return;
   const now=performance.now(),moved=!last.equals(camera.matrixWorld)||!projection.equals(camera.projectionMatrix);
   if(urgent||moved||now-prev>44){
    prev=now;urgent=false;last.copy(camera.matrixWorld);projection.copy(camera.projectionMatrix);count[i]++;
    heights[i]=level;u.uMirrorHeight.value=level;
    const other=both[1-i].mirror;
    other.visible=false;
    try{
     mirror.position.y=level;mirror.updateMatrixWorld(true);
     update(renderer,scene,camera,...args);
     u.textureMatrix.value.multiply(shift.makeTranslation(0,0,base-level));
    }finally{
     mirror.position.y=base;mirror.updateMatrixWorld(true);other.visible=true
    }
   }
  };
  group.add(mirror);
  both.push({mirror,invalidate(){urgent=true}})
 }
 return {invalidate(){both.forEach(b=>b.invalidate())},stats:()=>({count:[...count],visible:[...visible],level:[...heights],width:both.map(p=>p.mirror.getRenderTarget().width)})}
}
