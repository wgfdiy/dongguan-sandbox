"""Blender 5.3.1 | Run on a working copy of the delivered .blend. See README.md.
Save edited landmark geometry as separate local GLBs. The input .blend and
the delivered GLB assets are never written. Use background mode only.
"""
import bpy
import sys
import json
import argparse
import struct
from pathlib import Path
from mathutils import Matrix, Vector

if not bpy.app.background:
    raise RuntimeError("请在 Blender 后台模式运行。请先保存工程修改。")

parser = argparse.ArgumentParser()
parser.add_argument("--manifest", default="build-manifest.json")
parser.add_argument("--ids", default="all", help="例如 2,6,11 或 all")
args = parser.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
source = Path(args.manifest).resolve()
base = source.parent
manifest = json.loads(source.read_text("utf8"))
assets = {s["id"]:s for s in manifest["assets"]}
cards = json.loads((base/"data/cards.json").read_bytes())
palette = json.loads((base/"data/pal.json").read_bytes())
ids = list(range(1,13)) if args.ids == "all" else sorted({int(i.strip().lstrip("dD")) for i in args.ids.split(",")})
if not ids or not set(ids).issubset(range(1,13)):
    raise RuntimeError("地标编号须为 1 到 12")
if not bpy.data.filepath or not next((c for c in bpy.data.collections if "ARCHITECTURE" in c.name), None):
    raise RuntimeError("请将本项目的 .blend 写在 -P 之前。")
archive = next(c for c in bpy.data.collections if "ARCHITECTURE" in c.name)
parts = {int(c.name[:2]):c for c in archive.children if c.name[:2].isdigit()}
for idx in ids:
    if idx not in parts:
        raise RuntimeError(f"缺少 {idx:02} 开头的地标集合")
folder = base/"edited"
folder.mkdir(exist_ok=True)
report = []
scene = bpy.context.scene
scene.frame_set(0)
graph = bpy.context.evaluated_depsgraph_get()
graph.update()
# Temporary palette names start with the runtime material ID. The browser
# reconstructs the full shader from the ID in pal.json and the swatch board.
basic = {}
for key, (name, color, metal, rough, *extra) in palette.items():
    m = bpy.data.materials.new(key+" · "+name+" · Web")
    def srgb(v):
        v = int(v,16)/255
        return v/12.92 if v<=0.04045 else ((v+0.055)/1.055)**2.4
    m.diffuse_color = (*[srgb(color[j:j+2]) for j in (0,2,4)], 1.0)
    m.metallic = metal
    m.roughness = rough
    m.use_backface_culling = True
    basic[key] = m

def write_json(file, obj):
    file.write_text(json.dumps(obj, ensure_ascii=False, indent=2), encoding="utf8")

def inspect_glb(path):
    buf = path.read_bytes()
    magic,ver,length,n,kind = struct.unpack_from("<4sIII4s",buf)
    if magic != b"glTF" or ver != 2 or length != len(buf) or kind != b"JSON":
        raise ValueError(path)
    g = json.loads(buf[20:20+n])
    if g.get("images") or any("uri" in b for b in g["buffers"]):
        raise ValueError("导出中出现不应有的外部资源或额外纹理")
    keys = {m["name"].split(" ")[0] for m in g["materials"]}
    if not keys.issubset(palette):
        raise ValueError(sorted(keys-set(palette)))
    mn = [1e20]*3
    mx = [-1e20]*3
    triangles = 0
    for mesh in g["meshes"]:
        for p in mesh["primitives"]:
            if set(p["attributes"])!={"POSITION","NORMAL"} or p.get("mode",4)!=4:
                raise ValueError("导出应只含带法线的三角网格")
            a = g["accessors"][p["attributes"]["POSITION"]]
            mn = list(map(min,mn,a["min"]))
            mx = list(map(max,mx,a["max"]))
            triangles += g["accessors"][p["indices"]]["count"]//3
    if not triangles:
        raise ValueError("导出空模型")
    return dict(objects=len(g["meshes"]), keys=sorted(keys), triangles=triangles,
                enu=[[mn[0],mx[0]],[-mx[2],-mn[2]],[mn[1],mx[1]]], bytes=len(buf))

for idx in ids:
    card = cards[idx-1]
    collection = parts[idx]
    pivot = Vector((*card["pos"],6))
    meshes = [o for o in collection.all_objects if o.type=="MESH" and not o.hide_render]
    if not meshes:
        raise ValueError("地标没有可导出的网格")
    current = []
    for original in meshes:
        obj = original.evaluated_get(graph)
        mesh = bpy.data.meshes.new_from_object(obj, preserve_all_data_layers=False, depsgraph=graph)
        world = Matrix.Translation(-pivot) @ obj.matrix_world
        mesh.transform(world)
        if world.to_3x3().determinant() < 0:
            mesh.flip_normals()
        if not mesh.materials:
            raise ValueError(f"{original.name} 缺少材质，请分配已有地标材质")
        for j in range(len(mesh.materials)):
            mat = obj.material_slots[j].material if j<len(obj.material_slots) else mesh.materials[j]
            key = mat.name.split(" ")[0] if mat else ""
            if key not in basic:
                raise ValueError(f"{original.name} 的材质 {key} 不能匹配 pal.json，请沿用原材质")
            mesh.materials[j] = basic[key]
        mesh.update()
        current.append(bpy.data.objects.new(original.name,mesh))
    for o in current:
        scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="DESELECT")
    for o in current:
        o.select_set(True)
    bpy.context.view_layer.objects.active = current[0]
    name = f"d{idx:02}.glb"
    dest = folder/name
    temp = folder/("temp-"+name)
    result = bpy.ops.export_scene.gltf(filepath=str(temp), export_format="GLB",
        use_selection=True, export_materials="EXPORT", export_yup=True,
        export_animations=False, export_texcoords=False, export_normals=True,
        export_cameras=False, export_lights=False, export_extras=False, export_vertex_color="NONE")
    if "FINISHED" not in result:
        raise RuntimeError(result)
    item = inspect_glb(temp)
    required = {s["key"] for s in card["swatches"]}
    if required - set(item["keys"]):
        raise RuntimeError(f"{card['name']} 缺少四区材质 {sorted(required-set(item['keys']))}")
    temp.replace(dest)
    report.append(dict(id=idx,landmark=card["name"],original=inspect_glb(base/"assets"/name),edited=item))
    assets["model-"+str(idx)]["file"] = "edited/"+name
    for o in current:
        m = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.meshes.remove(m)
    print("EXPORTED", idx, card["name"], item["triangles"], flush=True)
manifest["out"] = "dist/dongguan-edited.html"
write_json(folder/"report.json", report)
write_json(base/"edited-manifest.json", manifest)
print("OK", len(report), "edited-manifest.json → dist/dongguan-edited.html")
