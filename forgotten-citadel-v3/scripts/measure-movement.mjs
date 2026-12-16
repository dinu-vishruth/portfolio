import {advanceMotion,freshMotion} from '../src/player/movement.ts';
import {writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
const dt=1/60;
function measure(loadMass){
  const m=freshMotion();m.grounded=true;
  const input={x:0,z:-1,sprint:false,jumpQueued:false,loadMass};
  for(let i=0;i<120;i++)advanceMotion(m,input,0,dt);
  const speed=-m.velocity.z;
  const start=freshMotion();start.grounded=true;let startFrames=0;
  while(-start.velocity.z<speed*.9&&startFrames++<120)advanceMotion(start,input,0,dt);
  const turn=freshMotion();turn.grounded=true;let turnFrames=0;
  while(Math.abs(turn.yaw-Math.PI/2)>Math.PI/20&&turnFrames++<120)advanceMotion(turn,input,Math.PI/2,dt);
  let stopFrames=0;while(Math.hypot(m.velocity.x,m.velocity.z)>.05&&stopFrames++<120)advanceMotion(m,{...input,z:0},0,dt);
  return {speedMps:speed,start90Ms:startFrames*dt*1000,turn90Ms:turnFrames*dt*1000,stopMs:stopFrames*dt*1000};
}
const result={normal:measure(0),carrying:measure(42),conditions:'Actual movement controller at fixed 60 Hz; 90-degree turn to within 9 degrees; no renderer or input automation overhead.'};
if(process.argv[2]){const path=resolve(process.argv[2]);await mkdir(dirname(path),{recursive:true});await writeFile(path,JSON.stringify(result,null,2));}
console.log(JSON.stringify(result,null,2));
