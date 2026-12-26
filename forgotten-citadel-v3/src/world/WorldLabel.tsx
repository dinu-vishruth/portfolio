import { useEffect, useMemo } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { useFontReady, WORLD_FONT } from './canvasFont';

export function Label({ text, position }: { text: string; position: [number, number, number] }) {
  const fontReady = useFontReady();
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 640; canvas.height = 96;
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#202b2bee';
    context.fillRect(0, 0, 640, 96);
    context.fillStyle = '#e5cd97';
    context.fillRect(0, 0, 5, 96);
    context.font = `500 28px ${WORLD_FONT}`;
    context.textAlign = 'center';
    context.fillStyle = '#f6f1e4';
    context.fillText(text, 320, 58);
    const result = new CanvasTexture(canvas);
    result.colorSpace = SRGBColorSpace;
    return result;
  }, [text, fontReady]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <sprite position={position} scale={[3.8, 0.57, 1]}><spriteMaterial map={texture} transparent depthWrite={false} /></sprite>;
}
