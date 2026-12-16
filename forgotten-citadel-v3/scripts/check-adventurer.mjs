// Validate the shipped replacement, rather than a source scene or a download URL.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const file='public/assets/models/adventurer.glb',bytes=await readFile(file);
assert.equal(bytes.readUInt32LE(0),0x46546c67);assert.equal(bytes.readUInt32LE(4),2);assert.equal(bytes.readUInt32LE(8),bytes.length);
const jsonLength=bytes.readUInt32LE(12),gltf=JSON.parse(bytes.subarray(20,20+jsonLength).toString());
const bin=bytes.subarray(28+jsonLength),nodes=gltf.nodes??[],names=new Set(nodes.map(n=>n.name));
for(const role of ['pelvis','spine_03','head','clavicle_l','clavicle_r','hand_l','hand_r','foot_l','foot_r','ball_l','ball_r'])assert(names.has(role),`Missing ${role}`);
assert(gltf.skins?.length>0,'Replacement must be skinned');assert(gltf.images?.length>0,'Replacement must have actual textures');
assert.equal(gltf.cameras?.length??0,0,'Authoring cameras must not ship');
const size={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4},components={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
function accessor(index){
  const a=gltf.accessors[index],v=gltf.bufferViews[a.bufferView],count=components[a.type],step=v.byteStride??size[a.componentType]*count,offset=(v.byteOffset??0)+(a.byteOffset??0),values=[];
  assert(!a.sparse,'Audit needs explicit non-sparse animation and weights');
  for(let i=0;i<a.count;i++)for(let j=0;j<count;j++){
    const p=offset+i*step+j*size[a.componentType];let value=a.componentType===5126?bin.readFloatLE(p):a.componentType===5125?bin.readUInt32LE(p):a.componentType===5123?bin.readUInt16LE(p):bin.readUInt8(p);
    if(a.normalized)value/=a.componentType===5123?65535:255;assert(Number.isFinite(value));values.push(value);
  }return values;
}
let triangles=0,vertices=0,primitives=0,skinnedVertices=0;
for(const mesh of gltf.meshes??[])for(const p of mesh.primitives){
  primitives++;const n=gltf.accessors[p.attributes.POSITION].count;vertices+=n;triangles+=(p.indices===undefined?n:gltf.accessors[p.indices].count)/3;
  if(p.attributes.WEIGHTS_0!==undefined){skinnedVertices+=n;const weights=accessor(p.attributes.WEIGHTS_0);for(let i=0;i<weights.length;i+=4){const sum=weights.slice(i,i+4).reduce((a,b)=>a+b,0);assert(Math.abs(sum-1)<.015,`Unnormalized or unweighted vertex ${i/4}`);}}
}
assert(skinnedVertices>vertices*.85,'Most of the visible human should deform with its rig');
const animations=(gltf.animations??[]).map(a=>{
  let duration=0,moving=0;
  for(const c of a.channels){
    const s=a.samplers[c.sampler],times=accessor(s.input),values=accessor(s.output),n=components[gltf.accessors[s.output].type];duration=Math.max(duration,...times);
    if(values.some((v,i)=>Math.abs(v-values[i%n])>1e-4))moving++;
    if(c.target.path==='translation'&&['Root','Adventurer'].includes(nodes[c.target.node]?.name))for(let k=0;k<values.length;k+=3)assert(Math.hypot(values[k]-values[0],values[k+2]-values[2])<.01,`Unstripped root motion in ${a.name}`);
  }
  assert(duration>.2&&duration<30,`Invalid clip duration ${a.name}`);assert(moving>=4,`Static or skeletal-only placeholder clip ${a.name}`);
  return {name:a.name,duration,channels:a.channels.length,movingChannels:moving};
});
for(const required of [/^idle/i,/^walk/i,/^(jog|run)/i,/^(sprint|run)/i])assert(animations.some(a=>required.test(a.name)),`Missing locomotion clip ${required}`);
const imageSizes=gltf.images.map(image=>{
  const v=gltf.bufferViews[image.bufferView],data=bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);
  assert.equal(data.toString('ascii',0,4),'RIFF','Shipped textures should match the declared WebP export');
  let width=0,height=0;
  for(let p=12;p+8<data.length;){
    const type=data.toString('ascii',p,p+4),size=data.readUInt32LE(p+4),o=p+8;
    if(type==='VP8X'){width=1+data.readUIntLE(o+4,3);height=1+data.readUIntLE(o+7,3);break;}
    if(type==='VP8 '){width=data.readUInt16LE(o+6)&0x3fff;height=data.readUInt16LE(o+8)&0x3fff;break;}
    if(type==='VP8L'){const packed=data.readUInt32LE(o+1);width=(packed&0x3fff)+1;height=((packed>>>14)&0x3fff)+1;break;}
    p=o+size+(size%2);
  }assert(width>0&&height>0,'Texture dimensions must be readable');return {name:image.name,width,height,encodedBytes:v.byteLength};
});
const report={file,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),meshes:gltf.meshes.length,primitives,vertices,skinnedVertices,triangles,bones:Math.max(...gltf.skins.map(s=>s.joints.length)),materials:gltf.materials.length,images:gltf.images.length,animations,imageSizes,textureRgbaBytes:imageSizes.reduce((n,i)=>n+i.width*i.height*4,0),textureMipmapEstimateBytes:Math.ceil(imageSizes.reduce((n,i)=>n+i.width*i.height*4,0)*4/3)};
await mkdir('test-results/third-person',{recursive:true});await writeFile('test-results/third-person/asset-audit.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
