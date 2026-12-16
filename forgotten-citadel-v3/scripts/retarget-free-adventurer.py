"""Retarget the actually acquired CC0 Quaternius Standard clips to MPFB.

No animation is synthesized. World-space rotations are calibrated against the
source T-pose and MPFB's supplied game_engine T-pose before baking at 30fps.
"""
from pathlib import Path
import bpy, json, math, sys, statistics, os
import bmesh
from mathutils import Vector, Quaternion, Euler, Matrix
ROOT = Path(__file__).resolve().parents[2]
TOOLS = ROOT / '.art-tools'
SOURCE = ROOT / 'forgotten-citadel-v3/design/character-source'
bpy.ops.wm.open_mainfile(filepath=str(SOURCE/'free-adventurer.blend'))
scene = bpy.context.scene
scene.render.fps = 30
target = bpy.data.objects['Adventurer']
# The selected CC0 footwear includes tall white socks that intersect the fitted
# trouser calf. Trim only their hidden upper shaft, retaining authored shoe shape,
# UVs and skin weights. The new open boundary lies beneath the trouser cuff.
shoes=bpy.data.objects['Adventurer.shoes04']
bm=bmesh.new()
bm.from_mesh(shoes.data)
hidden=[f for f in bm.faces if min((shoes.matrix_world@v.co).z for v in f.verts)>.095]
bmesh.ops.delete(bm,geom=hidden,context='FACES')
bm.to_mesh(shoes.data)
bm.free()
target.animation_data_clear()
bpy.ops.import_scene.gltf(filepath=str(TOOLS/'ual-recovered-AnimationLibrary_Godot_Standard.glb'))
source = bpy.data.objects['Rig']
source.rotation_mode = 'XYZ'
source.rotation_euler.z = math.pi
source.animation_data.action = None
for track in source.animation_data.nla_tracks: track.mute = True
mapping = {'Root':'root','pelvis':'DEF-hips','spine_01':'DEF-spine.001',
  'spine_02':'DEF-spine.002','spine_03':'DEF-spine.003','neck_01':'DEF-neck','head':'DEF-head'}
for side, suffix in [('l','L'),('r','R')]:
    for dst,src in [('clavicle','shoulder'),('upperarm','upper_arm'),('lowerarm','forearm'),
        ('hand','hand'),('thigh','thigh'),('calf','shin'),('foot','foot'),('ball','toe')]:
        mapping[f'{dst}_{side}'] = f'DEF-{src}.{suffix}'
    for dst,src in [('index','f_index'),('middle','f_middle'),('pinky','f_pinky'),('ring','f_ring'),('thumb','thumb')]:
        for i in range(1,4): mapping[f'{dst}_{i:02}_{side}'] = f'DEF-{src}.{i:02}.{suffix}'

source.animation_data.action = bpy.data.actions['A_TPose']
source.animation_data.action_slot = bpy.data.actions['A_TPose'].slots[0]
scene.frame_set(0)
tpose = json.loads((TOOLS/'mpfb2-master/src/mpfb/data/poses/game_engine_fk/t-pose.json').read_text())
for pb in target.pose.bones:
    pb.rotation_mode = 'QUATERNION'
    pb.location = (0,0,0)
    pb.rotation_quaternion = Euler(tpose['bone_rotations'].get(pb.name,(0,0,0)),'XYZ').to_quaternion()
bpy.context.view_layer.update()
print('RETARGET_TPOSE_DIRECTIONS',[(r.name,n,list((r.matrix_world.to_3x3()@(r.pose.bones[n].tail-r.pose.bones[n].head)))) for r,n in [(source,'DEF-upper_arm.L'),(source,'DEF-forearm.L'),(target,'upperarm_l'),(target,'lowerarm_l')]])
source_ref = {name:(source.matrix_world @ source.pose.bones[name].matrix).to_quaternion() for name in mapping.values()}
target_ref = {name:(target.matrix_world @ target.pose.bones[name].matrix).to_quaternion() for name in mapping}
correction = {dst:source_ref[src].inverted() @ target_ref[dst] for dst,src in mapping.items()}
target_world_q = target.matrix_world.to_quaternion()
target_scale = target.matrix_world.to_scale().x
source_hip_height = (source.matrix_world @ source.pose.bones['DEF-hips'].head).z
target_hip_height = (target.matrix_world @ target.pose.bones['pelvis'].head).z
ratio = target_hip_height/source_hip_height
rest = {b.name:b.matrix_local.to_quaternion() for b in target.data.bones}
for pb in target.pose.bones: pb.rotation_quaternion = (1,0,0,0)
target.animation_data_create()
clip_specs = [('Idle','Idle_Loop',True),('Walk','Walk_Loop',True),('Jog','Jog_Fwd_Loop',True),
    ('Sprint','Sprint_Loop',True),('Inspect','Interact',False),('PickUp','PickUp_Table',False),
    ('JumpStart','Jump_Start',False),('Jump','Jump_Loop',True),('Land','Jump_Land',False),
    ('Mechanical','Push_Loop',True)]
metadata = []
for output_name,source_name,loop in clip_specs:
    original = bpy.data.actions[source_name]
    source.animation_data.action = original
    source.animation_data.action_slot = original.slots[0]
    start,end = original.frame_range
    count = max(1,round(end-start))
    duration = (end-start)/30
    samples=[]
    for frame in range(count+1):
        scene.frame_set(round(start)+frame)
        bpy.context.view_layer.update()
        samples.append({
            'rotations':{dst:(source.matrix_world @ source.pose.bones[src].matrix).to_quaternion().copy() for dst,src in mapping.items()},
            'hip':(source.matrix_world @ source.pose.bones['DEF-hips'].head).copy(),
            'root':(source.matrix_world @ source.pose.bones['root'].head).copy(),
            'left':(source.matrix_world @ source.pose.bones['DEF-foot.L'].head).copy(),
            'right':(source.matrix_world @ source.pose.bones['DEF-foot.R'].head).copy()})
    delta=samples[-1]['root']-samples[0]['root']
    speed=Vector((delta.x,delta.y,0)).length/duration*ratio if duration else 0
    speed_method='measured source root distance / duration, scaled by target/source pelvis height'
    if output_name in ('Walk','Jog','Sprint') and speed<.05:
        # This actually supplied Standard edition has in-place locomotion.
        # Estimate the ground speed from backward travel during low-foot stance.
        velocities=[]
        for side in ('left','right'):
            floor=min(s[side].z for s in samples)
            for a,b in zip(samples,samples[1:]):
                backward=(a[side].y-b[side].y)*30
                if max(a[side].z,b[side].z)<floor+.055 and backward>.1:
                    velocities.append(backward*ratio)
        excursion=sum(max(s[side].y for s in samples)-min(s[side].y for s in samples) for side in ('left','right'))/2
        speed=2*excursion/duration*ratio
        speed_method='estimated from twice mean fore-aft ankle excursion / cycle duration (in-place source); target/source pelvis scale'
    phase=0
    if output_name in ('Walk','Jog','Sprint'):
        lowest=min(s['left'].z for s in samples[:-1])
        eligible=[i for i,s in enumerate(samples[:-1]) if s['left'].z<lowest+.06]
        phase=max(eligible,key=lambda i:samples[i]['left'].y-samples[i]['root'].y)
    action=bpy.data.actions.new(output_name)
    target.animation_data.action=action
    # keyframe_insert creates an action slot on the first insertion.
    for frame in range(count+1):
        sample=samples[(frame+phase)%count] if loop else samples[frame]
        armature_q={}
        for pb in target.pose.bones:
            desired=target_world_q.inverted() @ sample['rotations'][pb.name] @ correction[pb.name]
            expected=rest[pb.name]
            if pb.parent:
                expected=armature_q[pb.parent.name] @ rest[pb.parent.name].inverted() @ rest[pb.name]
            pb.rotation_quaternion=expected.inverted() @ desired
            if output_name=='Idle':
                # The supplied Idle is a broad heroic/combat stance. Keep its
                # shoulder drop and breathing, but soften only stance/spine/fists.
                damping=1.0
                if pb.name.startswith(('thigh_','calf_')):damping=.50
                elif pb.name.startswith(('spine_','neck_','head')):damping=.50
                elif pb.name.startswith(('index_','middle_','ring_','pinky_','thumb_')):damping=.25
                pb.rotation_quaternion=Quaternion().slerp(pb.rotation_quaternion,damping)
                # Later descendants must inherit the actual softened parent.
                desired=expected @ pb.rotation_quaternion
                if pb.name in ('thigh_l','thigh_r'):
                    world=target_world_q @ desired
                    world=Quaternion((0,1,0),-.10 if pb.name.endswith('_l') else .10) @ world
                    desired=target_world_q.inverted() @ world
                    pb.rotation_quaternion=expected.inverted() @ desired
            if frame and pb.rotation_quaternion.dot(previous[pb.name])<0: pb.rotation_quaternion.negate()
            armature_q[pb.name]=desired
            pb.location=(0,0,0)
            if pb.name=='pelvis':
                vertical=(sample['hip'].z-source_hip_height)*ratio/target_scale
                # pose-bone local coordinates are not Blender world coordinates.
                pb.location=rest[pb.name].inverted() @ Vector((0,0,vertical))
            pb.keyframe_insert(data_path='rotation_quaternion',frame=frame)
            if pb.name=='pelvis': pb.keyframe_insert(data_path='location',frame=frame)
        previous={pb.name:pb.rotation_quaternion.copy() for pb in target.pose.bones}
    # There is never horizontal root/pelvis translation in the runtime clips.
    action.use_fake_user=True
    track=target.animation_data.nla_tracks.new()
    track.name=output_name
    strip=track.strips.new(output_name,0,action)
    strip.action_slot=action.slots[0]
    strip.frame_end=count
    track.mute=True
    metadata.append({'name':output_name,'sourceClip':source_name,'duration':duration,
        'referenceSpeed':speed,'referenceSpeedMethod':speed_method,'strideLength':speed*duration,
        'sourceRootDistance':Vector((delta.x,delta.y,0)).length,'phaseOffsetFrames':phase,
        'loop':loop,'source':'Quaternius Universal Animation Library Standard CC0'})
    print('RETARGETED_FREE_CLIP',json.dumps(metadata[-1]))

# Keep the original source actions out of the final character scene/GLB.
target.animation_data.action=None
for obj in list(bpy.data.objects):
    if obj==source or obj.name=='Mannequin': bpy.data.objects.remove(obj,do_unlink=True)
for name in [a.name for a in bpy.data.actions if a.name not in [c[0] for c in clip_specs]]:
    bpy.data.actions.remove(bpy.data.actions[name])
for track in target.animation_data.nla_tracks: track.mute=False
target.animation_data.action=bpy.data.actions['Idle']
target.animation_data.action_slot=bpy.data.actions['Idle'].slots[0]
# NLA tracks are muted in authoring to preview only the selected action; exporter
# can still export all actions through ACTIONS mode.
for track in target.animation_data.nla_tracks: track.mute=True
scene.frame_start=0
scene.frame_end=round(bpy.data.actions['Idle'].frame_range[1])
scene.frame_set(0)
bpy.context.view_layer.update()
print('RETARGET_IDLE_DIRECTIONS',[(n,list(target.matrix_world.to_3x3()@(target.pose.bones[n].tail-target.pose.bones[n].head))) for n in ['upperarm_l','lowerarm_l','thigh_l','calf_l']])
bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE/'free-adventurer-animated.blend'))
(SOURCE/'free-animation-calibration.json').write_text(json.dumps(metadata,indent=2))
cam=bpy.data.objects.get('Camera')
if cam and '--no-render' not in sys.argv:
    cam.location=(3,5.4,2.1)
    cam.rotation_euler=(Vector((0,0,.95))-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=str(TOOLS/'free-adventurer-idle-preview.png')
    bpy.ops.render.render(write_still=True)

# Build and validate a complete temporary GLB before the atomic runtime swap.
sys.path.insert(0,str(Path(__file__).parent))
from free_character_glb import repack_character
bpy.ops.object.select_all(action='DESELECT')
target.select_set(True)
for obj in bpy.data.objects:
    if obj.type=='MESH':obj.select_set(True)
bpy.context.view_layer.objects.active=target
pending=TOOLS/'free-adventurer-animated-pending.glb'
bpy.ops.export_scene.gltf(filepath=str(pending),export_format='GLB',use_selection=True,
    export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=True,
    export_yup=True,export_skins=True,export_extras=True,
    export_image_add_compressed_images=True,export_compressed_images_fallback=False,
    export_compressed_images_type='WEBP',export_image_quality=86)
doc=repack_character(pending)
actual={a['name'] for a in doc.get('animations',[])}
assert {'Idle','Walk','Jog','Sprint'}.issubset(actual),actual
assert len(doc['skins'])==1
manifest=json.loads((SOURCE/'free-adventurer-manifest.json').read_text())
manifest['clips']=metadata
manifest['status']='Textured CC0 human with retargeted authored Quaternius Standard animations'
manifest['limitations']=[s for s in manifest['limitations'] if 'mocap' not in s]
manifest['limitations'].append('Supplied Standard locomotion is in-place: reference speeds are estimated from measured stance-foot travel, not claimed source root-motion speeds.')
manifest['limitations']=list(dict.fromkeys(manifest['limitations']))
(SOURCE/'free-adventurer-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
final=ROOT/'forgotten-citadel-v3/public/assets/models/adventurer.glb'
os.replace(pending,final)
print('FREE_ANIMATED_CHARACTER_READY',final,final.stat().st_size,sorted(actual))
