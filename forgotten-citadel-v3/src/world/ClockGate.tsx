import { useLayoutEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { Group } from 'three';
import { useGame } from '../game/store';
import { summitGate } from './mission';
import { runtime } from '../game/runtime';
import { advanceGate, gatePassable, GATE_OPEN_ANGLE } from '../mission/gate';

export function ClockGate() {
  const open = useGame(s => s.clockSolved);
  const reduced = useGame(s => s.reducedMotion);
  const hinge = useRef<Group>(null);
  const angle = useRef(open ? GATE_OPEN_ANGLE : 0);
  const [passable, setPassable] = useState(open);
  useLayoutEffect(() => {
    if (!open) { angle.current = 0; setPassable(false); }
    if (hinge.current) hinge.current.rotation.y = angle.current;
    runtime.gateAngle = angle.current;
  }, [open]);
  useFrame((_, dt) => {
    if (!hinge.current) return;
    const game = useGame.getState();
    const active = game.state === 'EXPLORING' && !game.journalSection && !game.quickOpen;
    angle.current = advanceGate(angle.current, open, active, reduced, dt);
    hinge.current.rotation.y = angle.current;
    runtime.gateAngle = angle.current;
    const clear = gatePassable(angle.current);
    if (clear !== passable) setPassable(clear);
  });
  return <>
    {(!open || !passable) && <RigidBody type="fixed" colliders={false} position={summitGate.position}><CuboidCollider args={[1.4, 1.4, .11]} /></RigidBody>}
    <group position={[1.6, 4, -38.05]} ref={hinge}>
      {[.15, 1.3, 2.5].map(y => <mesh key={y} castShadow position={[1.4, y, 0]}><boxGeometry args={[2.8, .12, .18]} /><meshStandardMaterial color="#4a3930" roughness={.9} /></mesh>)}
      {Array.from({ length: 9 }, (_, i) => <mesh key={i} castShadow position={[.12 + i * .32, 1.35, 0]}><boxGeometry args={[.055, 2.6, .07]} /><meshStandardMaterial color="#3d433d" metalness={.7} roughness={.68} /></mesh>)}
      <mesh position={[2.55, 1.3, .12]}><torusGeometry args={[.16, .045, 8, 20]} /><meshStandardMaterial color="#a88a4d" metalness={.65} roughness={.5} /></mesh>
    </group>
  </>;
}
