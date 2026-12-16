"""Build editable Blender sources and browser assets from the approved direction.

Run after `node scripts/prepare-blender-source.mjs`:
  blender --background --factory-startup --python-exit-code 1 --python scripts/build-blender-assets.py
All output is inside this project. No external assets or add-ons are required.
"""
import bpy
import math
import json
import os
from pathlib import Path
import numpy as np
from mathutils import Vector, Quaternion

ROOT = Path(__file__).resolve().parents[1]
AUTHOR = ROOT / 'design' / 'blender'
RUNTIME = ROOT / 'public' / 'assets' / 'models'
TEXTURES = AUTHOR / 'textures'
for folder in (AUTHOR, RUNTIME, TEXTURES):
    folder.mkdir(parents=True, exist_ok=True)

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(AUTHOR / 'citadel-source.glb'))
environment = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for obj in environment:
    obj.name = obj.name.replace('Citadel_', 'ENV_')

atlas = bpy.data.images.load(str(ROOT / 'public/assets/textures/coastal-material-atlas.png'))
w, h = atlas.size
pixels = np.array(atlas.pixels[:], dtype=np.float32).reshape(h, w, 4)
tiles = {}
for name, col, row in [('stone', 0, 0), ('roof', 1, 0), ('wood', 0, 1), ('paving', 1, 1)]:
    y = (1 - row) * (h // 2)
    patch = pixels[y:y + h // 2, col * (w // 2):(col + 1) * (w // 2), :].copy()
    th, tw = patch.shape[:2]
    color = bpy.data.images.new(f'{name}_basecolor', tw, th)
    color.pixels.foreach_set(patch.ravel())
    color.filepath_raw = str(TEXTURES / f'{name}-basecolor.jpg')
    color.file_format = 'JPEG'
    color.save()
    # Approximate surface normals from image luminance, not a measured scan.
    height = patch[:, :, 0] * .21 + patch[:, :, 1] * .72 + patch[:, :, 2] * .07
    dx = (np.roll(height, 1, axis=1) - np.roll(height, -1, axis=1)) * 2.5
    dy = (np.roll(height, 1, axis=0) - np.roll(height, -1, axis=0)) * 2.5
    normals = np.stack([dx, dy, np.ones_like(dx)], axis=2)
    normals /= np.linalg.norm(normals, axis=2, keepdims=True)
    rgba = np.ones_like(patch)
    rgba[:, :, :3] = normals * .5 + .5
    normal = bpy.data.images.new(f'{name}_normal', tw, th)
    normal.colorspace_settings.name = 'Non-Color'
    normal.pixels.foreach_set(rgba.ravel())
    normal.filepath_raw = str(TEXTURES / f'{name}-normal.png')
    normal.file_format = 'PNG'
    normal.save()
    tiles[name] = (color, normal)

colors = {
    'green': (.08, .13, .075, 1), 'iron': (.035, .045, .034, 1),
    'brass': (.41, .29, .12, 1), 'leaves': (.085, .14, .055, 1),
    'flowers': (.47, .10, .20, 1), 'paper': (.78, .67, .45, 1),
    'glow': (1, .65, .2, 1),
    'distant': (.10, .17, .19, 1),
}
for mat in list(bpy.data.materials):
    key = mat.name.split('.')[0]
    if key not in {'stone', 'plaster', 'roof', 'wood', 'paving', 'rock', *colors}:
        continue
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    nodes.clear()
    bsdf = nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Roughness'].default_value = .9
    output = nodes.new('ShaderNodeOutputMaterial')
    links.new(bsdf.outputs['BSDF'], output.inputs['Surface'])
    tile_name = 'stone' if key in ('stone', 'plaster', 'rock') else key
    if tile_name in tiles:
        tex = nodes.new('ShaderNodeTexImage'); tex.image = tiles[tile_name][0]
        links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
        ntex = nodes.new('ShaderNodeTexImage'); ntex.image = tiles[tile_name][1]
        normal = nodes.new('ShaderNodeNormalMap'); normal.inputs['Strength'].default_value = .45
        links.new(ntex.outputs['Color'], normal.inputs['Color'])
        links.new(normal.outputs['Normal'], bsdf.inputs['Normal'])
    else:
        bsdf.inputs['Base Color'].default_value = colors.get(key, (.5, .5, .5, 1))
    if key == 'rock':
        multiply = nodes.new('ShaderNodeMixRGB'); multiply.blend_type = 'MULTIPLY'; multiply.inputs[0].default_value = 1
        multiply.inputs[2].default_value = (.48, .55, .53, 1)
        links.new(tex.outputs['Color'], multiply.inputs[1]); links.new(multiply.outputs[0], bsdf.inputs['Base Color'])
    if key in ('iron', 'brass'):
        bsdf.inputs['Metallic'].default_value = .65
        bsdf.inputs['Roughness'].default_value = .5
    if key == 'glow':
        bsdf.inputs['Emission Color'].default_value = (1, .5, .1, 1)
        bsdf.inputs['Emission Strength'].default_value = 1.2
    mat.diffuse_color = colors.get(key, (.55, .43, .28, 1))


def material(name, color, roughness=.8, metallic=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metallic
    return mat


def finish(obj, name, mat, bone=None):
    obj.name = name
    obj.data.materials.append(mat)
    if obj.type == 'MESH':
        for polygon in obj.data.polygons:
            polygon.use_smooth = True
    if bone:
        group = obj.vertex_groups.new(name=bone)
        group.add(list(range(len(obj.data.vertices))), 1, 'REPLACE')
        parts.append(obj)
    return obj


def ellipsoid(name, at, scale, mat, bone=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, location=at)
    obj = bpy.context.object; obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(obj, name, mat, bone)


def cube(name, at, size, mat, bone=None, bevel=.025):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at)
    obj = bpy.context.object; obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod = obj.modifiers.new('Soft manufactured edges', 'BEVEL'); mod.width = bevel; mod.segments = 3
        bpy.ops.object.modifier_apply(modifier=mod.name)
    return finish(obj, name, mat, bone)


def tube(name, start, end, radius, mat, bone=None):
    start, end = Vector(start), Vector(end)
    delta = end - start
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=radius, depth=delta.length, location=(start + end) / 2)
    obj = bpy.context.object; obj.rotation_mode = 'QUATERNION'
    obj.rotation_quaternion = delta.to_track_quat('Z', 'Y')
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return finish(obj, name, mat, bone)


def loft(name, levels, mat, bone):
    vertices, faces = [], []
    segments = 24
    for z, rx, ry, cy, cx in levels:
        for i in range(segments):
            angle = i * math.tau / segments
            vertices.append((cx + math.cos(angle) * rx, cy + math.sin(angle) * ry, z))
    for j in range(len(levels) - 1):
        for i in range(segments):
            a = j * segments + i; b = j * segments + (i + 1) % segments
            faces.append((a, b, b + segments, a + segments))
    faces.append(tuple(reversed(range(segments))))
    faces.append(tuple((len(levels) - 1) * segments + i for i in range(segments)))
    mesh = bpy.data.meshes.new(name); mesh.from_pydata(vertices, [], faces); mesh.update()
    obj = bpy.data.objects.new(name, mesh); bpy.context.collection.objects.link(obj)
    return finish(obj, name, mat, bone)


# A geometric Roman-numeral clock exports as ordinary meshes, not a font file.
clock_metal = material('clock_aged_bronze', (.24, .17, .08), .65, .45)
clock_face = material('clock_ivory', (.71, .62, .43), .9)
bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=1.84, depth=.06, location=(3, 55.88, 13.6), rotation=(math.pi / 2, 0, 0))
environment.append(finish(bpy.context.object, 'Clock_Face', clock_face))
for radius in (1.91, 1.8, 1.36):
    bpy.ops.mesh.primitive_torus_add(major_radius=radius, minor_radius=.045, major_segments=64, minor_segments=8, location=(3, 55.82, 13.6), rotation=(math.pi / 2, 0, 0))
    environment.append(finish(bpy.context.object, 'Clock_Trim', clock_metal))
numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
for i, numeral in enumerate(numerals):
    angle = i * math.tau / 12
    bpy.ops.object.text_add(location=(3 + math.sin(angle) * 1.58, 55.78, 13.6 + math.cos(angle) * 1.58), rotation=(math.pi / 2, 0, 0))
    text = bpy.context.object; text.data.body = numeral; text.data.align_x = 'CENTER'; text.data.align_y = 'CENTER'; text.data.size = .23; text.data.extrude = .008
    text.data.materials.append(clock_metal)
    bpy.ops.object.convert(target='MESH'); environment.append(bpy.context.object)
for end, width in [((2.4, 55.7, 14.15), .06), ((3.6, 55.7, 14.65), .045)]:
    environment.append(tube('Clock_Hand', (3, 55.7, 13.6), end, width, clock_metal))

export_props = bpy.ops.export_scene.gltf.get_rna_type().properties


def export_glb(filepath, objects, animations=False):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.hide_set(False); obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    options = dict(filepath=str(filepath), export_format='GLB', use_selection=True, export_animations=animations, export_yup=True)
    if 'export_image_format' in export_props:
        options['export_image_format'] = 'AUTO'
    if animations and 'export_animation_mode' in export_props:
        options['export_animation_mode'] = 'ACTIONS'
    if 'export_vertex_color' in export_props and 'ACTIVE' in {item.identifier for item in export_props['export_vertex_color'].enum_items}:
        options['export_vertex_color'] = 'ACTIVE'
    if 'export_meshopt_compression_enable' in export_props:
        options['export_meshopt_compression_enable'] = True
        options['export_meshopt_extension'] = 'EXT_meshopt_compression'
    if 'export_image_add_compressed_images' in export_props:
        options['export_image_add_compressed_images'] = True
        options['export_compressed_images_type'] = 'WEBP'
        options['export_compressed_images_fallback'] = False
    bpy.ops.export_scene.gltf(**options)


export_glb(RUNTIME / 'citadel-environment.glb', environment)

# Original explorer, meter scale, Blender +Y forward -> glTF -Z forward.
# Rigidly weighted clothes/body pieces form one skinned mesh with a real rig.
parts = []
skin = material('Explorer_Skin', (.46, .27, .16), .86)
jacket = material('Explorer_OliveCanvas', (.16, .19, .10), .95)
pants = material('Explorer_CharcoalTwill', (.075, .085, .07), .95)
leather = material('Explorer_WornLeather', (.065, .045, .027), .8)
canvas = material('Explorer_BackpackCanvas', (.19, .17, .09), .97)
hair = material('Explorer_Hair', (.035, .023, .015), .9)
buckle = material('Explorer_Brass', (.35, .25, .11), .5, .65)
eye_white = material('Explorer_Eyes', (.65, .61, .51), .6)

loft('Explorer_Torso', [(.86,.145,.092,0,0), (.96,.155,.098,0,0), (1.08,.165,.102,0,0), (1.25,.205,.115,0,0), (1.35,.214,.104,0,0), (1.40,.16,.085,0,0), (1.44,.075,.06,0,0)], jacket, 'chest')
loft('Explorer_Hips', [(.76,.14,.09,0,0), (.88,.16,.1,0,0), (.98,.15,.09,0,0)], pants, 'root')
ellipsoid('Explorer_Neck', (0,0,1.46), (.065,.063,.11), skin, 'neck')
loft('Explorer_Face', [(1.46,.055,.07,.01,0), (1.5,.10,.085,.01,0), (1.61,.125,.108,0,0), (1.7,.113,.1,-.006,0), (1.755,.055,.06,-.01,0)], skin, 'head')
# A close nape and overlapping locks give a broken, swept silhouette from the
# follow camera. All locks belong to the head bone and share one material.
loft('Explorer_HairBase', [(1.59,.10,.06,-.07,0), (1.64,.124,.107,-.018,0), (1.70,.125,.108,-.014,0), (1.74,.11,.10,-.012,0), (1.775,.06,.05,-.01,0)], hair, 'head')
for row in range(4):
    for column in range(6):
        x = (column - 2.5) * .038
        y = -.085 + row * .047
        crown = max(0, 1 - (x/.14)**2 - ((y+.005)/.15)**2)
        z = 1.711 + .054 * math.sqrt(crown)
        lock = ellipsoid('Explorer_HairLock', (x,y,z), (.033,.039,.024 + .007*math.sin(column+row)), hair, 'head')
        lock.rotation_euler.y = -.3
        lock.rotation_euler.z = -.25 + column * .06
ellipsoid('Explorer_Nose', (0,.114,1.599), (.027,.04,.046), skin, 'head')
ellipsoid('Explorer_Chin', (0,.065,1.49), (.066,.04,.025), skin, 'head')
for side in [-1, 1]:
    ellipsoid('Explorer_Ear', (side*.122,-.005,1.598), (.024,.033,.05), skin, 'head')
    ellipsoid('Explorer_Eye', (side*.05,.1,1.632), (.024,.012,.012), eye_white, 'head')
    ellipsoid('Explorer_Iris', (side*.05,.111,1.632), (.009,.005,.009), hair, 'head')
    tube('Explorer_Eyebrow', (side*.028,.106,1.658), (side*.077,.101,1.661), .008, hair, 'head')
    suffix = 'L' if side < 0 else 'R'
    arm, forearm, hand = f'upper_arm.{suffix}', f'forearm.{suffix}', f'hand.{suffix}'
    thigh, shin, foot = f'thigh.{suffix}', f'shin.{suffix}', f'foot.{suffix}'
    ellipsoid('Explorer_Shoulder', (side*.223,0,1.345), (.095,.106,.11), jacket, arm)
    tube('Explorer_Sleeve', (side*.25,0,1.34), (side*.31,0,1.12), .076, jacket, arm)
    ellipsoid('Explorer_Elbow', (side*.315,0,1.1), (.064,.064,.065), jacket, forearm)
    loft('Explorer_Forearm', [(.87,.037,.034,.006,side*.337), (.97,.047,.042,.003,side*.33), (1.08,.055,.048,0,side*.32)], skin, forearm)
    tube('Explorer_RolledSleeve', (side*.317,0,1.11), (side*.323,.002,1.055), .068, canvas, forearm)
    tube('Explorer_CuffSeam', (side*.323,.002,1.061), (side*.324,.002,1.052), .069, jacket, forearm)
    ellipsoid('Explorer_Hand', (side*.34,.004,.825), (.038,.027,.061), skin, hand)
    for i in range(4):
        x = side*.34 + (i - 1.5)*.018
        tube('Explorer_Finger', (x,.009,.8), (x,.023,.756 + abs(i - 1.5)*.007), .009, skin, hand)
    tube('Explorer_Thumb', (side*.315,.015,.84), (side*.3,.052,.801), .013, skin, hand)
    loft('Explorer_TrouserLeg', [(.45,.075,.072,0,side*.12), (.59,.082,.08,0,side*.12), (.81,.092,.09,0,side*.12)], pants, thigh)
    ellipsoid('Explorer_Knee', (side*.12,0,.465), (.073,.073,.075), pants, shin)
    loft('Explorer_LowerLeg', [(.13,.05,.052,0,side*.12), (.29,.065,.065,0,side*.12), (.46,.07,.068,0,side*.12)], pants, shin)
    ellipsoid('Explorer_Boot', (side*.12,.06,.09), (.069,.14,.078), leather, foot)
    cube('Explorer_BootSole', (side*.12,.06,.035), (.14,.27,.045), leather, foot, .025)
    for j in range(4):
        tube('Explorer_BootLace', (side*.12-.035,.06+j*.018,.15-j*.008), (side*.12+.035,.074+j*.018,.145-j*.008), .003, canvas, foot)
    cube('Explorer_ShirtPocket', (side*.105,.113,1.245), (.13,.028,.13), canvas, 'chest', .014)
    cube('Explorer_PocketFlap', (side*.105,.135,1.285), (.14,.012,.038), jacket, 'chest', .01)
    tube('Explorer_BackpackStrap', (side*.145,.105,1.39), (side*.12,.1,1.02), .026, leather, 'chest')
    tube('Explorer_BackpackStrapBack', (side*.145,-.12,1.4), (side*.12,-.16,1.03), .024, leather, 'chest')
    tube('Explorer_Collar', (side*.065,.055,1.435), (side*.13,.108,1.365), .025, canvas, 'chest')

cube('Explorer_Belt', (0,.004,.919), (.33,.215,.04), leather, 'root', .018)
cube('Explorer_BeltBuckle', (0,.117,.92), (.065,.018,.05), buckle, 'root', .006)
loft('Explorer_Backpack', [(1.035,.12,.065,-.18,0), (1.08,.157,.082,-.18,0), (1.3,.166,.09,-.18,0), (1.385,.14,.075,-.17,0)], canvas, 'chest')
cube('Explorer_BackpackFlap', (0,-.215,1.34), (.3,.12,.11), leather, 'chest', .035)
cube('Explorer_BackpackPocket', (0,-.274,1.17), (.24,.07,.19), jacket, 'chest', .025)
for side in [-1,1]:
    tube('Explorer_PackSeam', (side*.125,-.302,1.09), (side*.125,-.302,1.25), .004, canvas, 'chest')
    tube('Explorer_BedrollTie', (side*.12,-.245,1.45), (side*.12,-.245,1.49), .012, leather, 'chest')
for z in [1.05,1.13,1.21,1.34]:
    ellipsoid('Explorer_ShirtButton', (0,.118,z), (.007,.005,.007), buckle, 'chest')
tube('Explorer_Bedroll', (-.18,-.18,1.45), (.18,-.18,1.45), .065, canvas, 'chest')
for x in [-.12,.12]:
    cube('Explorer_BackpackWebbing', (x,-.268,1.27), (.025,.025,.34), leather, 'chest', .005)
    cube('Explorer_BackpackClasp', (x,-.29,1.21), (.045,.02,.04), buckle, 'chest', .005)

# Continuous jacket/trouser surfaces avoid visible primitive seams at joints.
# Preserve small accessories, and recompute skin weights only for remeshed cloth.
for cloth_material, label in [(jacket, 'Jacket'), (pants, 'Trousers')]:
    selected_parts = [obj for obj in parts if obj.data.materials[0] == cloth_material]
    bpy.ops.object.select_all(action='DESELECT')
    for obj in selected_parts:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = selected_parts[0]
    bpy.ops.object.join()
    cloth = bpy.context.object
    parts = [obj for obj in parts if obj not in selected_parts] + [cloth]
    cloth.name = 'Explorer_Continuous' + label
    cloth.data.remesh_voxel_size = .012
    bpy.ops.object.voxel_remesh()
    smooth = cloth.modifiers.new('Soft cloth transitions', 'SMOOTH'); smooth.factor = 1; smooth.iterations = 5
    bpy.ops.object.modifier_apply(modifier=smooth.name)
    decimate = cloth.modifiers.new('Web mesh reduction', 'DECIMATE'); decimate.ratio = .35
    bpy.ops.object.modifier_apply(modifier=decimate.name)
    cloth.vertex_groups.clear()
    marker = cloth.vertex_groups.new(name='REWEIGHT')
    marker.add(list(range(len(cloth.data.vertices))), 1, 'REPLACE')
    for polygon in cloth.data.polygons:
        polygon.use_smooth = True

bpy.ops.object.select_all(action='DESELECT')
for obj in parts:
    obj.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
explorer = bpy.context.object; explorer.name = 'Explorer_SkinnedMesh'
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

bpy.ops.object.armature_add(enter_editmode=True, location=(0,0,0))
rig = bpy.context.object; rig.name = 'Explorer_Rig'
rig.data.edit_bones.remove(rig.data.edit_bones[0])
bones = {}


def bone(name, head, tail, parent=None):
    b = rig.data.edit_bones.new(name); b.head=head; b.tail=tail
    if parent:
        b.parent = bones[parent]
    bones[name]=b


bone('root',(0,0,.75),(0,0,.98))
bone('chest',(0,0,.98),(0,0,1.4),'root')
bone('neck',(0,0,1.4),(0,0,1.5),'chest')
bone('head',(0,0,1.5),(0,0,1.75),'neck')
for side in [-1,1]:
    suffix='L' if side < 0 else 'R'
    bone(f'upper_arm.{suffix}',(side*.23,0,1.37),(side*.315,0,1.1),'chest')
    bone(f'forearm.{suffix}',(side*.315,0,1.1),(side*.337,0,.87),f'upper_arm.{suffix}')
    bone(f'hand.{suffix}',(side*.337,0,.87),(side*.34,.02,.755),f'forearm.{suffix}')
    bone(f'thigh.{suffix}',(side*.12,0,.81),(side*.12,0,.465),'root')
    bone(f'shin.{suffix}',(side*.12,0,.465),(side*.12,0,.13),f'thigh.{suffix}')
    bone(f'foot.{suffix}',(side*.12,0,.13),(side*.12,.18,.06),f'shin.{suffix}')
bpy.ops.object.mode_set(mode='OBJECT')
marker_index = explorer.vertex_groups['REWEIGHT'].index
weight_groups = {b.name: explorer.vertex_groups.get(b.name) or explorer.vertex_groups.new(name=b.name) for b in rig.data.bones}
segments = [(b.name, Vector(b.head_local), Vector(b.tail_local)) for b in rig.data.bones]
for vertex in explorer.data.vertices:
    if not any(g.group == marker_index for g in vertex.groups):
        continue
    distances = []
    for name, head, tail in segments:
        delta = tail - head
        closest = head + delta * max(0, min(1, (vertex.co - head).dot(delta) / delta.length_squared))
        distances.append(((vertex.co - closest).length, name))
    nearest = sorted(distances)[:2]
    values = [1 / (distance + .02) ** 4 for distance, name in nearest]
    total = sum(values)
    for (_, name), value in zip(nearest, values):
        weight_groups[name].add([vertex.index], value / total, 'REPLACE')
explorer.vertex_groups.remove(explorer.vertex_groups['REWEIGHT'])
mod = explorer.modifiers.new('Explorer skin', 'ARMATURE'); mod.object=rig
explorer.parent=rig
rig.animation_data_create()
for b in rig.pose.bones:
    b.rotation_mode='XYZ'
for clip, duration, amplitude in [('Idle',48,.025),('Walk',28,.48),('Run',18,.8),('Jump',24,.35),('Fall',24,.2)]:
    action=bpy.data.actions.new(clip); rig.animation_data.action=action
    # Always sample the exact closing pose, including the 28-frame walk cycle.
    # Otherwise the exporter loops a partial stride and visibly snaps each lap.
    frames = sorted(set([*range(1,duration+2,3), duration+1]))
    for frame in frames:
        phase=(frame-1)/duration*math.tau
        for pb in rig.pose.bones:
            pb.rotation_euler=(0,0,0)
        if clip in ('Walk','Run'):
            for side, suffix in [(-1,'L'),(1,'R')]:
                stride=math.sin(phase)*side*amplitude
                rig.pose.bones[f'thigh.{suffix}'].rotation_euler.x=stride
                rig.pose.bones[f'shin.{suffix}'].rotation_euler.x=max(0,-math.sin(phase)*side)*amplitude*.7
                rig.pose.bones[f'upper_arm.{suffix}'].rotation_euler.x=-stride*.8
                rig.pose.bones[f'forearm.{suffix}'].rotation_euler.x=-.2 - max(0,-stride)*.2 if clip=='Walk' else -.65
                rig.pose.bones[f'foot.{suffix}'].rotation_euler.x=-stride*.22
            rig.pose.bones['root'].rotation_euler.y=math.sin(phase)*.025
            rig.pose.bones['chest'].rotation_euler.y=-math.sin(phase)*.045
            rig.pose.bones['chest'].rotation_euler.x=.025 if clip=='Walk' else .10
        elif clip in ('Jump','Fall'):
            for suffix in ('L','R'):
                rig.pose.bones[f'upper_arm.{suffix}'].rotation_euler.x=-.5 if clip=='Jump' else -.35
                rig.pose.bones[f'thigh.{suffix}'].rotation_euler.x=.2
                rig.pose.bones[f'shin.{suffix}'].rotation_euler.x=.25
        else:
            rig.pose.bones['chest'].rotation_euler.x=math.sin(phase)*.012
            for side,suffix in [(-1,'L'),(1,'R')]:
                rig.pose.bones[f'upper_arm.{suffix}'].rotation_euler.y=side*.035
                rig.pose.bones[f'forearm.{suffix}'].rotation_euler.x=-.09
        for pb in rig.pose.bones:
            pb.keyframe_insert(data_path='rotation_euler',frame=frame,group=pb.name)
    rig.animation_data.action=None
    track=rig.animation_data.nla_tracks.new(); track.name=clip
    strip=track.strips.new(clip,1,action); track.mute=True
for pb in rig.pose.bones:
    pb.rotation_euler=(0,0,0)
export_glb(RUNTIME / 'explorer.glb', [rig,explorer], animations=True)

# Collision references remain in the .blend, excluded from runtime render export.
collision_collection=bpy.data.collections.new('Collision reference — not render geometry')
bpy.context.scene.collection.children.link(collision_collection)
for item in json.loads((AUTHOR/'collision-course.json').read_text()):
    if item.get('collision') is False:
        continue
    x,y,z=item['position']; sx,sy,sz=item['size']
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-z,y))
    obj=bpy.context.object; obj.name='COL_'+item['id']; obj.scale=(sx,sz,sy)
    if item.get('rotation'):
        # Convert Three.js XYZ rotations into Blender's (x, -z, y) basis.
        rx,ry,rz = (value / 2 for value in item['rotation'])
        sx,cx,sy,cy,sz,cz = math.sin(rx),math.cos(rx),math.sin(ry),math.cos(ry),math.sin(rz),math.cos(rz)
        qx = sx*cy*cz + cx*sy*sz
        qy = cx*sy*cz - sx*cy*sz
        qz = cx*cy*sz + sx*sy*cz
        qw = cx*cy*cz - sx*sy*sz
        obj.rotation_mode='QUATERNION'
        obj.rotation_quaternion=Quaternion((qw,qx,-qz,qy))
    for collection in list(obj.users_collection):
        collection.objects.unlink(obj)
    collision_collection.objects.link(obj); obj.display_type='WIRE'; obj.hide_render=True; obj.hide_set(True)

# Native Blender preview camera/light rig. These are not exported into the game.
rig.location=(0,-8,0)
ocean_mat = material('Ocean_authoring_reference', (.045,.18,.19), .23, .15)
bpy.ops.mesh.primitive_plane_add(size=800, location=(0,35,-11.7))
finish(bpy.context.object, 'Ocean authoring reference (runtime shader replaces this)', ocean_mat)
scene=bpy.context.scene
world=scene.world or bpy.data.worlds.new('Coastal daylight'); scene.world=world
world.use_nodes=True; world.node_tree.nodes['Background'].inputs[0].default_value=(.48,.6,.66,1); world.node_tree.nodes['Background'].inputs[1].default_value=.55
bpy.ops.object.light_add(type='SUN',location=(15,-10,25))
sun=bpy.context.object; sun.name='Golden hour sun'; sun.data.energy=3; sun.data.angle=.12; sun.data.color=(1,.79,.52); sun.rotation_euler=(.55,-.35,-.7)
bpy.ops.object.camera_add(location=(3.2,-15,3))
camera=bpy.context.object; camera.name='Arrival preview'; camera.rotation_euler=(Vector((-2.4,-2,1.5))-camera.location).to_track_quat('-Z','Y').to_euler(); camera.data.lens=35; scene.camera=camera
scene.render.engine='CYCLES'; scene.cycles.samples=16; scene.cycles.use_denoising=True
scene.render.resolution_x=1280; scene.render.resolution_y=800; scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX'
scene.frame_set(1)
for mat in list(bpy.data.materials):
    if mat.users == 0:
        bpy.data.materials.remove(mat)
bpy.data.images.remove(atlas)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(AUTHOR/'forgotten-citadel.blend'))
if '--render-preview' in os.sys.argv:
    scene.render.filepath=str(AUTHOR/'arrival-preview.png'); bpy.ops.render.render(write_still=True)
print(json.dumps({'blend':str(AUTHOR/'forgotten-citadel.blend'),'environment':str(RUNTIME/'citadel-environment.glb'),'explorer':str(RUNTIME/'explorer.glb'),'original_character':True}))
