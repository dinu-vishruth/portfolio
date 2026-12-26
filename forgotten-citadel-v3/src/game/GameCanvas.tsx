import { Suspense, useEffect, useState } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { ACESFilmicToneMapping } from 'three';
import { FIRST_PERSON, FIXED_STEP, QUALITY } from '../core/config';
import { Player } from '../player/Player';
import { FollowCamera } from '../camera/FollowCamera';
import { World } from '../world/World';
import { Telemetry } from './Telemetry';
import { useGame } from './store';
import { Atmosphere } from '../world/Atmosphere';
import { ExpeditionAudio } from './ExpeditionAudio';
import { InteractionSampler } from './InteractionSampler';
import { GuidanceSampler } from './GuidanceSampler';
import { SceneLighting } from '../world/SceneLighting';
import { CitadelAssetLoader } from '../world/assetLoader';

// Begin decoding while WebGL and the physics engine initialize. The components
// use these same loader cache entries, even when the mission starts immediately.
useLoader.preload(CitadelAssetLoader, './assets/models/citadel-environment.glb');
useLoader.preload(CitadelAssetLoader, './assets/models/adventurer.glb');

// Submit shader programs together so the graphics driver can compile in parallel
// instead of waiting for each material's first draw before compiling the next.
function PrepareMaterials({ onDone }: { onDone: (ready: boolean) => void }) {
  const { gl, scene, camera } = useThree();
  // Pause automatic draws until programs are linked. An early draw forces
  // synchronous shader compilation and freezes the portfolio's controls.
  useFrame(() => {}, 1);
  useEffect(() => {
    let mounted = true;
    const finish = () => { if (mounted) onDone(true); };
    gl.compileAsync(scene, camera).then(finish, finish);
    return () => { mounted = false; };
  }, [gl, scene, camera, onDone]);
  return null;
}

function ContextGuard({ onFailure }: { onFailure: (message: string) => void }) {
  const canvas = useThree(s => s.gl.domElement);
  useEffect(() => {
    const lost = (event: Event) => { event.preventDefault(); onFailure('The graphics context was lost. Reload the page and try the Low graphics preset.'); };
    canvas.addEventListener('webglcontextlost', lost);
    return () => canvas.removeEventListener('webglcontextlost', lost);
  }, [canvas, onFailure]);
  return null;
}

function GraphicsFallback() {
  return <div className="failure"><h2>My work is still here.</h2><p>The scenery needs WebGL. My introduction, projects and contact details are available in the quick portfolio.</p><button onClick={() => useGame.getState().openQuick()}>Quick portfolio</button></div>;
}

export default function GameCanvas({ onFailure }: { onFailure: (message: string) => void }) {
  const [prepared, setPrepared] = useState(false);
  const paused = useGame(s => s.state === 'MENU' || s.state === 'PAUSED' || s.state === 'COMPLETED' || Boolean(s.journalSection) || s.quickOpen);
  const quality = useGame(s => s.quality);
  const preset = QUALITY[quality];
  return <Canvas shadows={preset.shadows} dpr={[0.75, preset.dpr]} camera={{ fov: FIRST_PERSON.fov, near: 0.06, far: 500, position: [3, 3, 15] }}
    gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: ACESFilmicToneMapping, toneMappingExposure: .95 }}
    fallback={<GraphicsFallback />}>
    <ContextGuard onFailure={onFailure} />
    <Suspense fallback={null}>
      <Physics timeStep={FIXED_STEP} gravity={[0, -24, 0]} paused={paused} interpolate colliders={false}>
        <SceneLighting /><Atmosphere /><World /><Player prepared={prepared} /><FollowCamera /><InteractionSampler /><GuidanceSampler />
        {!prepared && <PrepareMaterials onDone={setPrepared} />}
      </Physics>
    </Suspense>
    <Telemetry />
    <ExpeditionAudio />
  </Canvas>;
}
