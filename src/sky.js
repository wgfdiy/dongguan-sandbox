import * as T from 'three';
import {un,U,V,clamp} from './core.js';
function atmosphere(night){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
 const ctx=canvas.getContext('2d'), grad=ctx.createLinearGradient(0,0,0,512);
 const stops=night?['#06142e','#0e2653','#3a5b86','#5e6580','#151d32','#050e1b']:['#4082c3','#88bae0','#dae5ec','#fff3da','#8297a2','#475458'];
 [0,.32,.471,.501,.6,1].forEach((x,j)=>grad.addColorStop(x,stops[j]));
 ctx.fillStyle=grad;ctx.fillRect(0,0,1024,512);
 let st=4586;
 const rnd=()=>((st=Math.imul(1664525,st)+1013904223>>>0)/4294967296);
 for(let z=0;z<2;z++){
  let x=0;
  while(x<1024){
   let w=Math.round(4+rnd()*33),h=Math.round(7+rnd()**2*61);
   let y=258+z*11-Math.floor(h*.62);
   ctx.fillStyle=(night?['#1d304e','#152441','#243553','#243955']:['#698293','#88a1b1','#758e9c','#455f72'])[Math.floor(rnd()*4)];
   ctx.fillRect(x,y,w,79);ctx.fillStyle='rgba(205,221,225,.16)';ctx.fillRect(x,y,w*.19,h);
   for(let r=y+2;r<=290;r+=4)for(let k=x+1;k<x+w-2;k+=3){
    ctx.fillStyle=night?rnd()<.29?'#ffd08a':rnd()<.16?'#71ccec':'#233754':'rgba(211,231,240,.16)';
    ctx.fillRect(k,r,2,1.6)
   }
   x+=w+Math.round(3*rnd())
  }
 }
 if(!night){const gl=ctx.createRadialGradient(653,170,0,653,170,125);gl.addColorStop(0,'#fff7df');gl.addColorStop(.99,'#ffe8bd00');ctx.fillStyle=gl;ctx.fillRect(440,0,425,312)}
 const tex=new T.CanvasTexture(canvas);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.SRGBColorSpace;return tex;
}
export function createSky(scene,renderer){
 const pm=new T.PMREMGenerator(renderer);
 const envs=[false,true].map(n=>{const t=atmosphere(n);const t2=pm.fromEquirectangular(t);t.dispose();return t2});
 pm.dispose();
 const groundSky=new T.Mesh(new T.SphereGeometry(19500,48,25),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,fog:false,uniforms:U,
  vertexShader:`varying vec3 vD; void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position.z=gl_Position.w*.99999;}`,
  fragmentShader:`varying vec3 vD;uniform float uNight;uniform vec3 uSun;
  float hash(vec2 p){return fract(sin(dot(p,vec2(43.45,25.41)))*36245.548);}
  float noise(vec2 q){vec2 p=floor(q),a=fract(q);a=a*a*(3.-2.*a);
  return mix(mix(hash(p),hash(p+vec2(1.,0.)),a.x),mix(hash(p+vec2(0.,1.)),hash(p+vec2(1.)),a.x),a.y);}
  void main(){
   vec3 d=normalize(vD);float h=clamp(d.y,0.,1.);
   vec3 day=mix(vec3(.621,.784,.901),vec3(.036,.169,.446),smoothstep(.0,.555,pow(h,.46)));
   vec3 night=mix(vec3(.011,.027,.058),vec3(.00065,.0018,.009),smoothstep(.0,.58,pow(h,.48)));
   vec2 q=d.xz/(.094+h)*1.12;
   float v=noise(q)*.51+noise(q*2.16)*.25+noise(q*5.3)*.145+noise(q*11.)*.071+noise(q*22.)*.047;
   float c=smoothstep(.465,.748,v)*smoothstep(.001,.143,h);
   float horizon=pow(max(0.,1.-abs(d.y)),19.);
   float sun=max(0.,dot(d,uSun));
   day=mix(day,vec3(.992,.973,.918),c*.71)+vec3(1.,.84,.64)*(.18*pow(sun,7.)+1.45*pow(sun,457.));
   night+=vec3(.024,.034,.058)*c+vec3(.043,.014,.008)*horizon*(.17+.73*v);
   day+=vec3(.149,.084,.028)*horizon;
   vec3 col=mix(day,night,uNight);
   gl_FragColor=vec4(col,1.);
  }`
 }));
 groundSky.renderOrder=-900;groundSky.frustumCulled=false;
 scene.add(groundSky);
 const hemi=new T.HemisphereLight(0xd9efff,0xa28b76,1.2);
 const sun=new T.DirectionalLight(0xffeed8,2.35);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 sun.shadow.camera.near=2;sun.shadow.camera.far=13005;sun.shadow.radius=2.4;
 scene.add(sun,sun.target,hemi);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 scene.fog=new T.FogExp2(0xcdddde,.00019);
 let code='';let shadowCount=0;
 function quantize(camera,target,force=false){
  const distance=camera.position.distanceTo(target);
  let size=distance>2480?3190:distance>1340?1890:distance>675?1090:distance>304?590:distance>139?325:160;
  const tile=size/5;
  const tx=Math.round(target.x/tile)*tile,tz=Math.round(target.z/tile)*tile;
  const info=[tx,tz,size].join('|');
  if(!force&&code===info)return false;
  code=info;sun.target.position.set(tx,18,tz);sun.position.copy(sun.target.position).addScaledVector(U.uSun.value,6460);
  const sc=sun.shadow.camera;sc.left=-size;sc.right=size;sc.top=size;sc.bottom=-size;sc.updateProjectionMatrix();
  sun.shadow.bias=-.000012;sun.shadow.normalBias=clamp(size/3400,.073,.865);
  renderer.shadowMap.needsUpdate=true;shadowCount++;return true;
 }
 function set(night){
  U.uNight.value=+night;
  scene.environment=envs[+night].texture;scene.environmentIntensity=night?.157:.506;
  scene.fog.color.setRGB(...(night?[.012,.028,.059]:[.395,.548,.67]));scene.fog.density=night?.000111:.000085;
  hemi.color.set(night?0x9bbfff:0xc3e0fa);hemi.groundColor.set(night?0x40597a:0x9a886d);hemi.intensity=night?.15:.865;
  sun.color.set(night?0x87afff:0xffe5bf);sun.intensity=night?.197:3.19;
  renderer.shadowMap.needsUpdate=true;
 }
 set(false);
 return {sun,hemi,quantize,set,stats:()=>({count:shadowCount,map:sun.shadow.map?.width,area:code})}
}
export function createPost(renderer){
 const gl=renderer.getContext(),hdr=!!gl.getExtension('EXT_color_buffer_float');
 const low=Math.min(innerWidth,innerHeight)<540;
 const type=hdr?T.HalfFloatType:T.UnsignedByteType;
 const n=gl.getInternalformatParameter(gl.RENDERBUFFER,hdr?gl.RGBA16F:gl.RGBA8,gl.SAMPLES);
 const samples=Array.from(n).find(x=>x<=4)||0;
 const target=new T.WebGLRenderTarget(1,1,{type,depthBuffer:true,samples});
 target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
 target.depthTexture.magFilter=T.NearestFilter;target.depthTexture.minFilter=T.NearestFilter;
 const a=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false});
 const b=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false});
 const view=new T.OrthographicCamera(-1,1,1,-1,.01,10);view.position.z=1;
 const screen=new T.Scene(),plane=new T.Mesh(new T.PlaneGeometry(2,2));screen.add(plane);
 const make=(uniforms,body)=>new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:'varying vec2 vUv;\n'+body});
 const cut=make({img:un(target.texture),d:un(new T.Vector2())},`uniform sampler2D img;uniform vec2 d;
 vec3 high(vec2 p){vec3 c=texture2D(img,p).rgb;return c*smoothstep(.20,.91,max(max(c.r,c.g),c.b));}
 void main(){
  vec3 c=high(vUv)*.36+(high(vUv+d)+high(vUv-d)+high(vUv+vec2(d.x,-d.y))+high(vUv+vec2(-d.x,d.y)))*.16;
  gl_FragColor=vec4(c,1.);
 }`);
 const blur=make({img:un(null),d:un(new T.Vector2())},`uniform sampler2D img;uniform vec2 d;void main(){
  vec3 c=texture2D(img,vUv).rgb*.227027;
  c+=.3162162*(texture2D(img,vUv+1.384615*d).rgb+texture2D(img,vUv-1.384615*d).rgb);
  c+=.0702703*(texture2D(img,vUv+3.230769*d).rgb+texture2D(img,vUv-3.230769*d).rgb);
  gl_FragColor=vec4(c,1.);
 }`);
 const mix=make({img:un(target.texture),halo:un(a.texture),uNight:U.uNight,glow:un(.265),zMap:un(target.depthTexture),zRange:un(new T.Vector2()),tangent:un(1),pixel:un(new T.Vector2()),aoWeight:un(.39)},`
 uniform sampler2D img,halo,zMap;uniform float uNight,glow,aoWeight,tangent;
 uniform vec2 zRange,pixel;
 vec3 filtered(vec3 center){
  vec2 j=pixel*.883;
  vec3 l=texture2D(img,vUv-vec2(j.x,0.)).rgb,r=texture2D(img,vUv+vec2(j.x,0.)).rgb;
  vec3 a=texture2D(img,vUv-vec2(0.,j.y)).rgb,b=texture2D(img,vUv+vec2(0.,j.y)).rgb;
  vec3 laplace=(a+b+l+r)*.25;
  vec3 gray=vec3(.25,.648,.102);
  float diff=abs(sqrt(max(.0,dot(center,gray)))-sqrt(max(.0,dot(laplace,gray))));
  float opt=mix(.14,.607,smoothstep(.029,.127,diff));
  vec3 lo=min(min(a,b),min(l,r)),hi=max(max(a,b),max(l,r));
  vec3 bound=clamp(center,lo*.785-.018,hi*1.45+.057);
  float side=abs(dot(a-b,gray))+abs(dot(l-r,gray));
  vec2 xy=pixel*.936;
  vec3 around=(texture2D(img,vUv+xy).rgb+texture2D(img,vUv-xy).rgb+texture2D(img,vUv+vec2(xy.x,-xy.y)).rgb+texture2D(img,vUv+vec2(-xy.x,xy.y)).rgb)*.25;
  vec3 result=mix(mix(center,bound,.68*(1.-smoothstep(.076,.477,side))),laplace,opt);
  float pulse=abs(dot(around-center,gray));
  float narrow=1.-smoothstep(.036,.16,side);
  // Extend reconstruction only at high-frequency peaks. Keep straight edges and low-contrast textures sharp.
  result=mix(result,around,(.052+.185*smoothstep(.009,.094,pulse))*(.74+.26*narrow));
  vec3 four=texture2D(img,vUv+pixel*vec2(1.7,.58)).rgb+texture2D(img,vUv-pixel*vec2(1.7,.58)).rgb+
            texture2D(img,vUv+pixel*vec2(-.58,1.7)).rgb+texture2D(img,vUv-pixel*vec2(-.58,1.7)).rgb;
  vec3 crossAvg=(laplace+around)*.5;
  float midLight=sqrt(max(.0,dot(crossAvg,gray)));
  float prominence=abs(sqrt(max(.0,dot(center,gray)))-midLight);
  float energy=length(sqrt(max(a,vec3(.0)))-sqrt(max(b,vec3(.0))))+length(sqrt(max(l,vec3(.0)))-sqrt(max(r,vec3(.0))));
  float independent=1.-smoothstep(.14,.79,energy);
  float grain=smoothstep(.025,.19,prominence);
  float amount=(.053+.26*grain)*(.52+.48*independent);
  vec3 re=clamp(four*.25,lo*.69-.025,hi*1.27+.041);
  vec3 mid=mix(result,mix(crossAvg,re,.814),amount);
  vec2 step2=vec2(1.283,-1.283)*pixel;
  vec3 diag=(texture2D(img,vUv+step2).rgb+texture2D(img,vUv-step2).rgb+
       texture2D(img,vUv+abs(step2)).rgb+texture2D(img,vUv-abs(step2)).rgb)*.25;
  float edge=smoothstep(.02,.177,abs(sqrt(max(.0,dot(diag,gray)))-sqrt(max(.0,dot(result,gray)))));
  float nearEdge=(.048+.155*edge)*(.44+.56*independent);
  vec3 resolved=mix(mid,clamp(diag,lo*.806-.02,hi*1.12+.04),nearEdge);
  // Tone-weighted reconstruction. Small, bright subpixel silhouettes have greater leverage in linear HDR.
  vec3 local=mix(crossAvg,mix(four*.25,diag,.57),.51);
  float dc=abs(sqrt(max(.0,dot(local,gray)))-sqrt(max(.0,dot(resolved,gray))));
  float energyLocal=length(max(hi-lo,vec3(0.)));
  float microContrast=smoothstep(.025,.158,dc)*(.18+.13*independent);
  vec3 protectedLocal=clamp(local,lo*.85-.017,hi*1.14+.016);
  return mix(resolved,protectedLocal,microContrast*(.77+.23*smoothstep(.031,.45,energyLocal)));
 }
 float depthAt(vec2 coords){
  float x=texture2D(zMap,coords).r;
  return zRange.y/(1.+(1.-x)*(zRange.y/zRange.x-1.));
 }
 float sides(vec2 stepUV,float span,float z){
  float a=z-depthAt(vUv-stepUV),b=z-depthAt(vUv+stepUV);
  float falloff=1.-smoothstep(span*1.64+1.,span*4.72+4.,min(abs(a),abs(b)));
  a=mix(a,0.,smoothstep(span*4.9+2.,span*9.5+7.,abs(a)));
  b=mix(b,0.,smoothstep(span*4.9+2.,span*9.5+7.,abs(b)));
  float c=a*inversesqrt(a*a+span*span)+b*inversesqrt(b*b+span*span);
  return clamp(c-.093,0.,1.)*falloff;
 }
 float creases(){
  float z=depthAt(vUv);if(z>8700.||aoWeight<.01)return 0.;
  float mpp=max(.001,tangent*z);
  float r=clamp(7.5/mpp,3.1,20.);
  vec2 s=r*pixel;float span=r*mpp;
  float value=0.;
  value+=sides(s*vec2(.28,0.),span*.28,z);
  value+=sides(s*vec2(0.,.28),span*.28,z);
  value+=sides(s*vec2(.432,.432),span*.611,z);
  value+=sides(s*vec2(.432,-.432),span*.611,z);
  value+=sides(s*vec2(.955,.292),span,z);
  value+=sides(s*vec2(-.292,.955),span,z);
  return value*(aoWeight/6.)*(1.-smoothstep(2200.,8000.,z));
 }
 vec3 fine(vec3 c){return clamp((c*(2.43*c+.055))/(c*(2.18*c+.72)+.163),0.,1.);}
 void main(){
  vec3 c=filtered(texture2D(img,vUv).rgb);
  if(uNight>.5){
   c+=texture2D(halo,vUv).rgb*glow;
   float top=max(.0001,max(c.r,max(c.g,c.b)));
   c=mix(c*(1.08/(1.+top*.69)),fine(c*1.04),.215);
  }else {
   c=fine(c*.865*(1.-creases()));
   float sun=dot(c,vec3(.299,.587,.114));c=mix(vec3(sun),c,1.045);c=clamp((c-.33)*1.058+.33,vec3(.005,.008,.011),vec3(1.));
  }
  vec2 q=(vUv-.5)*1.6;c*=1.-.123*dot(q,q);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`);
 const depthCopy=make({zMap:un(target.depthTexture),zRange:mix.uniforms.zRange},`
  uniform sampler2D zMap;uniform vec2 zRange;void main(){
   float r=texture2D(zMap,vUv).r;
   float d=zRange.y/(1.+(1.-r)*(zRange.y/zRange.x-1.));
   // Encode positive axial camera depth as an unsigned, big-endian count of 2 mm.
   float v=floor(min(16777214.,max(0.,d*500.))+.5);
   gl_FragColor=vec4(floor(v/65536.),mod(floor(v/256.),256.),mod(v,256.),255.)/255.;
  }`);
 function depthImage(){
  pass(depthCopy,null);
  const depth=renderer.domElement.toDataURL('image/png');
  pass(mix,null);
  return depth
 }
 function pass(mat,tar){plane.material=mat;renderer.setRenderTarget(tar);renderer.render(screen,view)}
 let deliveryW=1,deliveryH=1;
 function resize(w,h,dpr,density=1){
  renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);w=Math.floor(w*dpr);h=Math.floor(h*dpr);
  deliveryW=w;deliveryH=h;target.setSize(Math.round(w*density),Math.round(h*density));a.setSize(Math.ceil(w/5),Math.ceil(h/5));b.setSize(a.width,a.height);cut.uniforms.d.value.set(1.24/w,1.24/h)
 }
 let sceneStats={};
 function draw(scene,cam){
  renderer.setRenderTarget(target);renderer.render(scene,cam);
  mix.uniforms.zRange.value.set(cam.near,cam.far);
  mix.uniforms.pixel.value.set(1/deliveryW,1/deliveryH);
  mix.uniforms.tangent.value=Math.tan(cam.fov*Math.PI/360)*2/deliveryH;
  sceneStats={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
  if(U.uNight.value===1){
   pass(cut,a);
   for(let i=0;i<4;i++){
    const step=i<2?.76:1.51;
    blur.uniforms.d.value.set(i%2?0:step/a.width,i%2?step/a.height:0);
    blur.uniforms.img.value=(i%2?b:a).texture;
    pass(blur,i%2?a:b)
   }
  }
  pass(mix,null);
 }
 return {resize,draw,depthImage,stats:()=>({...sceneStats,hdr,samples,edgeAO:mix.uniforms.aoWeight.value,width:deliveryW,height:deliveryH,sceneWidth:target.width,sceneHeight:target.height,bloom:U.uNight.value===1?5:0}),setGlow:n=>mix.uniforms.glow.value=n,setAO:n=>mix.uniforms.aoWeight.value=n}
}