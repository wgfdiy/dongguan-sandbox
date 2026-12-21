from pathlib import Path
import numpy as np,collections,math,json
def read(f):return json.loads(Path(f).read_bytes())

motion=read('data/motion.json');cars=np.array(motion['cars'])
routes=read('data/transit.json')['routes']
def trajectories(cars,step=.125):
 times=np.arange(0.,48,step)
 bus=np.zeros((len(times),len(cars),8),np.float64)
 byline=collections.defaultdict(list)
 for n,v in enumerate(cars):byline[int(v[0])].append(n)
 for k,ids in byline.items():
  ps=routes[k][3]
  # JS stores cumulative horizontal length after each step in float32.
  seg=[0.]
  for a,b in zip(ps,ps[1:]):seg.append(float(np.float32(seg[-1]+math.hypot(b[0]-a[0],b[1]-a[1]))))
  w=np.array(ps)
  t=cars[ids]
  z=(times[:,None]*t[:,2]+t[:,1]*seg[-1])%seg[-1]
  def at(s):return np.stack([np.interp(s,seg,q)for q in w.T],axis=-1)
  pos=at(z);vec=at(z+2.25)-at(z-2.25)
  phi=np.arctan2(vec[:,:,1],vec[:,:,0])
  x=pos[:,:,0]-np.sin(phi)*t[:,3];y=pos[:,:,1]+np.cos(phi)*t[:,3]
  pitch=np.arctan2(vec[:,:,2]*np.sign(t[:,2]),np.linalg.norm(vec[:,:,:2],axis=-1))
  ang=phi+np.where(t[:,2]<0,np.pi,0)
  sc=np.ones_like(z)
  data=np.stack([x,y,pos[:,:,2],ang,pitch,sc,z,np.full(z.shape,seg[-1])],axis=-1)
  bus[:,ids]=data
 return times,bus
def envelope(bus,solid=False):
 # Box fitting the lower opaque body for the solid test. Full bounding box for candidates.
 if solid:x0,x1,y0,y1,z0,z1=-2.01,2.01,-.790,.790,.325,.773
 else:x0,x1,y0,y1,z0,z1=-2.303,2.292,-.949,.949,0,1.571
 a=bus[...,3];b=bus[...,4];sc=bus[...,5]
 x,y=np.cos(a),np.sin(a);c,s=np.cos(b),np.sin(b)
 u=np.stack([x*c,y*c,s],axis=-1);v=np.stack([-y,x,np.zeros_like(y)],axis=-1);w=np.stack([-x*s,-y*s,c],axis=-1)
 axes=np.stack([u,v,w],axis=-2)
 halves=np.array([x1-x0,y1-y0,z1-z0])*.5*sc[...,None]
 centroid=np.array([x0+x1,y0+y1,z0+z1])*.5*sc[...,None]
 position=bus[...,:3]+np.sum(axes*centroid[...,None],-2)
 return position,axes,halves
def sat(pack,pairs):
 # 15-axis separating plane test on oriented metre boxes.
 row,a,b=pairs.T
 pos,axes,he=pack;A=axes[row,a];B=axes[row,b]
 d=pos[row,b]-pos[row,a]
 cross=np.cross(A[:,:,None,:],B[:,None,:,:]).reshape(len(A),9,3)
 C=np.concatenate([A,B,cross],axis=1)
 length=np.linalg.norm(C,axis=-1);C=C/np.maximum(length,1e-9)[...,None]
 S=np.abs(np.einsum('ija,ika->ijk',C,A))@he[row,a][:,:,None]+np.abs(np.einsum('ija,ika->ijk',C,B))@he[row,b][:,:,None]
 L=S[:,:,0]-np.abs(np.einsum('ijk,ik->ij',C,d));L[length<1e-8]=1e5
 return L.min(1)
