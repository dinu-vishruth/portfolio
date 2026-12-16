import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { runtime } from './runtime';
import { useGame } from './store';
import { frameBudget, sampleFrame } from './frameBudget';

export function Telemetry() {
  const quality = useGame(s => s.quality);
  const setDpr = useThree(s => s.setDpr);
  const gl = useThree(s => s.gl);
  const {width, height} = useThree(s => s.size);
  const budget = useRef(frameBudget(quality,width,height,window.devicePixelRatio));
  const camera = useThree(s => s.camera);
  const stats = useRef({ frames: 0, time: 0 });
  useEffect(() => {
    budget.current = frameBudget(quality,width,height,window.devicePixelRatio);
    setDpr(budget.current.dpr);
  }, [quality, width, height, setDpr]);
  useFrame((_, dt) => {
    const s = stats.current;
    s.frames++;
    s.time += dt;
    const game = useGame.getState();
    if (game.state === 'EXPLORING' && !game.journalSection && !game.quickOpen &&
        !document.hidden && sampleFrame(budget.current, dt)) setDpr(budget.current.dpr);
    if (s.time < 0.25) return;
    const fps = s.frames / s.time;
    useGame.getState().report({
      position: { ...runtime.player.position }, grounded: runtime.player.grounded,
      movement: runtime.player.movement, speed: runtime.player.speed, fps,
      calls: gl.info.render.calls, triangles: gl.info.render.triangles, cameraDistance: runtime.cameraDistance,
      eyeY: camera.position.y,
      gateAngle: runtime.gateAngle,
      mechanismTime: runtime.mechanismTime,
      carryBlocked:runtime.carry.blocked,
    });
    s.frames = 0; s.time = 0;
  });
  return null;
}
