// Offline numerical inspection of the actual imported rig; images are omitted
// only in this in-memory diagnostic copy. The shipped GLB remains untouched.
import {readFile,writeFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {AnimationMixer,Vector3} from 'three';
const bytes=await readFile('public/assets/models/adventurer.glb'),length=bytes.readUInt32LE(12),g=JSON.parse(bytes.subarray(20,20+length));
g.materials=[{pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:1}}];
for(const m of g.meshes)for(const p of m.primitives)p.material=0;
delete g.images;delete g.textures;delete g.samplers;delete g.extensionsRequired;delete g.extensionsUsed;
let json=Buffer.from(JSON.stringify(g));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
const bin=bytes.subarray(20+length),header=Buffer.alloc(20);header.writeUInt32LE(0x46546c67);header.writeUInt32LE(2,4);header.writeUInt32LE(20+json.length+bin.length,8);header.writeUInt32LE(json.length,12);header.writeUInt32LE(0x4e4f534a,16);
const raw=Buffer.concat([header,json,bin]),gltf=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
const mixer=new AnimationMixer(gltf.scene),footNames=['foot_l','foot_r'],v=new Vector3(),report=[];
for(const clip of gltf.animations){
  mixer.stopAllAction();const action=mixer.clipAction(clip);action.play();action.timeScale=0;
  const samples=[],frames=240;
  for(let i=0;i<=frames;i++){
    action.time=i/frames*clip.duration;mixer.update(0);gltf.scene.updateMatrixWorld(true);
    const feet=footNames.map(name=>{gltf.scene.getObjectByName(name).getWorldPosition(v);return {x:v.x,y:v.y,z:v.z};});gltf.scene.getObjectByName('pelvis').getWorldPosition(v);samples.push({feet,pelvisY:v.y});
  }
  const feet=footNames.map((name,side)=>{
    const p=samples.map(s=>s.feet[side]),minY=Math.min(...p.map(v=>v.y)),maxY=Math.max(...p.map(v=>v.y)),backward=[];
    for(let i=1;i<p.length;i++){const velocity=(p[i].z-p[i-1].z)/(clip.duration/frames);if(p[i].y<minY+.035&&velocity>0)backward.push(velocity);}
    backward.sort((a,b)=>a-b);
    return {name,minY,maxY,foreAftExcursion:Math.max(...p.map(v=>v.z))-Math.min(...p.map(v=>v.z)),stanceBackwardMedian:backward.length?backward[Math.floor(backward.length/2)]:null,lowBackwardFraction:backward.length/frames,loopSeamDistance:Math.hypot(p[0].x-p.at(-1).x,p[0].y-p.at(-1).y,p[0].z-p.at(-1).z)};
  });report.push({clip:clip.name,duration:clip.duration,pelvisY:{min:Math.min(...samples.map(s=>s.pelvisY)),max:Math.max(...samples.map(s=>s.pelvisY))},feet});
}
await writeFile('test-results/third-person/motion-audit.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
