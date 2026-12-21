"""Bake The SAZ Museum's ambient occlusion in Blender.

1. Open museum.html?bake in a browser (local server or the live site): it downloads museum-bake.glb.
2. In Blender: Scripting tab > open this file > set GLB below if it isn't in Downloads > Run Script.
3. It writes assets/img/museum/ao.jpg and ao.json into the site folder. Commit and push.
Run it again whenever rooms change size (new gallery photos, new releases); until then the museum just shows no
baked shadows rather than wrong ones. Your open Blender scene is left alone: the bake happens in its own scene.
"""
import bpy, json, os
import numpy as np

SITE = os.path.abspath(os.path.join(os.path.dirname(bpy.path.abspath(__file__)) if '__file__' in globals() else '', '..'))
SITE = globals().get('SAZ_SITE') or (SITE if os.path.exists(os.path.join(SITE, 'museum.html')) else os.path.expanduser('~/Desktop/2026/Software Development/saz v2'))
GLB = globals().get('SAZ_GLB') or os.path.expanduser('~/Downloads/museum-bake.glb')
SAMPLES = globals().get('SAZ_SAMPLES', 128)

home = bpy.context.window.scene
sc = bpy.data.scenes.new('SAZ museum bake')
bpy.context.window.scene = sc
before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=GLB)
objs = [o for o in bpy.data.objects if o not in before]
tag = next(o for o in objs if o.name.startswith('SAZ_BAKE'))
sig, A = tag.get('sig'), int(tag.get('atlas', 2048))
bakes = [o for o in objs if o.type == 'MESH' and o.name.startswith('B')]

# one material for everything being baked: an image texture read through the second UV map (the museum's layout)
img = bpy.data.images.new('saz_museum_ao', A, A, alpha=False)
img.generated_color = (1, 1, 1, 1)
img.colorspace_settings.name = 'Non-Color'            # store the occlusion as plain numbers
mat = bpy.data.materials.new('SAZ_AO'); mat.use_nodes = True
nt = mat.node_tree; tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = img
uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = bakes[0].data.uv_layers[1].name
nt.links.new(uvn.outputs['UV'], tex.inputs['Vector']); nt.nodes.active = tex
bpy.ops.object.select_all(action='DESELECT')
for o in bakes:
    o.data.materials.clear(); o.data.materials.append(mat); o.select_set(True)
bpy.context.view_layer.objects.active = bakes[0]
bpy.ops.object.join()                                   # one object bakes in a single pass (much faster than hundreds)
bakes = [bpy.context.view_layer.objects.active]
uvl = bakes[0].data.uv_layers; uvl.active = uvl[1]; uvl[1].active_render = True   # Blender writes the bake through the active UV map
objs = [o for o in bpy.data.objects if o not in before]

sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMPLES
try:
    if globals().get('SAZ_CPU'): raise RuntimeError('CPU only')
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for t in ('METAL', 'OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
        try:
            prefs.compute_device_type = t; prefs.get_devices()
            if any(d.type == t for d in prefs.devices):
                for d in prefs.devices: d.use = True
                sc.cycles.device = 'GPU'; break
        except Exception: pass
except Exception: pass
sc.world = bpy.data.worlds.new('SAZ bake world'); sc.world.light_settings.distance = 2.5
bpy.ops.object.bake(type='AO', margin=4, use_clear=True)

# the top strip stays white (faces nobody sees read from it), then a light blur hides the noise
px = np.empty(A * A * 4, dtype=np.float32); img.pixels.foreach_get(px); px = px.reshape(A, A, 4)
px[:8, :, :3] = 1.0
g = px[:, :, 0].copy()
blur = (g + np.roll(g, 1, 0) + np.roll(g, -1, 0) + np.roll(g, 1, 1) + np.roll(g, -1, 1)) / 5
g = np.clip(0.35 * g + 0.65 * blur, 0, 1)
px[:, :, 0] = px[:, :, 1] = px[:, :, 2] = g; px[:, :, 3] = 1
img.pixels.foreach_set(px.ravel())

out_dir = os.path.join(SITE, 'assets', 'img', 'museum'); os.makedirs(out_dir, exist_ok=True)
sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.color_mode = 'BW'; sc.render.image_settings.quality = 90
img.save_render(os.path.join(out_dir, 'ao.jpg'), scene=sc)
json.dump({'sig': sig, 'atlas': 'assets/img/museum/ao.jpg', 'size': A}, open(os.path.join(out_dir, 'ao.json'), 'w'))

# tidy up: the bake scene and its objects go, your own scene comes back
bpy.context.window.scene = home
for o in objs: bpy.data.objects.remove(o, do_unlink=True)
bpy.data.scenes.remove(sc)
print(f'SAZ museum: baked {len(bakes)} surfaces into {out_dir}/ao.jpg (layout {sig})')
