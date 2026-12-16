import { QUALITY } from '../core/config.ts';

type Quality = keyof typeof QUALITY;
// A high density laptop display can otherwise allocate a 4K MSAA buffer for
// a 1080p viewport. Leave text/UI at native resolution in the DOM.
const limits = {
  LOW:    { pixels: 1_500_000, floor: .70 },
  MEDIUM: { pixels: 2_400_000, floor: .80 },
  HIGH:   { pixels: 4_200_000, floor: .90 },
};

export function frameBudget(quality: Quality, width: number, height: number, scale: number) {
  const limit = limits[quality];
  const ceiling = Math.min(scale || 1, QUALITY[quality].dpr,
    Math.sqrt(limit.pixels / Math.max(1, width * height)));
  return { ceiling, floor: Math.min(ceiling, limit.floor), dpr: ceiling,
    seconds: 0, frames: 0, pressure: 0, headroom: 0, cooldown: 0 };
}

// Resize sparingly. Require multiple slow samples, ignore background-tab
// gaps, and use a longer recovery window so resolution doesn't pulse.
export function sampleFrame(b: ReturnType<typeof frameBudget>, dt: number) {
  if (!(dt > 0 && dt < .25)) return false;
  b.seconds += dt;
  b.frames++;
  if (b.seconds < .75) return false;
  const fps = b.frames / b.seconds;
  b.cooldown = Math.max(0, b.cooldown - b.seconds);
  b.seconds = b.frames = 0;
  b.pressure = fps < 50 ? b.pressure + 1 : 0;
  b.headroom = fps > 57 ? b.headroom + 1 : 0;
  const old = b.dpr;
  if (b.pressure >= 2 && b.dpr > b.floor) {
    const next = b.dpr * (fps < 35 ? .8 : .9);
    b.dpr = next < b.floor + .025 ? b.floor : next;
    b.pressure = 0;
    b.cooldown = 9;
  } else if (!b.cooldown && b.headroom >= 6 && b.dpr < b.ceiling) {
    const next = b.dpr + .08;
    b.dpr = next > b.ceiling - .025 ? b.ceiling : next;
    b.headroom = 0;
  }
  return old !== b.dpr;
}
