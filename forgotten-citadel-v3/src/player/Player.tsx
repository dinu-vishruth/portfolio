import { Suspense, useEffect, useRef } from 'react';
import { Group } from 'three';
import { useFrame } from '@react-three/fiber';
import { CapsuleCollider, RigidBody, useBeforePhysicsStep, useRapier, type RapierRigidBody } from '@react-three/rapier';
import { CAMERA,THIRD_PERSON, FIXED_STEP, PLAYER, CARRY_MOTION } from '../core/config';
import { runtime, clearInput } from '../game/runtime';
import { useGame } from '../game/store';
import { checkpointById, reachedCheckpoint } from '../checkpoints/checkpoints';
import { createCharacterMotor, moveCharacter } from '../physics/characterMotor';
import { advanceMotion, freshMotion, resolveMotion } from './movement';
import { useInput } from './useInput';
import { advanceTraversal, ROPE } from './traversal';
import { Explorer } from './Explorer';
import { CarryCollision } from '../physics/carryCollision';

export function Player({ prepared }: { prepared: boolean }) {
  const body = useRef<RapierRigidBody>(null);
  const visual = useRef<Group>(null);
  const motion = useRef(freshMotion());
  const { world } = useRapier();
  const motor = useRef<ReturnType<typeof createCharacterMotor> | null>(null);
  const carryMotor=useRef<CarryCollision|null>(null);
  const pickup=useRef<{from:typeof spawn;to:typeof spawn;yaw:number;startYaw:number;elapsed:number}|null>(null);
  const firstFrame = useRef<number | null>(null);
  const resetSerial = useRef(useGame.getState().resetSerial);
  const respawnTime = useRef(0);
  const { current: spawn } = useRef(checkpointById(useGame.getState().checkpoint, useGame.getState().level).spawn);
  useInput();

  useEffect(() => {
    motor.current = createCharacterMotor(world);
    carryMotor.current=new CarryCollision(world);
    const canLift=()=>{
      const controller=motor.current,collider=body.current?.collider(0);
      if(!controller||!collider||!carryMotor.current)return false;
      const from=runtime.player.position;
      const plan=carryMotor.current.pickup(from,delta=>{
        const {movement}=moveCharacter(controller,collider,delta);
        return Math.hypot(movement.x-delta.x,movement.y,movement.z-delta.z)<.005;
      });
      if(!plan)return false;
      pickup.current={...plan,from,startYaw:motion.current.yaw,elapsed:0};
      runtime.carry.lift=0;
      return true;
    };
    runtime.carry.canLift=canLift;
    runtime.player.visual = visual.current;
    Object.assign(runtime.player, { position: { ...spawn }, teleportSerial: runtime.player.teleportSerial + 1 });
    Object.assign(runtime.look, { yaw: CAMERA.initialYaw, pitch: .18, distance: THIRD_PERSON.distance });
    clearInput();
    return () => {
      if (motor.current) world.removeCharacterController(motor.current);
      motor.current = null;
      carryMotor.current=null;
      if(runtime.carry.canLift===canLift)runtime.carry.canLift=null;
      runtime.player.visual = null;
    };
  }, [world]);

  // The menu camera only needs the coast. Movement still requires a mounted rig.
  useFrame(({ gl }) => {
    const game = useGame.getState();
    if (!prepared || !motor.current || (game.sceneReady && game.state !== 'LOADING')) return;
    if (firstFrame.current === null) firstFrame.current = gl.info.render.frame;
    else if (gl.info.render.frame > firstFrame.current) {
      if (runtime.character.ready) game.ready();
      else if (!game.sceneReady) useGame.setState({ sceneReady: true });
    }
  });

  const teleport = () => {
    const cp = checkpointById(useGame.getState().checkpoint, useGame.getState().level);
    body.current!.setTranslation(cp.spawn, true);
    body.current!.setNextKinematicTranslation(cp.spawn);
    motion.current = freshMotion();
    runtime.carry.blocked=false;
    pickup.current=null;runtime.carry.lift=1;
    clearInput();
    Object.assign(runtime.player, { position: { ...cp.spawn }, yaw: 0, speed: 0, grounded: false, movement: 'FALLING', teleportSerial: runtime.player.teleportSerial + 1 });
    Object.assign(runtime.look, { yaw: CAMERA.initialYaw, pitch: useGame.getState().viewMode==='THIRD_PERSON'?.18:0 });
    respawnTime.current = 0;
    useGame.setState(s => ({ state: s.sceneReady && runtime.character.ready ? 'EXPLORING' : 'LOADING' }));
  };

  useBeforePhysicsStep(() => {
    if (!body.current || !motor.current) return;
    const game = useGame.getState();
    if (resetSerial.current !== game.resetSerial) {
      resetSerial.current = game.resetSerial;
      teleport();
      return;
    }
    if (game.state === 'RESPAWNING') {
      respawnTime.current += FIXED_STEP;
      if (respawnTime.current >= 0.18) teleport();
      return;
    }
    if (game.state !== 'EXPLORING' || game.journalSection || game.quickOpen) return;
    if (game.placement !== null) {
      clearInput();
      motion.current.velocity.x = 0; motion.current.velocity.z = 0;
      motion.current.jumpBuffer = 0;
      return;
    }
    const position = body.current.translation();
    if (position.y < PLAYER.killHeight || Math.abs(position.x) > 80 || Math.abs(position.z) > 80) {
      game.onRespawn();
      clearInput();
      return;
    }
    const m = motion.current;
    if (game.traversal) {
      const step = advanceTraversal(game.traversal, runtime.input, FIXED_STEP);
      runtime.input.jumpQueued = false;
      const desired = { x: step.position.x - position.x, y: step.position.y - position.y, z: step.position.z - position.z };
      const result = moveCharacter(motor.current, body.current.collider(0), desired);
      const next = { x: position.x + result.movement.x, y: position.y + result.movement.y, z: position.z + result.movement.z };
      body.current.setNextKinematicTranslation(next);
      const obstructed = Math.hypot(desired.x - result.movement.x, desired.y - result.movement.y, desired.z - result.movement.z) > .15;
      const onRope=game.traversal.kind==='swing'||game.traversal.kind==='mount';
      const facing=onRope?-Math.PI/2:game.traversal.kind==='untie'||game.traversal.kind==='ready'?-.5:0;
      if(game.traversal.kind==='swing'&&!step.traversal&&!obstructed)game.markRopeRelease();
      useGame.setState({ traversal: obstructed ? null : step.traversal });
      Object.assign(runtime.player, { position: next, yaw:facing, grounded: false, movement: onRope ? 'SWINGING' : 'CLIMBING', speed: Math.hypot(result.movement.x, result.movement.y, result.movement.z) / FIXED_STEP });
      if (!step.traversal || obstructed) {
        motion.current = { ...freshMotion(), yaw:facing, velocity: !obstructed && step.velocity ? step.velocity : { x: 0, y: 0, z: 0 } };
        clearInput();
      }
      return;
    }
    const carrying=game.level==='MISSION'&&game.mission.timberCollected&&!game.mission.plankPlaced;
    const lift=pickup.current;
    if(carrying&&lift){
      lift.elapsed+=FIXED_STEP;
      const travel=Math.hypot(lift.to.x-lift.from.x,lift.to.z-lift.from.z);
      const progress=Math.min(1,lift.elapsed/Math.max(.68,travel*1.12)),step=Math.min(1,progress/.65);
      const f=step*step*(3-2*step);
      const {from,to,startYaw,yaw}=lift;
      const delta={x:from.x+(to.x-from.x)*f-position.x,y:-2*FIXED_STEP,z:from.z+(to.z-from.z)*f-position.z};
      const {movement}=moveCharacter(motor.current,body.current.collider(0),delta);
      const next={x:position.x+movement.x,y:position.y+movement.y,z:position.z+movement.z};
      body.current.setNextKinematicTranslation(next);
      m.yaw=startYaw+Math.atan2(Math.sin(yaw-startYaw),Math.cos(yaw-startYaw))*f;
      m.velocity={x:0,y:-2,z:0};m.jumpBuffer=0;runtime.input.jumpQueued=false;
      runtime.carry.lift=progress;
      Object.assign(runtime.player,{position:next,yaw:m.yaw,speed:Math.hypot(movement.x,movement.z)/FIXED_STEP,movement:'IDLE'});
      if(progress===1)pickup.current=null;
      return;
    }
    const previousYaw=m.yaw;
    const desired = advanceMotion(m, {...runtime.input,walk:runtime.input.walk||runtime.input.precisionTouch,loadMass:carrying?CARRY_MOTION.load:0,releaseGravity:game.ropeFlight?-ROPE.gravity:undefined}, runtime.look.yaw, FIXED_STEP);
    runtime.input.jumpQueued = false;
    let result = moveCharacter(motor.current, body.current.collider(0), desired);
    runtime.carry.blocked=false;
    if(carrying&&carryMotor.current){
      const constrained=carryMotor.current.move(position,previousYaw,m.yaw,result.movement);
      m.yaw=constrained.yaw;runtime.carry.blocked=constrained.blocked;
      result=moveCharacter(motor.current,body.current.collider(0),constrained.movement);
      if(constrained.translationBlocked){m.velocity.x=result.movement.x/FIXED_STEP;m.velocity.z=result.movement.z/FIXED_STEP;}
    }
    resolveMotion(m, result.movement, desired, result.grounded, FIXED_STEP);
    const next = { x: position.x + result.movement.x, y: position.y + result.movement.y, z: position.z + result.movement.z };
    body.current.setNextKinematicTranslation(next);
    Object.assign(runtime.player, { position: next, yaw: m.yaw, grounded: m.grounded, movement: m.state, speed: Math.hypot(result.movement.x, result.movement.z) / FIXED_STEP });
    game.finishRopeLanding();
    game.enterWorkshop();
    const checkpoint = reachedCheckpoint(next, game.checkpoint, m.grounded, game.level);
    if (checkpoint) {
      game.setCheckpoint(checkpoint.id);
      if (checkpoint.id === 'summit' && useGame.getState().checkpoint === 'summit') {
        clearInput();
        // The contact section looks back over the coast, with the tower beside
        // the frame, instead of leaving the visitor facing its solid wall.
        Object.assign(runtime.look, { yaw: Math.PI * .65, pitch: .14, distance: 6.4 });
        m.yaw = Math.PI * .65; runtime.player.yaw = m.yaw;
        if (game.reducedMotion) runtime.player.teleportSerial++;
        game.complete();
      }
    }
  });

  return <RigidBody ref={body} type="kinematicPosition" colliders={false} position={[spawn.x, spawn.y, spawn.z]} enabledRotations={[false, false, false]}>
    <CapsuleCollider args={[PLAYER.halfHeight, PLAYER.radius]} />
    <group ref={visual}><Suspense fallback={null}><Explorer /></Suspense></group>
  </RigidBody>;
}
