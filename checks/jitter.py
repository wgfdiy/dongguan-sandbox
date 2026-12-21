import numpy as np,sys,json
from pathlib import Path
def read(f):return json.loads(Path(f).read_bytes())
def write(f,d):Path(f).write_text(json.dumps(d,ensure_ascii=False),encoding='utf8')
import cv2,time
cv2.setNumThreads(3)
dir=Path("check")/(sys.argv[1] if len(sys.argv)>1 else 'micro')
meta=read(dir/'run.json');width,height=meta['render']['width'],meta['render']['height']
x0,y0=np.meshgrid(2*(np.arange(width,dtype='f')+.5)/width-1,1-2*(np.arange(height,dtype='f')+.5)/height)
def im(f):
 pic=cv2.imread(str(dir/(f['tag']+'.png')),cv2.IMREAD_GRAYSCALE)
 dep=cv2.imread(str(dir/(f['tag']+'-z.png')),cv2.IMREAD_COLOR)
 d=np.float32(dep[:,:,0])*.002+np.float32(dep[:,:,1])*.512+np.float32(dep[:,:,2])*131.072
 assert np.max(d)>5 and np.min(d)>0,(np.min(d),np.max(d))
 assert pic.shape==d.shape==(height,width)
 p=np.array(f['projection']).reshape(4,4).T;v=np.array(f['view']).reshape(4,4).T
 return dict(tag=f['tag'],g=pic,d=d,p=p,v=v)
def warp(mid,l):
 p=l['p'];z=mid['d'];M=np.float32(l['v']@np.linalg.inv(mid['v']))
 u=(x0+np.float32(mid['p'][0,2]))/np.float32(mid['p'][0,0])
 v=(y0+np.float32(mid['p'][1,2]))/np.float32(mid['p'][1,1])
 def axis(r):return ((M[r,0]*u+M[r,1]*v-M[r,2])*z+M[r,3])
 d=-axis(2)
 xn=(axis(0)*np.float32(p[0,0])/d+np.float32(1-p[0,2]))*(width*.5)-.5
 yn=(np.float32(1+p[1,2])-axis(1)*np.float32(p[1,1])/d)*(height*.5)-.5
 def sample(a,mode=cv2.INTER_LINEAR):return cv2.remap(a,xn,yn,mode,borderMode=cv2.BORDER_CONSTANT)
 ok=(d>0)&(z<16000)&(xn>=1)&(xn<width-2)&(yn>=1)&(yn<height-2)
 ok&=np.abs(sample(l['d'],cv2.INTER_NEAREST)-d)<.036+.0025*d
 g=sample(l['g'])
 return ok,g,sample(cv2.erode(l['g'],None),cv2.INTER_NEAREST),sample(cv2.dilate(l['g'],None),cv2.INTER_NEAREST)
def evaluate(row):
 frames=row['frames'];vals=[];seeds=[];area=width*height
 def pair(x,y):
  raw=cv2.absdiff(x['g'],y['g'])
  return {'frame':x['tag'],'mae':round(float(raw.mean()),5),'gt32':int((raw>32).sum()),'gt64':int((raw>64).sum()),'gt96':int((raw>96).sum())}
 def three(a,b,c):
  v1,g1,lo1,hi1=warp(b,a);v2,g2,lo2,hi2=warp(b,c)
  z=b['d'];valid=v1&v2
  current=np.int16(b['g'])
  forward=current-g1;backward=current-g2
  pale=(forward>32)&(backward>32);dark=(forward<-32)&(backward<-32)
  flicker=valid&(pale|dark)
  edge=(cv2.dilate(z,None)-cv2.erode(z,None))<(.12+z*.016)
  feature=valid&edge
  # Require a light/dark value outside both projected 3 x 3 neighbourhoods.
  strict=feature&(((current-np.maximum(hi1,hi2))>32)|((np.minimum(np.int16(lo1),lo2)-current)>32))
  count=int(strict.sum());largest=0;xy=[]
  if count:
   n,labels,stats,centres=cv2.connectedComponentsWithStats(strict.astype('uint8'),8)
   largest=int(stats[1:,4].max());q=1+int(stats[1:,4].argmax());xy=list(map(int,centres[q]))
  raw=((current-a['g']>32)&(current-c['g']>32))|((current-a['g']<-32)&(current-c['g']<-32))
  return dict(mid=b['tag'],rawTurn=int(raw.sum()),valid=int(valid.sum()),validFlip=int(flicker.sum()),interior=int(feature.sum()),strict=count,largest=largest,xy=xy)
 a=im(frames[0]);b=im(frames[1]);vals.append(pair(a,b))
 for f in frames[2:]:
  c=im(f);vals.append(pair(b,c));seeds.append(three(a,b,c));a,b=b,c
 def sumz(key):return sum(t[key] for t in seeds)
 jump=sum(t['gt32'] for t in vals)
 summary=dict(id=row['id'],frames=len(frames),delta=round(float(np.mean(row['motion'])),6),
  dmin=round(float(min(row['motion'])),6),dmax=round(float(max(row['motion'])),6),staticPixels=0 if row['static'][0]['sameColor'] else -1,
  rawMean=round(float(np.mean([t['mae']for t in vals])),4),
  rawJumpPercent=100*jump/(area*len(vals)),peakJumpPercent=100*max(t['gt32'] for t in vals)/area,
  gt64Percent=100*sum(t['gt64']for t in vals)/(area*len(vals)),rawTurnPercent=100*sumz('rawTurn')/(area*len(seeds)),
  valid=sumz('valid'),regFlip=sumz('validFlip'),reversedPercent=100*sumz('validFlip')/max(1,sumz('valid')),
  interior=sumz('interior'),strict=sumz('strict'),strictPerM=1e6*sumz('strict')/max(1,sumz('interior')),
  largest=max(t['largest']for t in seeds),interiorPercent=100*sumz('interior')/(area*len(seeds)))
 print(summary['id'],'raw>32 %.3f'%summary['rawJumpPercent'],'flip %.4f'%summary['reversedPercent'],'suspect/million %.2f'%summary['strictPerM'],'max cc',summary['largest'],'coverage %.2f'%summary['interiorPercent'],flush=True)
 return dict(summary=summary,pairs=vals,triplets=seeds)
if __name__=='__main__':
 t=time.time()
 cases=[evaluate(row) for row in meta['cases']]
 write(dir/'metrics.json',dict(shape=[width,height],sha256=meta['sha256'],cases=cases))
 print('DONE',time.time()-t)