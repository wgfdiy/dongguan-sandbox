from pathlib import Path
import numpy as np,hashlib,json,os
shot=Path('check')
def read(f):return json.loads(Path(f).read_bytes())
def sha(f):return hashlib.sha256(Path(f).read_bytes()).hexdigest()
def htmlsha():return sha(os.environ.get('DG_TEST_FILE','dist/dongguan-sandbox.html'))

import importlib.util
import sys,time
from scipy.spatial import cKDTree
def script(path):
 s=importlib.util.spec_from_file_location('vehicles',path)
 obj=importlib.util.module_from_spec(s);s.loader.exec_module(obj);return obj
api=script(Path(__file__).with_name('vehicle-audit.py'))
q=shot/'traffic'
def stats(a):
 flat=a.flatten()
 return {'percentiles':[0,10,50,95,99,99.9,100],'values':np.percentile(flat,[0,10,50,95,99,99.9,100]).tolist(),'over5cm':int((flat>.05).sum()),'over10cm':int((flat>.1).sum())}
def pos():
 bl=np.load(q/'bl-vehicles.npy',mmap_mode='r')
 trans=bl[:,:,:,3]
 xyz=bl[:,:,:,0]
 xp,yp,zp=xyz[:,:,0],xyz[:,:,1],xyz[:,:,2]
 a=np.arctan2(yp,xp);pitch=np.arctan2(zp,np.hypot(xp,yp))
 scale=np.linalg.norm(xyz,axis=2)
 return np.concatenate([trans,np.stack([a,pitch,scale],-1)],-1).astype('d')
def measure(bus):
 times=np.arange(len(bus))/24
 t=time.time()
 assert np.isfinite(bus).all()
 print('poses',len(bus),len(bus[0]),flush=True)
 sets=[];minimum=999;gap=999;records=[];ids=None;poses=0;world=0;total=0;timeNear=None
 for i,b in enumerate(bus):
  v=cKDTree(b[:,:3]).query_pairs(6.6,output_type='ndarray')
  if len(v):sets.append(np.column_stack((np.full(len(v),i),v)))
 if sets:
  pairs=np.vstack(sets);total=len(pairs)
  d=np.linalg.norm(bus[pairs[:,0],pairs[:,1],:3]-bus[pairs[:,0],pairs[:,2],:3],axis=1)
  gap=float(d.min());timeNear=pairs[np.argmin(d)].tolist()
  for k in range(0,len(bus),72):
   y=pairs[(pairs[:,0]>=k)&(pairs[:,0]<k+72)].copy()
   if not len(y):continue
   y[:,0]-=k;b=bus[k:k+72]
   val=api.sat(api.envelope(b),y)
   worst=int(np.argmax(val))
   if -val[worst]<minimum:
    minimum=float(-val[worst]);ids=y[worst].tolist();ids[0]+=k
   for j in np.nonzero(val>1e-4)[0]:
    f,c,d=y[j]
    records.append([int(f+k),int(c),int(d),float(val[j])])
  poses=len(records)
 report=dict(poses=int(len(bus)*len(bus[0])),maxExtent=[2.303,2.292,.949,1.571],frames=int(len(bus)),distanceCutoff=6.6,candidates=total,minCentreDistance=gap,closest=timeNear,minSeparatingProjection=minimum,closestProjection=ids,intersections=poses,details=records[:24])
 print('tested',report,time.time()-t,flush=True)
 return report
def compare(c1,c2):
 d=np.linalg.norm(c1[:,:,:3]-c2[:,:,:3],axis=2)
 ix=np.unravel_index(d.argmax(),d.shape)
 diff=c1[:,:,3]-c2[:,:,3]
 alpha=np.hypot(np.arctan2(np.sin(diff),np.cos(diff)),c1[:,:,4]-c2[:,:,4])
 sc=np.abs(c1[:,:,5]-c2[:,:,5])
 sample=dict(where=[int(t)for t in ix],a=c1[ix][:6].tolist(),b=c2[ix][:6].tolist())
 print('delta',stats(d),sample,flush=True)
 return dict(positionM=stats(d),max=sample,angleRad=np.percentile(alpha,[50,99,99.9,100]).tolist(),scaleDelta=np.percentile(sc,[50,99,99.9,100]).tolist())
def run():
 bs=read(q/'bl-vehicles.json')
 assert bs['source']==sha(sys.argv[1]) and bs['sha']==sha(q/'bl-vehicles.npy')
 B=pos()
 if 'trial'in sys.argv:
  times,W=api.trajectories(api.cars,1/24)
 else:
  Wrec=read(q/'web-vehicles.json')
  assert Wrec['html']==htmlsha() and Wrec['sha']==sha(q/'web-vehicles.f64')
  W=np.fromfile(q/'web-vehicles.f64','<f8').reshape((Wrec['nframes'],Wrec['cars'],6))
  assert W.shape==B.shape and Wrec['offline'] and not any(Wrec['events'].values())
 statB=measure(B);statW=measure(W);agreement=compare(B,W)
 if 'trial'in sys.argv:return
 times,Z=api.trajectories(api.cars,1/24)
 control=compare(W,Z)
 data=dict(html=Wrec['html'],blend=bs['source'],webStats=statW,blenderStats=statB,positionDifference=agreement,independentReconstruction=control)
 (q/'validation.json').write_text(json.dumps(data,indent=2),encoding='utf8')
 if statB['intersections'] or statW['intersections']:raise ValueError('Overlap found, see validation.json')
if __name__=='__main__':run()
