import { useEffect, useMemo } from 'react';
import { CanvasTexture, MeshStandardMaterial, SRGBColorSpace } from 'three';
import type { Material } from 'three';
import { configureHarborMaterials, createHarborReference, createRepairTimber, type HarborMaterials } from './harborArt';
import { timberLeaf } from './mission';
import { HarborRepair } from './HarborRepair';

function journalTexture() {
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e7d5ad'; ctx.fillRect(0, 0, 512, 384);
  ctx.fillStyle = '#ccb990'; ctx.fillRect(249, 0, 14, 384);
  ctx.strokeStyle = '#796448'; ctx.lineWidth = 1.5;
  // Original fictional engineering sketches; no invented professional claims.
  ctx.beginPath(); ctx.arc(128, 166, 63, 0, Math.PI * 2); ctx.arc(128, 166, 48, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    ctx.beginPath(); ctx.moveTo(128 + Math.sin(a) * 52, 166 + Math.cos(a) * 52); ctx.lineTo(128 + Math.sin(a) * 60, 166 + Math.cos(a) * 60); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(128, 119); ctx.lineTo(128, 166); ctx.lineTo(159, 181); ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const y = 48 + i * 31;
    ctx.beginPath(); ctx.moveTo(286, y); ctx.bezierCurveTo(320, y - 4, 367, y + 5, 466 - (i % 3) * 23, y); ctx.stroke();
  }
  ctx.strokeStyle = '#a38e6a';
  for (const y of [57, 275, 293, 311]) { ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(212 - y % 23, y + 2); ctx.stroke(); }
  const texture = new CanvasTexture(canvas); texture.colorSpace = SRGBColorSpace; return texture;
}

function lanternGlass(){
  const canvas=document.createElement('canvas');
  canvas.width=96;canvas.height=128;
  const ctx=canvas.getContext('2d')!;
  const light=ctx.createRadialGradient(48,79,2,48,71,73);
  light.addColorStop(0,'#fffdda');
  light.addColorStop(.38,'#ffce73');
  light.addColorStop(.8,'#ce742c');
  light.addColorStop(1,'#7d391a');
  ctx.fillStyle=light;ctx.fillRect(0,0,96,128);
  const map=new CanvasTexture(canvas);
  map.colorSpace=SRGBColorSpace;
  return map;
}

export function HarborReference({ stone, wood, iron }: { stone: Material; wood: Material; iron: Material }) {
  const assets = useMemo(() => {
    const page=journalTexture(), glass=lanternGlass();
    const materials: HarborMaterials = {
      stone: stone.clone() as MeshStandardMaterial,
      wood: wood.clone() as MeshStandardMaterial,
      iron: iron.clone() as MeshStandardMaterial,
      brass: new MeshStandardMaterial({ color: '#c1a56c', metalness: .55, roughness: .55 }),
      clay: new MeshStandardMaterial({ color: '#a57251', roughness: .98 }),
      leaves: new MeshStandardMaterial({ color: '#59794c', roughness: .92 }),
      paper: new MeshStandardMaterial({ map: page, roughness: 1 }),
      glow: new MeshStandardMaterial({ color:'#6d4725',emissiveMap:glass,emissive:'#fff7e6',emissiveIntensity:2.2,roughness:.38 }),
    };
    configureHarborMaterials(materials);
    return { page, glass, materials, area: createHarborReference(materials), timber: createRepairTimber(materials, timberLeaf) };
  }, [stone, wood, iron]);
  useEffect(() => () => {
    assets.area.dispose(); assets.timber.dispose(); assets.page.dispose(); assets.glass.dispose();
    Object.values(assets.materials).forEach(m => m.dispose());
  }, [assets]);
  return <><primitive object={assets.area.group} dispose={null} /><HarborRepair timber={assets.timber.group} /></>;
}
