import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { advanceGuidance, guidanceStage, timedHintTier, type GuidanceClock } from '../mission/guidance';
import { useGame } from './store';

export function GuidanceSampler() {
  const clock = useRef<GuidanceClock>({ stage: 'journal', elapsed: 0 });
  const serial = useRef(-1);
  useFrame((_, dt) => {
    const game = useGame.getState();
    const stage = guidanceStage(game.mission, game.unlocked.includes('contact'));
    if (serial.current !== game.guidanceSerial) {
      serial.current = game.guidanceSerial;
      clock.current = { stage, elapsed: 0 };
    }
    const active = game.level === 'MISSION' && game.state === 'EXPLORING' && !game.quickOpen && !game.journalSection && game.placement === null;
    clock.current = advanceGuidance(clock.current, stage, dt, active);
    const tier = Math.max(timedHintTier(clock.current.elapsed,stage), game.guidance.stage === stage ? game.guidance.tier : 0);
    if (game.guidance.stage !== stage || game.guidance.tier !== tier) useGame.setState({ guidance: { stage, tier } });
  });
  return null;
}
