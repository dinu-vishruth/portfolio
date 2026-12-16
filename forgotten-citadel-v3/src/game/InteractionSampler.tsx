import { useFrame } from '@react-three/fiber';
import { useEffect } from 'react';
import { useRapier } from '@react-three/rapier';
import { unobstructed } from '../physics/visibility';
import { interactionTarget } from '../mission/interactions';
import { runtime,interactionView } from './runtime';
import { useGame } from './store';

export function InteractionSampler() {
  const { world } = useRapier();
  useEffect(() => {
    const visible = (eye: Parameters<typeof unobstructed>[1], target: Parameters<typeof unobstructed>[2]) => unobstructed(world, eye, target);
    runtime.interactionVisible = visible;
    return () => { if (runtime.interactionVisible === visible) runtime.interactionVisible = () => false; };
  }, [world]);
  useFrame(({ size }) => {
    runtime.look.aspect = size.width / size.height;
    const game = useGame.getState();
    const target = interactionTarget(runtime.player.position, runtime.player.grounded, game, interactionView(), runtime.interactionVisible);
    // Publish only semantic changes, not the motor's position every frame.
    if (target !== game.interactionTarget) useGame.setState({ interactionTarget: target });
  });
  return null;
}
