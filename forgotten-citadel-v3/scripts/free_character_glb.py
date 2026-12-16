"""Repack only the free character GLB and enforce solid/card material policy."""
import json, struct

def repack_character(path):
    raw=path.read_bytes()
    length=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+length])
    binary=raw[28+length:]
    keep_images=set()
    for tex in doc['textures']:
        ext=tex.get('extensions',{}).get('EXT_texture_webp')
        if ext:
            tex.pop('source',None)
            keep_images.add(ext['source'])
        else: keep_images.add(tex['source'])
    image_map={old:new for new,old in enumerate(sorted(keep_images))}
    doc['images']=[doc['images'][i] for i in sorted(keep_images)]
    for tex in doc['textures']:
        if 'source' in tex:tex['source']=image_map[tex['source']]
        ext=tex.get('extensions',{}).get('EXT_texture_webp')
        if ext:ext['source']=image_map[ext['source']]
    doc['extensionsRequired']=sorted(set(doc.get('extensionsRequired',[])+['EXT_texture_webp']))
    views=set(img['bufferView'] for img in doc['images'])
    for acc in doc['accessors']:
        if 'bufferView' in acc:views.add(acc['bufferView'])
        for value in acc.get('sparse',{}).values():
            if isinstance(value,dict) and 'bufferView' in value:views.add(value['bufferView'])
    new_views,packed,view_map=[],bytearray(),{}
    for old in sorted(views):
        view=doc['bufferViews'][old].copy()
        view_map[old]=len(new_views)
        packed.extend(b'\0'*((-len(packed))%4))
        offset=view.get('byteOffset',0)
        start=len(packed)
        packed.extend(binary[offset:offset+view['byteLength']])
        view['byteOffset']=start
        new_views.append(view)
    doc['bufferViews']=new_views
    for acc in doc['accessors']:
        if 'bufferView' in acc:acc['bufferView']=view_map[acc['bufferView']]
        for value in acc.get('sparse',{}).values():
            if isinstance(value,dict) and 'bufferView' in value:value['bufferView']=view_map[value['bufferView']]
    for img in doc['images']:img['bufferView']=view_map[img['bufferView']]
    for mat in doc['materials']:
        masked=any(s in mat['name'].lower() for s in ('short01','eyebrow','eyelash'))
        mat['alphaMode']='MASK' if masked else 'OPAQUE'
        if masked:mat['alphaCutoff']=.4
    packed.extend(b'\0'*((-len(packed))%4))
    doc['buffers'][0]['byteLength']=len(packed)
    encoded=json.dumps(doc,separators=(',',':')).encode()
    encoded+=b' '*((-len(encoded))%4)
    path.write_bytes(struct.pack('<III',0x46546C67,2,28+len(encoded)+len(packed))+
        struct.pack('<II',len(encoded),0x4E4F534A)+encoded+
        struct.pack('<II',len(packed),0x004E4942)+packed)
    return doc
