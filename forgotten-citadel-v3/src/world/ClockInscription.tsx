import { useEffect, useMemo } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { clockClue } from '../mission/clock';
import { useFontReady, WORLD_FONT } from './canvasFont';

export function ClockInscription() {
  const fontReady = useFontReady();
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024; canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#292b26'; ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = '#bda06a'; ctx.lineWidth = 3; ctx.strokeRect(14, 14, 996, 228);
    ctx.fillStyle = '#e1c388'; ctx.textAlign = 'center';
    ctx.font = `28px ${WORLD_FONT}`; ctx.fillText('THE CLOCKMAKER’S WAY', 512, 62);
    ctx.font = `32px ${WORLD_FONT}`; ctx.fillText(clockClue.lines[0], 512, 115);
    ctx.font = `30px ${WORLD_FONT}`; ctx.fillText(clockClue.lines[1], 512, 161);
    ctx.font = `22px ${WORLD_FONT}`; ctx.fillText('Three stages. Read from left to right.', 512, 210);
    const map = new CanvasTexture(canvas); map.colorSpace = SRGBColorSpace;
    return map;
  }, [fontReady]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <group position={[3, 6.95, -37.65]}>
    <mesh castShadow receiveShadow><boxGeometry args={[3.6, 1, .12]} /><meshStandardMaterial color="#514331" roughness={.8} /></mesh>
    <mesh position={[0, 0, .065]}><planeGeometry args={[3.4, .85]} /><meshBasicMaterial map={texture} /></mesh>
  </group>;
}
