import * as T from "three";
import {ramp,un} from "./core.js";

// Sample the same spatial light field used by the live material pipeline.
// An unused buffer is created only when capture mode explicitly calls this check.
export function lightingSamples(renderer,buildings,cards) {
 const size=512,n=buildings.length+cards.length,h=Math.ceil(n/size);
 const pts=new Float32Array(n*3),coords=new Float32Array(n*2);
 const sections=new Int32Array(n);
 function place(i,k,x,y,z){
  pts.set([x,z,-y],i*3);coords.set([2*((i%size)+.5)/size-1,2*(Math.floor(i/size)+.5)/h-1],i*2);sections[i]=k;
 }
 buildings.forEach(([k,z,top,p],i)=>place(i,k,p[0][0],p[0][1],top));
 cards.forEach((v,i)=>place(i+buildings.length,5+i,...v.pos,6+v.bounds[2][1]*.64));
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pts,3));geo.setAttribute('pixel',new T.BufferAttribute(coords,2));
 const rt=new T.WebGLRenderTarget(size,h,{format:T.RGBAFormat,type:T.UnsignedByteType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false});
 const mat=new T.ShaderMaterial({
  uniforms:{uTime:un(0)},toneMapped:false,depthWrite:false,depthTest:false,
  vertexShader:'attribute vec2 pixel; varying vec3 level; uniform float uTime;\n'+ramp+'\nvoid main(){gl_Position=vec4(pixel,0.,1.);gl_PointSize=1.;level=dgCue(position);}',
  fragmentShader:'varying vec3 level;void main(){gl_FragColor=vec4(level*.2,1.);}'
 });
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const points=new T.Points(geo,mat);points.frustumCulled=false;scene.add(points);
 const original=renderer.getRenderTarget(),rgba=new Uint8Array(size*h*4);
 const peak=new Uint8Array(n*4),cool=new Uint8Array(n),gold=new Uint8Array(n);
 const averages=Array.from({length:17},(_,k)=>({group:k,count:0,cyan:0,gold:0,both:0,peaks:Array.from({length:4},()=>({active:0,min:255,max:0,sum:0})),sequence:[]}));
 const frames=96;let alpha=0;
 try{
  for(let s=0;s<frames;s++){
   const act=Math.floor(s/24),avg=new Float64Array(17);
   mat.uniforms.uTime.value=s/2;
   renderer.setRenderTarget(rt);renderer.render(scene,camera);renderer.readRenderTargetPixels(rt,0,0,size,h,rgba);
   for(let i=0;i<n;i++){
    const r=rgba[i*4],g=rgba[i*4+1],b=rgba[i*4+2],v=Math.max(r,g,b),j=i*4+act;
    if(!s)averages[sections[i]].count++;
    alpha+=+(rgba[4*i+3]!==255);
    peak[j]=Math.max(peak[j],v);avg[sections[i]]+=v;
    if(act<2&&b-r>=35)cool[i]=1;
    if(act===2&&r-b>=35)gold[i]=1;
   }
   averages.forEach((g,i)=>g.sequence.push(+(avg[i]/g.count).toFixed(4)));
  }
  for(let i=0;i<n;i++){
   const group=averages[sections[i]];group.cyan+=cool[i];group.gold+=gold[i];group.both+=cool[i]*gold[i];
   for(let k=0;k<4;k++){
    const a=group.peaks[k],v=peak[4*i+k];a.active+=+(v>=35);a.min=Math.min(a.min,v);a.max=Math.max(a.max,v);a.sum+=v
   }
  }
  return {gpu:'WebGL2 RGBA8',method:'dgCue × 0.2, one roof corner per building, 64% height at landmark anchor',n,frames,step:.5,alphaFailures:alpha,scale:51,threshold:35,groups:averages};
 }finally{renderer.setRenderTarget(original);geo.dispose();mat.dispose();rt.dispose()}
}
