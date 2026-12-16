"""Normalize and export the CC0 MakeHuman adventurer without changing runtime code."""
from pathlib import Path
import bpy, json, math, sys, struct, os
import numpy as np
from mathutils import Vector, Matrix
ROOT = Path(__file__).resolve().parents[2]
TOOLS = ROOT / '.art-tools'
bpy.ops.wm.open_mainfile(filepath=str(TOOLS / 'free-adventurer-work.blend'))
rig = bpy.data.objects['Adventurer']
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
# Derive muted outdoor fabric colors from the authored texture, retaining seams,
# pockets, wrinkles and weathering. Geometry is the licensed garment, not primitives.
garment = bpy.data.objects['Adventurer.male_casualsuit01']
original = garment.data.materials[0]
tex = next(n.image for n in original.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image and 'diffuse' in n.image.name)
pixels = np.empty(len(tex.pixels), dtype=np.float32)
tex.pixels.foreach_get(pixels)
pixels = pixels.reshape(-1, 4)
lum = pixels[:,:3] @ np.array([.2126,.7152,.0722])
for name, tint, roughness in [('Weathered stone shirt', (.48,.42,.32), .88), ('Dark olive trousers', (.16,.18,.105), .94)]:
    material = original.copy()
    material.name = name
    img = bpy.data.images.new(name, width=tex.size[0], height=tex.size[1], alpha=True)
    adjusted = pixels.copy()
    adjusted[:,:3] = np.clip((lum[:,None]/.38) * np.array(tint)[None,:],0,1)
    img.pixels.foreach_set(adjusted.reshape(-1))
    img.pack()
    for node in material.node_tree.nodes:
        if node.type == 'TEX_IMAGE' and node.image == tex:
            node.image = img
        if node.type == 'BSDF_PRINCIPLED':
            node.inputs['Roughness'].default_value = roughness
    garment.data.materials.append(material)
# Belt-height split only assigns the two copies of the original authored fabric.
for face in garment.data.polygons:
    z = sum(garment.data.vertices[i].co.z for i in face.vertices) / len(face.vertices)
    face.material_index = 1 if z > .85 else 2

# Third-person budget: one 2K skin, 1K garment/normal maps, 512px small details.
for img in list(bpy.data.images):
    if img.type != 'IMAGE' or not img.size[0]: continue
    limit = 2048 if 'male_diffuse' in img.name else 1024
    if any(s in img.name for s in ['eyebrow', 'eyelash', 'eye', 'teeth']): limit = 512
    if max(img.size) > limit:
        ratio = limit / max(img.size)
        img.scale(max(1,int(img.size[0]*ratio)),max(1,int(img.size[1]*ratio)))
    img.pack()

# MPFB's material builder connects alpha even for fully opaque surfaces. Avoid
# transparency sorting between face, teeth, eyes and the clothing/body layers.
for material in bpy.data.materials:
    if not material.use_nodes: continue
    masked = any(s in material.name.lower() for s in ('short01','eyebrow','eyelash'))
    for node in material.node_tree.nodes:
        if node.type == 'BSDF_PRINCIPLED' and not masked:
            for link in list(node.inputs['Alpha'].links): material.node_tree.links.remove(link)
            node.inputs['Alpha'].default_value = 1.0

# Uniformly transform complete hierarchy, retaining skin weights and rest matrices.
bpy.context.view_layer.update()
points = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
low, high = min(v.z for v in points), max(v.z for v in points)
factor = 1.80 / (high-low)
normalization = Matrix.Rotation(math.pi,4,'Z') @ Matrix.Scale(factor,4)
normalization.translation.z = -low*factor
# Apply to only hierarchy roots: child object transforms follow the armature.
for obj in [rig] + [m for m in meshes if m.parent is None]:
    obj.matrix_world = normalization @ obj.matrix_world
bpy.context.view_layer.update()
# Export the transformed rig hierarchy with its authored bind data intact.
bpy.ops.object.select_all(action='DESELECT')
rig.select_set(True)
for obj in meshes: obj.select_set(True)
bpy.context.view_layer.objects.active = rig
final_output = ROOT / 'forgotten-citadel-v3/public/assets/models/adventurer.glb'
final_output.parent.mkdir(parents=True,exist_ok=True)
output = TOOLS / 'free-adventurer-export-pending.glb'
bpy.ops.export_scene.gltf(filepath=str(output),export_format='GLB',use_selection=True,
    export_animations=True,export_yup=True,export_skins=True,export_extras=True,
    export_image_add_compressed_images=True,export_compressed_images_fallback=False,
    export_compressed_images_type='WEBP',export_image_quality=86)
# Blender retains unused PNG fallbacks even when the compressed fallback option
# is false. Repack this one character artifact, preserving all skin/animation
# accessors, while requiring WebP (already used by the existing application).
raw = output.read_bytes()
length = struct.unpack_from('<I',raw,12)[0]
doc = json.loads(raw[20:20+length])
binary = raw[28+length:]
keep_images = set()
for texture in doc['textures']:
    if 'EXT_texture_webp' in texture.get('extensions',{}):
        texture.pop('source',None)
        keep_images.add(texture['extensions']['EXT_texture_webp']['source'])
    else: keep_images.add(texture['source'])
image_map = {old:new for new,old in enumerate(sorted(keep_images))}
doc['images'] = [doc['images'][i] for i in sorted(keep_images)]
for texture in doc['textures']:
    if 'source' in texture: texture['source'] = image_map[texture['source']]
    if 'EXT_texture_webp' in texture.get('extensions',{}):
        ext = texture['extensions']['EXT_texture_webp']
        ext['source'] = image_map[ext['source']]
doc['extensionsRequired'] = sorted(set(doc.get('extensionsRequired',[]) + ['EXT_texture_webp']))
views = set(img['bufferView'] for img in doc['images'])
for accessor in doc['accessors']:
    if 'bufferView' in accessor: views.add(accessor['bufferView'])
    if 'sparse' in accessor:
        views.add(accessor['sparse']['indices']['bufferView'])
        views.add(accessor['sparse']['values']['bufferView'])
new_views, packed, view_map = [], bytearray(), {}
for old in sorted(views):
    view = doc['bufferViews'][old].copy()
    view_map[old] = len(new_views)
    packed.extend(b'\0'*((-len(packed))%4))
    offset = view.get('byteOffset',0)
    start = len(packed)
    packed.extend(binary[offset:offset+view['byteLength']])
    view['byteOffset'] = start
    new_views.append(view)
doc['bufferViews'] = new_views
for accessor in doc['accessors']:
    if 'bufferView' in accessor: accessor['bufferView'] = view_map[accessor['bufferView']]
    if 'sparse' in accessor:
        for key in ('indices','values'):
            sparse = accessor['sparse'][key]
            sparse['bufferView'] = view_map[sparse['bufferView']]
for img in doc['images']: img['bufferView'] = view_map[img['bufferView']]
for material in doc['materials']:
    masked = any(s in material['name'].lower() for s in ('short01','eyebrow','eyelash'))
    material['alphaMode'] = 'MASK' if masked else 'OPAQUE'
    if masked: material['alphaCutoff'] = .4
packed.extend(b'\0'*((-len(packed))%4))
doc['buffers'][0]['byteLength'] = len(packed)
encoded = json.dumps(doc,separators=(',',':')).encode()
encoded += b' '*((-len(encoded))%4)
output.write_bytes(struct.pack('<III',0x46546C67,2,28+len(encoded)+len(packed))+
    struct.pack('<II',len(encoded),0x4E4F534A)+encoded+
    struct.pack('<II',len(packed),0x004E4942)+packed)
os.replace(output, final_output)
output = final_output
source = ROOT / 'forgotten-citadel-v3/design/character-source'
source.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(source/'free-adventurer.blend'))
cam = bpy.data.objects.get('Camera')
if cam and '--no-render' not in sys.argv:
    cam.location = (3,5.4,2.1)
    cam.rotation_euler = (Vector((0,0,.95))-cam.location).to_track_quat('-Z','Y').to_euler()
    bpy.context.scene.render.filepath = str(TOOLS/'free-adventurer-export-preview.png')
    bpy.ops.render.render(write_still=True)
points = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
manifest = {'model':'adventurer.glb','height':1.8,'units':'metres','up':'+Y','forward':'-Z',
  'license':'CC0-1.0','rig':'MPFB game_engine','bones':list(rig.data.bones.keys()),
  'clips':[], 'status':'Rigged textured model; animation acquisition in progress',
  'calibration':{'ankleSoleHeight':.0752125457,'toeSoleHeight':.0106563466,'pelvisBindHeight':.9449890852},
  'boundsBlender':{'min':[min(v[i] for v in points) for i in range(3)], 'max':[max(v[i] for v in points) for i in range(3)]},
  'source':'https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip',
  'limitations':['Collared long-sleeve shirt and regular trousers are the closest supplied licensed garment; no Henley, rolled sleeves or cargo pocket sculpt claimed.','No mocap animations yet.']}
(source/'free-adventurer-manifest.json').write_text(json.dumps(manifest,indent=2))
print('FREE_ADVENTURER_EXPORTED', output, output.stat().st_size, json.dumps(manifest))
