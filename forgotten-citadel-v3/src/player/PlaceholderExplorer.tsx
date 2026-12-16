import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group } from 'three';
import { runtime } from '../game/runtime';
import { useGame } from '../game/store';

// Presentation adapter only: replace this component with a GLB + AnimationMixer.
// Origin is capsule center; feet at -0.88 m; model forward is local -Z.
export function PlaceholderExplorer() {
  const pivot = useRef<Group>(null);
  const leftLeg = useRef<Group>(null);
  const rightLeg = useRef<Group>(null);
  const leftArm = useRef<Group>(null);
  const rightArm = useRef<Group>(null);
  const phase = useRef(0);
  useFrame((_, dt) => {
    if (useGame.getState().state !== 'EXPLORING' || useGame.getState().journalSection) return;
    const player = runtime.player;
    if (pivot.current) pivot.current.rotation.y = player.yaw;
    phase.current += player.speed * Math.min(dt, 0.05) * 3.6;
    const stride = player.grounded ? Math.sin(phase.current) * Math.min(0.65, player.speed * 0.12) : 0.2;
    if (leftLeg.current) leftLeg.current.rotation.x = stride;
    if (rightLeg.current) rightLeg.current.rotation.x = -stride;
    if (leftArm.current) leftArm.current.rotation.x = -stride * 0.7;
    if (rightArm.current) rightArm.current.rotation.x = stride * 0.7;
  });
  return <group ref={pivot}>
    <mesh position={[0, 0.13, 0]} castShadow>
      <capsuleGeometry args={[0.225, 0.3, 6, 12]} />
      <meshStandardMaterial color="#cfad72" roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.65, -0.025]} castShadow>
      <sphereGeometry args={[0.18, 16, 12]} /><meshStandardMaterial color="#bd916c" roughness={0.85} />
    </mesh>
    <mesh position={[0, 0.77, 0]} castShadow>
      <sphereGeometry args={[0.183, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#3b302a" />
    </mesh>
    <mesh position={[0, 0.12, 0.24]} castShadow>
      <boxGeometry args={[0.36, 0.46, 0.2]} /><meshStandardMaterial color="#53594a" roughness={1} />
    </mesh>
    {([-1, 1] as const).map((side, i) => <group key={side}>
      <group ref={i === 0 ? leftLeg : rightLeg} position={[side * 0.12, -0.2, 0]}>
        <mesh position={[0, -0.24, 0]} castShadow><capsuleGeometry args={[0.09, 0.3, 4, 8]} /><meshStandardMaterial color="#4a5556" /></mesh>
        <mesh position={[0, -0.59, -0.065]} castShadow><boxGeometry args={[0.19, 0.17, 0.33]} /><meshStandardMaterial color="#38352e" /></mesh>
      </group>
      <group ref={i === 0 ? leftArm : rightArm} position={[side * 0.29, 0.31, 0]}>
        <mesh position={[0, -0.24, 0]} castShadow><capsuleGeometry args={[0.075, 0.32, 4, 8]} /><meshStandardMaterial color="#b89968" /></mesh>
      </group>
    </group>)}
  </group>;
}
