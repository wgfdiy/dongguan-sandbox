import * as T from 'three';
// Cull labels against a 2D grid of actual footprint rings, with a second pass for roof silhouettes.
export function occluders(camera,groups,buildings,models,height){
 const map=new Map(),size=128;
 const key=(x,y)=>x*1000+y;
 for(const [c,z,h,ps,idx,rings] of buildings){
  let loX=1e5,loY=1e5,hiX=-1e5,hiY=-1e5;
  for(const [x,y] of ps){loX=Math.min(loX,x);loY=Math.min(loY,y);hiX=Math.max(hiX,x);hiY=Math.max(hiY,y)}
  const box={h,z,ps,rings,stamp:0};
  for(let u=Math.floor(loX/size);u<=Math.floor(hiX/size);u++)
   for(let v=Math.floor(loY/size);v<=Math.floor(hiY/size);v++){
    const k=key(u,v);let cell=map.get(k);
    if(!cell){cell={list:[],max:0};map.set(k,cell)}
    cell.list.push(box);cell.max=Math.max(cell.max,h)
   }
 }
 const landmarks=models.map(c=>{c.updateMatrixWorld(true);return {id:c.userData.site,g:c,box:new T.Box3().setFromObject(c)}});
 let ctr=0;const cast=new T.Raycaster(),pick=new T.Vector3();
 function hidden(pt,id){
  const eye=camera.position,dx=pt.x-eye.x,dy=eye.z-pt.z,dz=pt.y-eye.y;
  const horizontal=Math.hypot(dx,dy),steps=Math.ceil(horizontal/35);
  ctr++;
  let last=-Infinity;
  for(let i=0;i<=steps;i++){
   const f=i/Math.max(1,steps),x=eye.x+f*dx,y=-eye.z+f*dy,h=eye.y+f*dz;
   if(h<195&&height(x,-y)>h+1.9)return true;
   if(!groups.blocks.visible)continue;
   const k=key(Math.floor(x/size),Math.floor(y/size));
   if(k===last)continue;last=k;
   const cell=map.get(k);
   if(!cell||cell.max<Math.min(eye.y,pt.y))continue;
   for(const b of cell.list){
    if(b.stamp===ctr)continue;b.stamp=ctr;
    if(b.h<Math.min(eye.y,pt.y))continue;
    let base=0;
    for(const n of b.rings){
     for(let j=0;j<n;j++){
      const a=b.ps[base+j],p=b.ps[base+(j+1)%n],ax=a[0]-eye.x,ay=a[1]+eye.z,ex=p[0]-a[0],ey=p[1]-a[1];
      const det=dx*ey-dy*ex;if(Math.abs(det)<1.e-8)continue;
      const s=(ax*ey-ay*ex)/det;
      if(s<=0||s>=1)continue;
      const h0=eye.y+s*dz;if(h0>b.h||h0<b.z)continue;
      const u=(ax*dy-ay*dx)/det;
      if(u>=0&&u<=1)return true;
     }
     base+=n;
    }
   }
  }
  if(groups.architecture.visible){
   cast.ray.origin.copy(eye);cast.ray.direction.subVectors(pt,eye).normalize();cast.far=eye.distanceTo(pt)-1.8;
   for(const row of landmarks){
    if(id===row.id||!cast.ray.intersectBox(row.box,pick)||pick.distanceTo(eye)>cast.far)continue;
    if(cast.intersectObjects(row.g.children,false).length)return true;
   }
  }
  return false;
 }
 // Static camera: no need to raycast every frame of a 48-second show.
 const lastMatrix=new T.Matrix4();let flags='',cache=new Map();
 const hiddenLabel=(it)=>{
   const f=Number(groups.architecture.visible)+2*Number(groups.blocks.visible);
   if(f!==flags||!lastMatrix.equals(camera.matrixWorld)){cache.clear();flags=f;lastMatrix.copy(camera.matrixWorld)}
   if(!cache.has(it))cache.set(it,hidden(it.point,it.id));
   return cache.get(it)
 }
 // Camera guard. Rasterize the local top envelope of each landmark at 2 m,
 // including open crown frames, then use the neighbourhood grid for wall edges.
 for(const entry of landmarks){
  const {g,box}=entry,origin=g.position;
  const width=1+Math.ceil((box.max.x-box.min.x)*.5),depth=1+Math.ceil((box.max.z-box.min.z)*.5);
  const top=new Float32Array(width*depth);
  for(const mesh of g.children){
   const pos=mesh.geometry.attributes.position.array,index=mesh.geometry.index.array;
   const ox=origin.x-box.min.x,oz=origin.z-box.min.z;
   for(let j=0;j<index.length;j+=3){
    const a=index[j]*3,b=index[j+1]*3,c=index[j+2]*3;
    const xmin=Math.max(0,Math.floor((ox+Math.min(pos[a],pos[b],pos[c]))*.5));
    const xmax=Math.min(width-1,Math.floor((ox+Math.max(pos[a],pos[b],pos[c]))*.5));
    const zmin=Math.max(0,Math.floor((oz+Math.min(pos[a+2],pos[b+2],pos[c+2]))*.5));
    const zmax=Math.min(depth-1,Math.floor((oz+Math.max(pos[a+2],pos[b+2],pos[c+2]))*.5));
    const hi=origin.y+Math.max(pos[a+1],pos[b+1],pos[c+1]);
    for(let w=zmin;w<=zmax;w++)for(let x=xmin;x<=xmax;x++){
     const t=w*width+x;top[t]=Math.max(top[t],hi)
    }
   }
  }
  Object.assign(entry,{width,depth,top});
 }
 const peak=groups.architecture.children.filter(o=>o.userData.site===13&&o.name.startsWith('peak')&&/Gold|Red|Tile|Pavilion|Roof/.test(o.name)).map(o=>new T.Box3().setFromObject(o).expandByScalar(2.5));
 const safe=(eye,padding=4)=>{
  let ceiling=height(eye.x,eye.z)+5;
  if(groups.architecture.visible){
   for(const box of peak)if(eye.x>box.min.x&&eye.x<box.max.x&&eye.z>box.min.z&&eye.z<box.max.z)ceiling=Math.max(ceiling,box.max.y+1.5);
   for(const {box,width,depth,top} of landmarks){
    if(eye.x<box.min.x-padding||eye.x>box.max.x+padding||eye.z<box.min.z-padding||eye.z>box.max.z+padding)continue;
    const u=(eye.x-box.min.x)*.5,v=(eye.z-box.min.z)*.5,r=padding*.5;
    for(let y=Math.max(0,Math.floor(v-r));y<=Math.min(depth-1,v+r);y++)
     for(let x=Math.max(0,Math.floor(u-r));x<=Math.min(width-1,u+r);x++)
      ceiling=Math.max(ceiling,top[y*width+x]+padding)
   }
  }
  if(!groups.blocks.visible||eye.y>455)return ceiling;
  for(let a=Math.floor((eye.x-padding)/size);a<=Math.floor((eye.x+padding)/size);a++)for(let b=Math.floor((-eye.z-padding)/size);b<=Math.floor((-eye.z+padding)/size);b++){
   const cell=map.get(key(a,b));if(!cell||cell.max+padding<=ceiling)continue;
   for(const row of cell.list){
    if(row.h+padding<=ceiling)continue;
    let inside=false,near=false,base=0;
    for(const n of row.rings){
     for(let i=0;i<n;i++){
      const x=row.ps[base+i],y=row.ps[base+(i+1)%n];
      const u=x[0]-eye.x,v=x[1]+eye.z,du=y[0]-x[0],dv=y[1]-x[1];
      if((v>0)!=(v+dv>0)&&u-v*du/dv>0)inside=!inside;
      const t=Math.min(1,Math.max(0,-(u*du+v*dv)/(du*du+dv*dv+1e-9)));
      if((u+t*du)**2+(v+t*dv)**2<padding*padding){near=true;break}
     }
     if(near)break;
     base+=n
    }
    if(inside||near)ceiling=Math.max(ceiling,row.h+padding+Math.min(6,(row.h-row.z)*.11));
   }
  }
  return ceiling
 };
 hiddenLabel.safe=safe;
 return hiddenLabel
}
