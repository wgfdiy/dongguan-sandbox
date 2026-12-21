import * as T from 'three';
export const $=id=>document.getElementById(id);
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,z,-y);
export const enu=p=>[p.x,-p.z,p.y];
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const mod=(v,n)=>((v%n)+n)%n;
export const un=value=>({value});
export const interp=(v,w,f)=>v+(w-v)*f;
export const pad=n=>String(n).padStart(2,'0');
export const U={uNight:un(0),uPixelAngle:un(.00081),uTime:un(0),uFlow:un(0),uSun:un(V(-.66,-.49,.92).normalize()),uVessels:un(Array.from({length:5},()=>new T.Vector4())),uTraffic:un(1),uBridge:un(1),uTouch:un(null),uPools:un(null)};
export const params=new URLSearchParams(location.search),capture=params.get('capture')==='1';
export const readJSON=k=>JSON.parse($(k).textContent);
export function rawImage(k,type='jpeg'){return 'data:image/'+type+';base64,'+$(k).textContent.trim()}
export async function decode(id){
 const el=$(id);if(!el)throw new Error('找不到内嵌数据 '+id);
 const text=el.textContent.trim();
 let compressed;
 if(typeof Uint8Array.fromBase64==='function') compressed=Uint8Array.fromBase64(text);
 else {const a=atob(text);compressed=new Uint8Array(a.length);for(let j=0;j<a.length;j++)compressed[j]=a.charCodeAt(j)}
 const s=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
 const b=await new Response(s).arrayBuffer();
 el.remove();return b
}
export async function data(id){return JSON.parse(new TextDecoder().decode(await decode(id)))}
export async function texture(k,ext='jpeg',linear=false,keep=false){
 const img=new Image();img.src=rawImage(k,ext);await img.decode();
 const t=new T.Texture(img);if(!linear)t.colorSpace=T.SRGBColorSpace;
 t.anisotropy=8;t.needsUpdate=true;if(!keep)$(k).remove();return t;
}
export function xyz(arr){
 for(let i=0;i<arr.length;i+=3){const y=arr[i+1];arr[i+1]=arr[i+2];arr[i+2]=-y}
 return arr
}
export async function loadMesh(key){
 const a=await decode('layer-'+key),[n,m]=new Uint32Array(a,0,2),p=new Float32Array(a,8,n*3),idx=new Uint32Array(a,8+n*12,m);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(xyz(p),3));geo.setIndex(new T.BufferAttribute(idx,1));
 geo.computeVertexNormals();geo.computeBoundingSphere();return geo;
}
export function attachShader(m,key,uniforms,defs='',fragdefs='',vert='',frag='',pos='#include <color_fragment>',tail=undefined,normal=undefined,noenv=false){
 m.customProgramCacheKey=()=>key;
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,uniforms);
  sh.vertexShader=defs+'\n'+sh.vertexShader.replace('#include <project_vertex>',vert+'\n#include <project_vertex>');
  sh.fragmentShader=fragdefs+'\n'+sh.fragmentShader.replace(pos,pos+'\n'+frag);
  if(tail)sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',tail+'\n#include <opaque_fragment>');
  if(normal)sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+normal);
  if(noenv)sh.fragmentShader=sh.fragmentShader.replace('#include <lights_fragment_maps>','');
  // MSAA: sample narrow foliage, wings and emitters inside the covered portion of the pixel.
  if(/^(matte-foliage|bird-ivory|strip-)/.test(key)){
   sh.vertexShader='#undef varying\n#define varying centroid out\n'+sh.vertexShader;
   sh.fragmentShader='#undef varying\n#define varying centroid in\n'+sh.fragmentShader;
  }
 };
 return m
}
export const layerNames={architecture:'地标建筑',blocks:'城市街区',roads:'道路与桥梁',trees:'林木植被',river:'水面与倒影',traffic:'车船与路灯',birds:'飞鸟',tags:'地名标注'};
export function layersOf(scene){
 const ls={};for(const [k,v] of Object.entries(layerNames)){const g=new T.Group();g.name=v;scene.add(g);ls[k]=g}return ls
}
export const ramp=`
float hash21(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
}
float honeycomb(vec2 x){
  vec2 p=floor(x),t=smoothstep(vec2(.11),vec2(.89),fract(x));
  return mix(mix(hash21(p),hash21(p+vec2(1.,0.)),t.x),
             mix(hash21(p+vec2(0.,1.)),hash21(p+vec2(1.,1.)),t.x),t.y);
}
float band(float phase) {
 float f=fract(phase);
 return smoothstep(.025,.145,f)*(1.-smoothstep(.255,.765,f));
}
float laneDistance(vec2 q,vec2 a,vec2 b){
 vec2 p=b-a;return length(q-a-p*clamp(dot(q-a,p)/dot(p,p),0.,1.));
}
vec3 dgCue(vec3 world){
 vec2 p=vec2(world.x,-world.z)*.001;
 float s=mod(uTime,48.);
 float z=world.y*.001;
 vec2 a=vec2(-.979,3.24),b=vec2(-1.335,2.56),c=vec2(-2.167,1.59),d=vec2(-2.82,1.44),e=vec2(-3.33,1.04);
 float toBank=min(min(laneDistance(p,a,b),laneDistance(p,b,c)),min(laneDistance(p,c,d),laneDistance(p,d,e)));
 float along=dot(p-e,vec2(.71,.70));
 float crest=length(p-vec2(2.487,-.083));
 float cbd=length(p-vec2(1.346,-.424));
 float core=length(p-vec2(.17,.16));
 float eta=along*.117+toBank*.249+z*.49;
 float tide=band(s*.25-eta+.07);
 float ridge=band((s-12.)/4.-crest*.234-z*.97);
 float gold=band((s-24.)/4.-cbd*.279-z*1.13);
 float returnF=band((s-36.)/3.+core*.265-z*.48);
 float r=smoothstep(11.,12.9,s)*(1.-smoothstep(22.6,24.9,s));
 float g=smoothstep(22.6,24.9,s)*(1.-smoothstep(34.9,36.9,s));
 float f=smoothstep(34.9,36.9,s)*(1.-smoothstep(45.1,47.78,s));
 float t=(1.-smoothstep(11.,12.9,s))*smoothstep(0.,1.55,s);
 float pair=smoothstep(.25,.8,.5+.49*sin((s-36.)*1.56+toBank*2.37-core*2.61+z*11.));
 vec3 cyan=vec3(.009,.889,1.76),azure=vec3(.029,.354,1.77),amber=vec3(1.79,.701,.069);
 vec3 wave=t*mix(azure,cyan,tide)*(.231+tide*1.57)
   +r*mix(vec3(.074,.32,.93),vec3(.029,1.29,1.61),ridge)*(.235+ridge*1.84)
   +g*amber*(.16+gold*1.47)
   +f*mix(cyan,amber,pair)*(.14+1.63*returnF+.38*tide);
 return wave;
}
`;
export const aa=`
float aaBar(float dist,float width,float px){
 float w=max(.001,px*1.65);
 return (1.-smoothstep(max(0.,width-w*.53),width+w*.64,dist))*clamp(1.5*width/max(.001,w*.78),.1,1.);
}
float panel(float a,float width,float px){
 float d=abs(fract(a)-.5);
 float box=aaBar(d,width,px);
 return mix(box,width*2.,smoothstep(.23,.82,px));
}
float tiled(vec2 p,float scale){
 vec2 a=p*scale;
 vec2 f=abs(fract(a)-.5);vec2 w=fwidth(a);
 return max(aaBar(.5-f.x,.018,w.x),aaBar(.5-f.y,.018,w.y))*(1.-smoothstep(.22,.63,max(w.x,w.y)));
}
`;