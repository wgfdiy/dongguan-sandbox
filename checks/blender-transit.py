import bpy,json,sys,hashlib,time,collections
import numpy as np
from pathlib import Path
src=Path(sys.argv[sys.argv.index('--')+1]).resolve()
out=Path('check/traffic');out.mkdir(parents=True,exist_ok=True);start=time.time()
bpy.ops.wm.open_mainfile(filepath=str(src),load_ui=False,use_scripts=False)
sc=bpy.context.scene
cars=json.loads(Path('data/motion.json').read_bytes())['cars']
count=collections.Counter(p[4]for p in cars)
per=[np.where(np.asarray(cars)[:,4]==j)[0]for j in range(5)]
for c in bpy.context.view_layer.layer_collection.children:
 if not c.name.startswith(('06 ','08 ')):c.exclude=True
for c in bpy.data.objects:
 if '姿态' in c.name:continue
 if c.get('运动轨迹','').startswith(('heron','egret','ferry'))or c.name.startswith('路灯及岸灯'):c.hide_viewport=True
dg=bpy.context.evaluated_depsgraph_get();dg.update()
test='short'in sys.argv
length=3 if test else 1152
assert sc.render.fps==24
file=out/('bl-short.npy' if test else 'bl-vehicles.npy')
outmat=np.lib.format.open_memmap(file,'w+',dtype='f',shape=(length,len(cars),3,4))
for f in range(length):
 sc.frame_set(f+1);dg.update()
 sets=collections.defaultdict(list)
 for it in dg.object_instances:
  if it.is_instance:
   name=it.object.original.get('母版','')
   if name.startswith('car'):
    sets[int(name[3:])].append(tuple(tuple(row)for row in it.matrix_world)[:3])
 assert collections.Counter({j:len(z)for j,z in sets.items()})==count,{k:len(v)for k,v in sets.items()}
 for j,rows in sets.items():
  outmat[f,per[j]]=np.asarray(rows,dtype='f')
 if not f%96:print('frame',f+1,round(time.time()-start,2),outmat[f,0,:,3],flush=True)
outmat.flush()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
info=dict(source=sha(src),version=bpy.app.version_string,nframes=length,fc=[1,length],cars=len(cars),rate=24,matrices=int(length*len(cars)),sha=sha(file),shape=list(outmat.shape),perModel=count,elapsed=round(time.time()-start,2))
file.with_suffix('.json').write_text(json.dumps(info),encoding='utf8')
print(info,flush=True)

