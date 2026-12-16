"""Build a licensed MakeHuman CC0 character. Run with Blender --background --python.

All downloaded authoring tools/configuration are isolated in workspace .art-tools.
This script does not modify the environment, gameplay, dependencies, or old explorer.
"""
from pathlib import Path
import sys, os, json, math
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
TOOLS = ROOT / '.art-tools'
ASSETS = TOOLS / 'makehuman-assets'
sys.path.insert(0, str(TOOLS / 'mpfb2-master/src'))
# MPFB is loaded from source without installing into a Blender user profile.
bpy.utils.extension_path_user = lambda *args, **kwargs: str(TOOLS / 'mpfb-state')
import mpfb
prefs = {'mpfb_user_data': str(TOOLS / 'mpfb-state'), 'mpfb_second_root': str(ASSETS),
         'mh_user_data': '', 'mh_auto_user_data': False}
mpfb.get_preference = lambda key: prefs.get(key)
mpfb.register()
from mpfb.services.humanservice import HumanService
from mpfb.services.targetservice import TargetService
from mpfb.services.exportservice import ExportService
from mpfb.services.objectservice import ObjectService

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
macros = TargetService.get_default_macro_info_dict()
macros.update(gender=1.0, age=.4, muscle=.57, weight=.48, proportions=.5, height=.5)
macros['race'] = {'caucasian': .65, 'asian': .2, 'african': .15}
body = HumanService.create_human(macro_detail_dict=macros)
body.name = 'Adventurer.Body'
HumanService.set_character_skin(str(ASSETS / 'skins/middleage_caucasian_male/middleage_caucasian_male.mhmat'), body, skin_type='GAMEENGINE')
rig = HumanService.add_builtin_rig(body, 'game_engine')
rig.name = 'Adventurer'
items = [('eyes/low-poly/low-poly.mhclo', 'Eyes'),
         ('eyebrows/eyebrow001/eyebrow001.mhclo', 'Eyebrows'),
         ('eyelashes/eyelashes01/eyelashes01.mhclo', 'Eyelashes'),
         ('teeth/teeth_base/teeth_base.mhclo', 'Teeth'),
         ('hair/short01/short01.mhclo', 'Hair'),
         ('clothes/male_casualsuit01/male_casualsuit01.mhclo', 'Clothes'),
         ('clothes/shoes04/shoes04.mhclo', 'Clothes')]
for relative, kind in items:
    path = ASSETS / relative
    if not path.exists():
        raise FileNotFoundError(path)
    HumanService.add_mhclo_asset(str(path), body, asset_type=kind, material_type='GAMEENGINE', subdiv_levels=0)

ExportService.bake_modifiers_remove_helpers(body, bake_masks=True, bake_subdiv=False, remove_helpers=True, also_proxy=True)
for obj in bpy.data.objects:
    if obj.type == 'MESH':
        for polygon in obj.data.polygons:
            polygon.use_smooth = True

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 24
scene.world.color = (.12, .12, .12)
def aim(obj, point):
    obj.rotation_euler = (Vector(point) - obj.location).to_track_quat('-Z', 'Y').to_euler()
bpy.ops.object.camera_add(location=(3.0, -5.4, 2.0))
cam = bpy.context.object
aim(cam, (0, 0, .9))
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 2.35
scene.camera = cam
for loc, power, size in [((3, -4, 4), 500, 4), ((-3, -1, 2), 180, 3), ((0, 3, 3), 350, 3)]:
    bpy.ops.object.light_add(type='AREA', location=loc)
    lamp = bpy.context.object
    lamp.data.energy, lamp.data.shape, lamp.data.size = power, 'DISK', size
    aim(lamp, (0, 0, 1))
scene.render.resolution_x, scene.render.resolution_y = 720, 900
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.filepath = str(TOOLS / 'free-adventurer-preview.png')
print('FREE_ADVENTURER_BONES', list(rig.data.bones.keys()))
print('FREE_ADVENTURER_OBJECTS', [(o.name, list(o.dimensions), len(o.data.vertices) if o.type=='MESH' else 0) for o in bpy.data.objects])
bpy.ops.wm.save_as_mainfile(filepath=str(TOOLS / 'free-adventurer-work.blend'))
bpy.ops.render.render(write_still=True)
