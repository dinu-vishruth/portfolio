import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import RAPIER from '@dimforge/rapier3d-compat';
import { Euler, Quaternion } from 'three';
import { createCharacterMotor, moveCharacter } from '../src/physics/characterMotor.ts';
import { advanceMotion, freshMotion, resolveMotion } from '../src/player/movement.ts';
import { FIXED_STEP, PLAYER, CAMERA, THIRD_PERSON, GROUNDED_CENTER_HEIGHT } from '../src/core/config.ts';
import { orbitPose } from '../src/camera/orbit.ts';
import { course } from '../src/world/course.ts';
import { cameraClearance } from '../src/camera/collision.ts';
import { missionCourse, missionCheckpoints, summitGate, placedPlank } from '../src/world/mission.ts';
import { reachedCheckpoint } from '../src/checkpoints/checkpoints.ts';
import { advanceTraversal, CLIMB, ROPE, BELAY } from '../src/player/traversal.ts';
import { advanceGate, gatePassable, GATE_OPEN_ANGLE } from '../src/mission/gate.ts';
import { unobstructed } from '../src/physics/visibility.ts';
import { interactionAim } from '../src/mission/interactions.ts';
import { freshMechanism, advanceMechanism } from '../src/mission/mechanism.ts';
import { ARTIFACTS } from '../src/world/workshopLayout.ts';
import { CarryCollision,carryCenter } from '../src/physics/carryCollision.ts';

test('new lifting passage retains its full blocker until the reveal completes',()=>{
  for(const elapsed of [0,2.4,5,7.9,8]){
    const m=advanceMechanism({...freshMechanism(),elapsed},true,true,false,0);
    const s=setup({x:3,y:4.905,z:-36},m.opened?missionCourse:[...missionCourse,summitGate]);
    try{
      for(let i=0;i<120;i++)s.step({z:-1});
      const z=s.body.translation().z;
      assert(m.opened?z<-40:z>-38,`Door clearance at ${elapsed}s: ${z}`);
    }finally{s.free();}
  }
});

test('all workshop artifacts and clock controls have unobstructed eye-level rays',()=>{
  const s=setup({x:2,y:4.905,z:-40},missionCourse);
  try{
    for(const a of ARTIFACTS)assert(unobstructed(s.world,{x:2,y:5.65,z:a.position.z},a.position),a.id);
    for(const target of ['clock-drum-0','clock-drum-1','clock-drum-2','clock-crank'])assert(unobstructed(s.world,{x:5.7,y:5.65,z:-33.35},interactionAim(target,{x:5.7})),target);
    assert.equal(unobstructed(s.world,{x:-3,y:5.65,z:-44},ARTIFACTS[1].position),false,'The exterior wall must block artifact interaction');
  }finally{s.free();}
});

test('workshop side stair has capsule headroom in both directions and a clear return to the clock',()=>{
  const s=setup({x:3,y:4.905,z:-39.2},missionCourse);
  try{
    for(let i=0;i<30;i++)s.step();
    for(const [x,z,y] of [[6,-39.2,4.905],[6,-53,8.905],[3,-53,8.905],[6,-53,8.905],[6,-39.2,4.905],[3,-39.2,4.905],[3,-35,4.905]]){
      let arrived=false;
      for(let i=0;i<700;i++){
        const p=s.body.translation(),dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
        if(d<.18){arrived=true;break;}s.step({x:dx/d,z:dz/d});
      }
      for(let i=0;i<30;i++)s.step();
      assert(arrived,`Blocked stair/return at ${JSON.stringify(s.body.translation())}`);
      assert(Math.abs(s.body.translation().y-y)<.08,`Wrong floor at ${x},${z}`);assert(s.motion.grounded);
    }
  }finally{s.free();}
});

before(async () => { await RAPIER.init(); });

test('interaction rays are clear above each notebook support and blocked by the actual wall and floor', () => {
  const s = setup({ x: -2, y: .905, z: 8 }, missionCourse);
  try {
    for (const [target, eye] of [
      ['about', { x: -2, y: 1.65, z: 8 }],
      ['skills', { x: -7, y: 5.65, z: -16 }],
      ['projects', { x: 3, y: 5.65, z: -35 }],
      ['climb', { x: CLIMB.x, y: 5.65, z: -22.5 }],
      ['rope', { x: -6.9, y: CLIMB.top+.745, z: -24.4 }],
    ]) assert.equal(unobstructed(s.world, eye, interactionAim(target, eye)), true, target);
    assert.equal(unobstructed(s.world, { x: -7, y: 2, z: -16 }, interactionAim('skills', { x: -7 })), false);
    assert.equal(unobstructed(s.world, { x: CLIMB.x, y: 5.65, z: -22 }, { x: CLIMB.x, y: 5.65, z: -25 }), false);
  } finally { s.free(); }
});

test('visibility queries exclude the player capsule but retain a closed gate', () => {
  const s = setup({ x: 3, y: 4.905, z: -36 }, [...missionCourse, summitGate]);
  try {
    assert.equal(unobstructed(s.world, { x: 3, y: 5.65, z: -36 }, interactionAim('projects', { x: 3 })), true);
    assert.equal(unobstructed(s.world, { x: 3, y: 5.65, z: -36 }, { x: 3, y: 5.65, z: -39 }), false);
  } finally { s.free(); }
});

test('new harbor props preserve notebook/timber sightlines and give the low wall real occlusion', () => {
  const s = setup({ x: -2, y: .905, z: 8 }, missionCourse);
  try {
    assert(unobstructed(s.world, { x: -2, y: 1.65, z: 8 }, interactionAim('about', { x: -2 })));
    assert(unobstructed(s.world, { x: -7, y: 3.05, z: -4.2 }, interactionAim('plank', { x: -7 })));
    assert.equal(unobstructed(s.world, { x: -4.2, y: 1.65, z: 6 }, interactionAim('about', { x: -4.2 })), false);
  } finally { s.free(); }
});

test('the detailed entrance pier is solid beside the clear stair corridor', () => {
  const s = setup({ x: -7, y: .905, z: .4 }, missionCourse);
  try {
    for (let i = 0; i < 30; i++) s.step();
    for (let i = 0; i < 100; i++) s.step({ x: -1, sprint: true });
    assert(s.body.translation().x > -8.5 && s.body.translation().x < -8, 'Pier must stop the capsule at its visible eastern face');
    assert(s.motion.grounded);
  } finally { s.free(); }
});

test('the notebook pocket has a clear route around the solid pots and bench toward the stair', () => {
  const s = setup({ x: -2.5, y: .905, z: 8.2 }, missionCourse);
  try {
    for (let i = 0; i < 30; i++) s.step();
    for(const [x,z] of [[-2.5,9.3],[-6.6,9.3],[-6.6,5]]){
      for(let i=0;i<300;i++){const p=s.body.translation(),dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<.15)break;s.step({x:dx/d,z:dz/d});}
      for(let i=0;i<20;i++)s.step();
    }
    const p = s.body.translation();
    assert(p.x < -4 && p.z < 6, `Bench/back-wall corner must not trap the capsule: ${JSON.stringify(p)}`);
  } finally { s.free(); }
});

function setup(spawn = { x: 0, y: 1, z: 8 }, geometry = course) {
  const world = new RAPIER.World({ x: 0, y: PLAYER.gravity, z: 0 });
  world.timestep = FIXED_STEP;
  for (const box of geometry) {
    if (box.collision === false) continue;
    const desc = RAPIER.RigidBodyDesc.fixed().setTranslation(...box.position);
    if (box.rotation) {
      // Match the runtime's XYZ Euler rotations, including the harbor canopy.
      desc.setRotation(new Quaternion().setFromEuler(new Euler(...box.rotation)));
    }
    const body = world.createRigidBody(desc);
    world.createCollider(RAPIER.ColliderDesc.cuboid(...box.size.map(n => n / 2)), body);
  }
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(spawn.x, spawn.y, spawn.z));
  const collider = world.createCollider(RAPIER.ColliderDesc.capsule(PLAYER.halfHeight, PLAYER.radius), body);
  const controller = createCharacterMotor(world);
  const motion = freshMotion();
  const carry=new CarryCollision(world);
  world.step();
  function step(overrides = {}, yaw = 0) {
    const fromYaw=motion.yaw,p=body.translation();
    const desired = advanceMotion(motion, { x: 0, z: 0, sprint: false, jumpQueued: false, ...overrides }, yaw, FIXED_STEP);
    let { movement, grounded } = moveCharacter(controller, collider, desired);
    if(overrides.loadMass>0){
      const limited=carry.move(p,fromYaw,motion.yaw,movement);motion.yaw=limited.yaw;
      ({movement,grounded}=moveCharacter(controller,collider,limited.movement));
      if(limited.translationBlocked){motion.velocity.x=movement.x/FIXED_STEP;motion.velocity.z=movement.z/FIXED_STEP;}
    }
    resolveMotion(motion, movement, desired, grounded, FIXED_STEP);
    body.setNextKinematicTranslation({ x: p.x + movement.x, y: p.y + movement.y, z: p.z + movement.z });
    world.step();
    return body.translation();
  }
  return { world, body, collider, controller, motion, carry, step, free: () => world.free() };
}

test('capsule settles on ground without sinking or jittering', () => {
  const s = setup();
  try {
    for (let i = 0; i < 180; i++) s.step();
    const y = s.body.translation().y;
    assert(s.motion.grounded);
    assert(y > 0.88 && y < 0.94);
    for (let i = 0; i < 180; i++) s.step();
    assert(Math.abs(s.body.translation().y - y) < 0.003);
  } finally { s.free(); }
});

test('loaded timber can be carried from the supply corner to the stair placement point without jumping',()=>{
  const s=setup({x:-.18,y:.905,z:10.7},missionCourse);
  try{
    s.motion.yaw=-Math.PI/2-.12; // Approach the supplies slightly diagonally, as in normal play.
    for(let i=0;i<30;i++)s.step({loadMass:42});
    // The 2.74 m panel cannot pass broadside through the 2.6 m notebook pocket.
    // Keep it edge-on there, then turn in the clear space before the arch.
    for(const [x,z,walk] of [[-.18,12.3,true],[-6.6,12.3,false],[-6.3,10,true],['push',0,false],['turn',0,false],[-6.3,3,true],[-6.3,2.5,true],[-6.3,1.8,false],[-7,1.8,true],[-7,.8,false],[-7,-4.2,false]]){
      if(x==='push'){for(let i=0;i<150;i++)s.step({z:-1,loadMass:42});assert(Math.hypot(s.motion.velocity.x,s.motion.velocity.z)<.02,'The panel must stop at the pottery pinch');continue;}
      if(x==='turn'){
        const start=s.body.translation().x;
        for(let i=0;i<120;i++){s.step({x:-1,loadMass:42});if(s.body.translation().x<start-.35&&Math.abs(Math.atan2(Math.sin(s.motion.yaw-Math.PI/2),Math.cos(s.motion.yaw-Math.PI/2)))<.03)break;}
        for(let i=0;i<30;i++)s.step({loadMass:42});continue;
      }
      let arrived=false;
      for(let i=0;i<1200;i++){
        const p=s.body.translation(),dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
        if(d<.15){arrived=true;break;}
        s.step({x:dx/d,z:dz/d,sprint:true,loadMass:42,walk});
      }
      for(let i=0;i<30;i++)s.step({loadMass:42});
      assert(arrived,`Loaded route to ${x},${z} blocked at ${JSON.stringify(s.body.translation())}, yaw=${s.motion.yaw}`);assert(s.motion.grounded);
    }
    const p=s.body.translation();assert(Math.abs(p.x+7)<.3&&Math.abs(p.y-2.305)<.15);
  }finally{s.free();}
});

const narrowDoor=[
  {id:'floor',position:[0,-.5,0],size:[20,1,20]},
  {id:'left-jamb',position:[-1.75,1.5,0],size:[2,3,.2]},
  {id:'right-jamb',position:[1.75,1.5,0],size:[2,3,.2]},
];
test('pickup clearance rejects a panel already inside the rack and accepts stepping back',()=>{
  const s=setup({x:.12,y:.905,z:10.7},missionCourse);
  try{
    assert.equal(s.carry.canOccupy(s.body.translation(),-Math.PI/2),false);
    assert.equal(s.carry.canOccupy({x:.02,y:.905,z:10.7},-Math.PI/2),false,'Pickup must reserve the same clearance used by movement sweeps');
    assert.equal(s.carry.canOccupy({x:-.35,y:.905,z:10.7},-Math.PI/2),true);
  }finally{s.free();}
});
test('walking straight up to the rack gives a clear, short lift from each open side',()=>{
  for(const [x,z] of [[.255,10.7],[1.25,12.145],[1.25,9.255],[2.245,10.7],[-.2,10.7]]){
    const s=setup({x,y:.905,z},missionCourse);
    try{
      const from=s.body.translation();
      const plan=s.carry.pickup(from,delta=>{
        const {movement}=moveCharacter(s.controller,s.collider,delta);
        return Math.hypot(movement.x-delta.x,movement.y,movement.z-delta.z)<.005;
      });
      assert(plan,'No pickup at '+JSON.stringify(from));
      assert(Math.hypot(plan.to.x-x,plan.to.z-z)<(z<10?1.05:.65));
      assert(s.carry.canOccupy(plan.to,plan.yaw));
      assert.equal(s.carry.pickup(from,()=>false),null,'Cannot back through a solid obstruction');
    }finally{s.free();}
  }
});

test('wide timber stops at a doorway that admits the capsule, backs away, and passes edge-on with precision sidestepping',()=>{
  const s=setup({x:0,y:.905,z:3},narrowDoor);
  try{
    for(let i=0;i<180;i++)s.step({z:-1,loadMass:42});
    assert(s.body.translation().z>.6&&s.body.translation().z<.8,'The panel must stop before the body reaches the doorway');
    assert(Math.abs(s.motion.velocity.z)<.02,'Blocked walking must not build hidden momentum');
    for(let i=0;i<90;i++)s.step({z:1,loadMass:42,walk:true});
    assert(s.body.translation().z>2.5,'The player must be able to back away from contact');
    const turn=s.carry.move(s.body.translation(),s.motion.yaw,Math.PI/2,{x:0,y:0,z:0});assert(!turn.turnBlocked);s.motion.yaw=turn.yaw;
    for(let i=0;i<260;i++){
      s.step({z:-1,loadMass:42,walk:true});
      assert(Math.abs(s.motion.yaw-Math.PI/2)<1e-6,'Precision sidestep must retain the chosen orientation');
      assert.equal(s.world.intersectionWithShape(carryCenter(s.body.translation(),s.motion.yaw),{x:0,y:Math.SQRT1_2,z:0,w:Math.SQRT1_2},s.carry.shape,undefined,undefined,s.collider),null,'Panel penetrated solid doorway');
    }
    assert(s.body.translation().z<-2,'The edge-on panel must pass through the same doorway');
  }finally{s.free();}
});

test('turning checks the swept corners, even when the final panel angle would be clear',()=>{
  const s=setup({x:0,y:.905,z:0},[{id:'corner',position:[-1.1,1.5,.7],size:[.1,3,.1]}]);
  try{
    assert.equal(s.world.intersectionWithShape(carryCenter(s.body.translation(),Math.PI),{x:0,y:1,z:0,w:0},s.carry.shape,undefined,undefined,s.collider),null);
    const turn=s.carry.move(s.body.translation(),0,Math.PI,{x:0,y:0,z:0});
    assert(turn.turnBlocked&&turn.yaw>0&&turn.yaw<Math.PI-.1,'An intermediate corner hit must stop the turn');
    const back=s.carry.move(s.body.translation(),turn.yaw,turn.yaw,{x:0,y:0,z:-3});assert(!back.translationBlocked);
    assert(!s.carry.move({x:0,y:.905,z:-3},turn.yaw,Math.PI,{x:0,y:0,z:0}).turnBlocked,'Repositioning must allow the turn');
  }finally{s.free();}
});

test('a continuous carry sweep cannot tunnel through a thin wall on a large movement step',()=>{
  const s=setup({x:0,y:.905,z:3},[{id:'thin-wall',position:[0,1.5,0],size:[8,3,.04]}]);
  try{
    const r=s.carry.move(s.body.translation(),0,0,{x:0,y:0,z:-20});
    assert(r.translationBlocked&&r.movement.z>-2.4&&r.movement.z<0);
  }finally{s.free();}
});

function traversalStep(s, traversal, input = {}) {
  const step = advanceTraversal(traversal, { x: 0, z: 0, sprint: false, jumpQueued: false, ...input }, FIXED_STEP);
  const p = s.body.translation();
  const desired = { x: step.position.x - p.x, y: step.position.y - p.y, z: step.position.z - p.z };
  const actual = moveCharacter(s.controller, s.collider, desired).movement;
  assert(Math.hypot(actual.x - desired.x, actual.y - desired.y, actual.z - desired.z) < .12, 'Authored traversal must stay clear of real collision');
  s.body.setNextKinematicTranslation({ x: p.x + actual.x, y: p.y + actual.y, z: p.z + actual.z });
  s.world.step();
  if (!step.traversal) Object.assign(s.motion, freshMotion(), { velocity: step.velocity ?? { x: 0, y: 0, z: 0 } });
  return step.traversal;
}

test('real capsule climbs the ruin and mantles onto its solid roof without penetrating the wall', () => {
  const s = setup({ x: CLIMB.x, y: CLIMB.foot, z: CLIMB.z }, [...missionCourse, placedPlank]);
  try {
    let t = { kind: 'climb', position: { ...s.body.translation() } };
    for (let i = 0; i < 240 && t; i++) t = traversalStep(s, t, { z: -1 });
    assert.equal(t, null);
    for (let i = 0; i < 60; i++) s.step();
    assert(s.motion.grounded); assert(Math.abs(s.body.translation().y - CLIMB.top) < .06);
    assert(Math.abs(s.body.translation().z - CLIMB.landingZ) < .05);
  } finally { s.free(); }
});

for (const releaseMode of ['natural','pumped','turnaround']) test(`real capsule swings across and lands on the far building (${releaseMode})`, () => {
  const s = setup({ x: -6.95, y: CLIMB.top, z: ROPE.anchor.z }, [...missionCourse, placedPlank]);
  try {
    let t = { kind: 'untie', from: { ...s.body.translation() }, elapsed: 0 };
    for(let i=0;i<90;i++)t=traversalStep(s,t,{z:-1});
    assert.equal(t.kind,'ready');
    assert(Math.hypot(s.body.translation().x-BELAY.stance.x,s.body.translation().z-BELAY.stance.z)<.02);
    t={kind:'mount',from:{...s.body.translation()},elapsed:0};
    for (let i = 0; i < 360 && t; i++) {
      const release = t.kind === 'swing' && (releaseMode==='turnaround'?t.angle>.8&&t.omega<0:t.angle > .5 && t.omega > 0);
      t = traversalStep(s, t, { z: releaseMode!=='natural' ? -1 : 0, jumpQueued: release });
    }
    assert.equal(t, null, 'Must release over the far roof');
    for (let i = 0; i < 180; i++) s.step(s.motion.grounded?{}:{releaseGravity:-ROPE.gravity});
    const p = s.body.translation();
    assert(s.motion.grounded, JSON.stringify(p));
    assert(p.x > 1.4 && p.x < 7.6, JSON.stringify(p));
    assert(Math.abs(p.y - (4 + GROUNDED_CENTER_HEIGHT)) < .06);
  } finally { s.free(); }
});

test('harbor awning interrupts a jump and the explorer lands safely', () => {
  const spawn = { x: -7.7, y: GROUNDED_CENTER_HEIGHT, z: 7.7 };
  const jump = geometry => {
    const s = setup(spawn, geometry);
    try {
      for (let i = 0; i < 30; i++) s.step();
      let peak = s.body.translation().y;
      s.step({ jumpQueued: true });
      for (let i = 0; i < 120; i++) peak = Math.max(peak, s.step().y);
      assert(s.motion.grounded, 'Jump must return to solid harbor ground');
      assert(Math.abs(s.body.translation().y - GROUNDED_CENTER_HEIGHT) < .04);
      return peak;
    } finally { s.free(); }
  };
  const covered = jump(missionCourse);
  const uncovered = jump(missionCourse.filter(box => box.id !== 'arrival-awning'));
  assert(covered < uncovered - .03, `Awning did not interrupt ascent: ${covered} vs ${uncovered}`);
});

test('sprinting capsule cannot pass through the solid wall', () => {
  const s = setup();
  try {
    for (let i = 0; i < 30; i++) s.step();
    for (let i = 0; i < 240; i++) s.step({ z: -1, sprint: true });
    assert(s.body.translation().z > -0.4 && s.body.translation().z < 0);
    // Rapier can drift laterally along a coplanar face; verify the capsule still
    // contacts the wall footprint rather than requiring exact axial alignment.
    assert(Math.abs(s.body.translation().x) < 2 - PLAYER.radius, `Lost wall contact at x=${s.body.translation().x}`);
    assert(s.motion.grounded);
  } finally { s.free(); }
});

for (const sprint of [false, true]) {
  test(`entire summit route requires the climb/rope and uses the unchanged motor (${sprint ? 'sprint' : 'walk'})`, () => {
    const s = setup(missionCheckpoints[0].spawn, [...missionCourse, placedPlank]);
    let current = 'arrival';
    const visited = [current];
    let steps = 0;
    const tick = (input = {}) => {
      const position = s.step(input);
      steps++;
      assert(position.y > -1, `Fell off route at ${JSON.stringify(position)}`);
      const checkpoint = reachedCheckpoint(position, current, s.motion.grounded, 'MISSION');
      if (checkpoint) { current = checkpoint.id; visited.push(current); }
      return position;
    };
    try {
      for (let i = 0; i < 60; i++) tick();
      const route = [[-7, .8], [-7, -12.9], [-7, -16], [-7, -21], [CLIMB.x,-22.5], [3, -24], [3, -35], [3,-39.2], [6,-39.2], [6,-53], [3,-53]];
      for (const [x, z] of route) {
        if(x===3&&z===-24){
          let t={kind:'climb',position:{x:CLIMB.x,y:CLIMB.foot,z:CLIMB.z}};
          s.body.setTranslation(t.position,true);s.body.setNextKinematicTranslation(t.position);s.world.step();
          for(let i=0;i<220&&t;i++)t=traversalStep(s,t,{z:-1});
          assert.equal(t,null);
          for(let i=0;i<30;i++)s.step();
          for(let i=0;i<100&&s.body.translation().x< -7;i++)s.step({x:1});
          t={kind:'mount',from:{...s.body.translation()},elapsed:0};
          for(let i=0;i<360&&t;i++)t=traversalStep(s,t,{z:-1,jumpQueued:t.kind==='swing'&&t.angle>.5&&t.omega>0});
          assert.equal(t,null);
          for(let i=0;i<120;i++)tick();
          assert(s.motion.grounded&&s.body.translation().x>1);
        }
        let arrived = false;
        for (let i = 0; i < 1000; i++) {
          const p = s.body.translation();
          const dx = x - p.x, dz = z - p.z;
          const distance = Math.hypot(dx, dz);
          if (distance < 0.22) { arrived = true; break; }
          tick({ x: dx / distance, z: dz / distance, sprint });
        }
        assert(arrived, `Route blocked before (${x}, ${z}); actual=${JSON.stringify(s.body.translation())}`);
        for (let i = 0; i < 30; i++) tick();
      }
      assert.deepEqual(visited, missionCheckpoints.map(cp => cp.id));
      assert(s.motion.grounded);
      assert(Math.abs(s.body.translation().y - 8.905) < 0.05);
      assert(steps / 60 < 180, `Route took ${steps / 60} seconds`);
    } finally { s.free(); }
  });
}

test('damaged stair has no invisible elevated floor before placing the plank', () => {
  const s = setup({ x: -7, y: 3, z: -6.3 }, missionCourse);
  try {
    for (let i = 0; i < 90; i++) s.step();
    assert(s.body.translation().y < 1, 'Stair gap must fall to the visible harbor below');
  } finally { s.free(); }
});

test('sprint, walk and late coyote jumps all fall short of the missing treads',()=>{
  for(const sprint of [false,true])for(const x of [-8.25,-7,-5.75])for(const launch of [-3.8,-4.35,-4.7,-4.84,-5,-5.18]){
    const s=setup({x,y:1.25,z:-1},missionCourse);
    try{
      for(let i=0;i<25;i++)s.step();
      let jumped=false,queued=false;
      for(let i=0;i<190;i++){
        const jumpQueued=!queued&&s.body.translation().z<=launch;
        queued||=jumpQueued;
        const p=s.step({z:-1,sprint,jumpQueued});
        jumped||=s.motion.velocity.y>0;
        assert(!(s.motion.grounded&&p.y>3.7&&p.z<-9),'Stair bypass at '+JSON.stringify({launch,sprint,x,p}));
      }
      assert(queued);
      if(launch>=-4.7)assert(jumped,'Expected a real takeoff');
      assert(s.body.translation().y<1.1,'Miss must land in the street below');
    }finally{s.free();}
  }
});

test('the former rooftop walkway is void and sprint/coyote jumps cannot replace the rope',()=>{
  assert.equal(missionCourse.some(b=>b.id==='roof-walkway'),false);
  for(const [z,high] of [[-13,false],[-21,false],[-24.4,true]])for(const delay of [0,3,5]){
    const s=setup({x:high?-8.5:-9,y:high?CLIMB.top:4.905,z},missionCourse);
    try{
      for(let i=0;i<30;i++)s.step();
      const edge=high?-6.3:-6;
      for(let i=0;i<120&&s.motion.grounded;i++)s.step({x:1,sprint:true});
      for(let i=0;i<delay;i++)s.step({x:1,sprint:true});
      s.step({x:1,sprint:true,jumpQueued:true});
      let landed=false;
      for(let i=0;i<150;i++){const p=s.step({x:1,sprint:true});if(s.motion.grounded&&p.x>1&&p.y>4.8)landed=true;}
      assert.equal(landed,false,`Jump bypass at z=${z}, edge=${edge}, coyote delay=${delay}`);
    }finally{s.free();}
  }
});

test('walking into the damaged stair cannot silently cross before repair', () => {
  const s = setup({ x: -7, y: 2.3, z: -4.2 }, missionCourse);
  try {
    for (let i = 0; i < 30; i++) s.step();
    let reachedFarSide = false;
    for (let i = 0; i < 180; i++) {
      const p = s.step({ z: -1 });
      if (p.z < -8 && p.y > 3) reachedFarSide = true;
    }
    assert(!reachedFarSide, 'Unplaced plank must not support traversal');
    assert(s.body.translation().y < 1.1, 'Fall returns to the harbor floor below');
  } finally { s.free(); }
});

for (const sprint of [false, true]) {
  test(`plank supports stopping, restarting and retreat at both seams (${sprint ? 'sprint' : 'walk'})`, () => {
    const s = setup({ x: -7, y: 2.305, z: -4.2 }, [...missionCourse, placedPlank]);
    try {
      const reach = (z, direction) => {
        for (let i = 0; i < 400; i++) {
          const p = s.step({ z: direction, sprint });
          if (direction < 0 ? p.z <= z : p.z >= z) return;
        }
        assert.fail(`Stalled before z=${z}: ${JSON.stringify(s.body.translation())}`);
      };
      for (let i = 0; i < 45; i++) s.step();
      reach(-6.3, -1);
      for (let i = 0; i < 45; i++) s.step();
      reach(-9, -1);
      for (let i = 0; i < 45; i++) s.step();
      reach(-6.3, 1);
      for (let i = 0; i < 45; i++) s.step();
      reach(-3.8, 1);
      assert(s.body.translation().y > 2);
    } finally { s.free(); }
  });
}

test('clockwork gate blocks the stairs until the mechanism opens', () => {
  const run = closed => {
    const s = setup({ x: 3, y: 4.905, z: -36 }, closed ? [...missionCourse, summitGate] : missionCourse);
    try {
      for (let i = 0; i < 30; i++) s.step();
      for (let i = 0; i < 100; i++) s.step({ z: -1 });
      return s.body.translation().z;
    } finally { s.free(); }
  };
  assert(run(true) > -38, 'Closed gate must stop the real capsule');
  assert(run(false) < -40, 'Open gate must allow the ascent');
});

test('solved gate remains solid during reading and a partial swing, then clears the capsule route', () => {
  const run = angle => {
    const s = setup({ x: 3, y: 4.905, z: -36 }, gatePassable(angle) ? missionCourse : [...missionCourse, summitGate]);
    try {
      for (let i = 0; i < 30; i++) s.step();
      for (let i = 0; i < 100; i++) s.step({ z: -1 });
      return s.body.translation().z;
    } finally { s.free(); }
  };
  const reading = advanceGate(0, true, false, false, 60);
  assert(run(reading) > -38, 'A solve with its journal still open must remain solid');
  const partial = advanceGate(0, true, true, false, .05);
  assert(run(partial) > -38, 'Partial visual opening must remain solid');
  assert(run(advanceGate(partial, true, false, false, 60)) > -38, 'Paused partial opening must remain solid');
  assert(run(GATE_OPEN_ANGLE) < -40, 'Restored fully open gate must allow ascent');
  assert(run(advanceGate(0, true, true, true, 0)) < -40, 'Reduced motion must clear the same route');
});

test('every mission checkpoint respawns on a solid surface and preserves progress', () => {
  const floorHeights = { arrival: 0, 'stair-foot': 0, 'stair-top': 4, rooftops: 4, crossing: 4, chamber: 4, summit: 8 };
  assert.equal(missionCheckpoints[0].spawn.y, floorHeights.arrival + GROUNDED_CENTER_HEIGHT);
  for (const cp of missionCheckpoints) {
    const s = setup(cp.spawn, missionCourse);
    try {
      for (let i = 0; i < 90; i++) s.step();
      const p = s.body.translation();
      assert(s.motion.grounded, `${cp.id} is not grounded`);
      assert(Math.abs(p.y - (floorHeights[cp.id] + GROUNDED_CENTER_HEIGHT)) < 0.05, `${cp.id} fell to ${p.y}`);
      assert.equal(reachedCheckpoint(missionCheckpoints[0].spawn, cp.id, true, 'MISSION'), undefined);
    } finally { s.free(); }
  }
});

test('mission checkpoints require ordered arrival at the correct height', () => {
  assert.equal(reachedCheckpoint(missionCheckpoints[4].spawn, 'arrival', true, 'MISSION'), undefined);
  const roof = missionCheckpoints.find(cp => cp.id === 'stair-foot');
  assert.equal(reachedCheckpoint({ ...roof.spawn, y: 4.905 }, 'arrival', true, 'MISSION'), undefined);
  assert.equal(reachedCheckpoint(roof.spawn, 'arrival', false, 'MISSION'), undefined);
  assert.equal(reachedCheckpoint(roof.spawn, 'arrival', true, 'MISSION')?.id, 'stair-foot');
});

test('a missed crossing falls into the void and can recover repeatedly at the saved beacon', () => {
  const cp = missionCheckpoints.find(cp => cp.id === 'crossing');
  const s = setup(cp.spawn, missionCourse);
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      for (let i = 0; i < 60; i++) s.step();
      let fell = false;
      for (let i = 0; i < 300; i++) {
        if (s.step({ x: -1, sprint: true }).y < PLAYER.killHeight) { fell = true; break; }
      }
      assert(fell, 'Missing the bridge must not land on an invisible floor');
      s.body.setTranslation(cp.spawn, true);
      s.body.setNextKinematicTranslation(cp.spawn);
      Object.assign(s.motion, freshMotion());
      for (let i = 0; i < 60; i++) s.step();
      assert(s.motion.grounded);
      assert(Math.abs(s.body.translation().y - 4.905) < 0.05);
    }
  } finally { s.free(); }
});

test('mission camera orbit stays clear of tower pillars, rooftops and collision ramps', () => {
  const s = setup(missionCheckpoints[0].spawn, missionCourse);
  try {
    const sphere = new RAPIER.Ball(CAMERA.radius);
    for (const cp of missionCheckpoints) {
      const origin = { ...cp.spawn, y: cp.spawn.y + 0.48 };
      for (let i = 0; i < 16; i++) {
        const angle = i * Math.PI / 8;
        const direction = { x: Math.sin(angle) * Math.cos(0.26), y: Math.sin(0.26), z: Math.cos(angle) * Math.cos(0.26) };
        const distance = cameraClearance(s.world, sphere, origin, direction, CAMERA.initialDistance);
        const end = { x: origin.x + direction.x * distance, y: origin.y + direction.y * distance, z: origin.z + direction.z * distance };
        let overlaps = false;
        s.world.intersectionsWithShape(end, { x: 0, y: 0, z: 0, w: 1 }, sphere, collider => {
          if (collider.parent()?.isFixed()) overlaps = true;
          return true;
        });
        assert(!overlaps, `Camera intersects geometry at ${cp.id}, angle=${angle}`);
      }
    }
  } finally { s.free(); }
});

test('restored shoulder camera keeps its swept near plane outside mission walls at zoom and pitch limits',()=>{
  const s=setup(missionCheckpoints[0].spawn,missionCourse);
  try{
    const sphere=new RAPIER.Ball(THIRD_PERSON.radius);
    for(const p of [...missionCheckpoints.map(c=>c.spawn),{x:6,y:5.2,z:-41},{x:-7.85,y:5.85,z:-22.72}]){
      for(const pitch of [THIRD_PERSON.minPitch,.18,THIRD_PERSON.maxPitch])for(const zoom of [THIRD_PERSON.minDistance,THIRD_PERSON.maxDistance])for(let i=0;i<16;i++){
        const pose=orbitPose(p,i*Math.PI/8,pitch,zoom),origin=pose.pivot,delta={x:pose.eye.x-origin.x,y:pose.eye.y-origin.y,z:pose.eye.z-origin.z};
        const length=Math.hypot(delta.x,delta.y,delta.z),direction={x:delta.x/length,y:delta.y/length,z:delta.z/length};
        const d=cameraClearance(s.world,sphere,origin,direction,length);
        const end={x:origin.x+direction.x*d,y:origin.y+direction.y*d,z:origin.z+direction.z*d};
        let overlap=false;s.world.intersectionsWithShape(end,{x:0,y:0,z:0,w:1},sphere,c=>{if(c.parent()?.isFixed())overlap=true;return true;});
        assert(!overlap,`Shoulder camera penetration at ${JSON.stringify(p)}, pitch ${pitch}, zoom ${zoom}, orbit ${i}`);
      }
    }
  }finally{s.free();}
});

test('jump clears the first elevated platform and lands grounded on it', () => {
  const s = setup({ x: -5, y: 1, z: 6.3 });
  try {
    for (let i = 0; i < 30; i++) s.step();
    s.step({ z: -1, jumpQueued: true });
    let apex = 0;
    for (let i = 0; i < 55; i++) {
      const p = s.step({ z: i < 42 ? -1 : 0 }); apex = Math.max(apex, p.y);
    }
    for (let i = 0; i < 30; i++) s.step();
    assert(apex > 2);
    const p = s.body.translation();
    assert(p.z > 2.9 && p.z < 5.1, `Landed at z=${p.z}`);
    assert(p.y > 1.32 && p.y < 1.4, `Landed at y=${p.y}`);
    assert(s.motion.grounded);
  } finally { s.free(); }
});

test('walking off the open edge falls below kill height; teleport settles at checkpoint', () => {
  const s = setup();
  try {
    let fell = false;
    for (let i = 0; i < 300; i++) if (s.step({ z: 1, sprint: true }).y < PLAYER.killHeight) { fell = true; break; }
    assert(fell);
    const spawn = { x: -5, y: 3.1, z: -6 };
    s.body.setTranslation(spawn, true); s.body.setNextKinematicTranslation(spawn);
    Object.assign(s.motion, freshMotion());
    for (let i = 0; i < 60; i++) s.step();
    assert(s.motion.grounded);
    assert(Math.abs(s.body.translation().y - 3.005) < 0.05);
  } finally { s.free(); }
});

test('camera sphere stops in front of wall and ignores player capsule', () => {
  const s = setup();
  try {
    const sphere = new RAPIER.Ball(CAMERA.radius);
    const blocked = cameraClearance(s.world, sphere, { x: 0, y: 1.4, z: 3 }, { x: 0, y: 0, z: -1 }, 8);
    assert(blocked > 3.2 && blocked < 3.5, `Wall clearance=${blocked}`);
    const clear = cameraClearance(s.world, sphere, { x: 0, y: 1.4, z: 6 }, { x: 0, y: 0, z: 1 }, 5);
    assert.equal(clear, 5);
    for (const angle of [0, 0.3, 0.8, 1.3, 2.2, 3.1]) {
      const origin = { x: 6, y: 1.4, z: -7 };
      const dir = { x: Math.sin(angle), y: 0, z: Math.cos(angle) };
      const distance = cameraClearance(s.world, sphere, origin, dir, 5);
      const end = { x: origin.x + dir.x * distance, y: origin.y, z: origin.z + dir.z * distance };
      let collision = false;
      s.world.intersectionsWithShape(end, { x: 0, y: 0, z: 0, w: 1 }, sphere, collider => {
        if (collider.parent()?.isFixed()) collision = true;
        return true;
      });
      assert(!collision, `Camera collided at orbit angle ${angle}`);
    }
  } finally { s.free(); }
});
