import bpy
for prop in bpy.ops.export_scene.gltf.get_rna_type().properties:
    if any(word in prop.identifier for word in ('meshopt', 'compress', 'gltfpack', 'draco')):
        print(prop.identifier, prop.type, [(item.identifier, item.name) for item in prop.enum_items] if prop.type == 'ENUM' else '')
