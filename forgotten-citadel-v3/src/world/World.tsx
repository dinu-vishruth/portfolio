import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { course } from './course';
import { useGame } from '../game/store';
import { checkpoints } from '../checkpoints/checkpoints';
import { MissionWorld } from './MissionWorld';
import { Label } from './WorldLabel';

export function World() {
  const level = useGame(s => s.level);
  return level === 'MISSION' ? <MissionWorld /> : <MovementLab />;
}

function MovementLab() {
  const checkpoint = useGame(s => s.checkpoint);
  return <group>
    {course.map(box => <RigidBody key={box.id} type="fixed" colliders={false} position={box.position}>
      <CuboidCollider args={[box.size[0] / 2, box.size[1] / 2, box.size[2] / 2]} />
      <mesh castShadow receiveShadow>
        <boxGeometry args={box.size} />
        <meshStandardMaterial color={box.color} roughness={0.94} />
      </mesh>
    </RigidBody>)}
    <gridHelper args={[28, 28, '#ded5ba', '#b0a998']} position={[0, 0.008, -5]} />
    {checkpoints.map(cp => <group key={cp.id} position={[cp.spawn.x, cp.id === 'terrace' ? 2.115 : 0.015, cp.spawn.z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.85, 1, 64]} />
        <meshBasicMaterial color={checkpoint === cp.id ? '#b8d1b7' : '#e9bf70'} />
      </mesh>
    </group>)}
    <Label text="COURTYARD / START" position={[0, 3.2, 10]} />
    <Label text="01 / SOLID WALL" position={[0, 4, -1]} />
    <Label text="02 / JUMP PLATFORMS" position={[-5, 4.1, -2]} />
    <Label text="03 / CAMERA CORNER" position={[5, 4, -9]} />
    <Label text="UPPER CHECKPOINT" position={[-5, 5.2, -6]} />
    <Label text="OPEN EDGE / RESPAWN TEST" position={[0, 1, 13.6]} />
    <mesh position={[0, -12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[300, 300]} /><meshStandardMaterial color="#617d80" roughness={0.65} />
    </mesh>
  </group>;
}
