import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGame } from './store';
import { runtime } from './runtime';

// Original synthesized ambience and foley. No downloaded game audio.
export function ExpeditionAudio() {
  const enabled = useGame(s => s.soundEnabled);
  const audio = useRef<{ ctx: AudioContext; master: GainNode; noise: AudioBuffer } | null>(null);
  const travel = useRef(0);
  const previousGrounded = useRef(true);
  const previousGate = useRef(false);
  const previousPlank = useRef(useGame.getState().mission.plankPlaced);
  const previousMechanism = useRef(useGame.getState().mechanism.elapsed);
  useEffect(() => {
    if (!enabled || !window.AudioContext) return;
    const ctx = new AudioContext();
    previousGate.current = useGame.getState().unlocked.includes('projects');
    previousGrounded.current = runtime.player.grounded;
    previousPlank.current = useGame.getState().mission.plankPlaced;
    previousMechanism.current = useGame.getState().mechanism.elapsed;
    const master = ctx.createGain(); master.gain.value = .26; master.connect(ctx.destination);
    const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = noise.getChannelData(0);
    let seed = 4821, previous = 0;
    for (let i = 0; i < data.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      previous = .97 * previous + .03 * ((seed / 4294967296) * 2 - 1);
      data[i] = previous * 3;
    }
    const surf = ctx.createBufferSource(); surf.buffer = noise; surf.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 700;
    const gain = ctx.createGain(); gain.gain.value = .1;
    surf.connect(filter).connect(gain).connect(master); surf.start();
    const tide = ctx.createOscillator(); tide.frequency.value = .12;
    const swell = ctx.createGain(); swell.gain.value = .045;
    tide.connect(swell).connect(gain.gain); tide.start();
    const wind = ctx.createBufferSource(); wind.buffer = noise; wind.loop = true;
    const windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 1800; windFilter.Q.value = .35;
    const windGain = ctx.createGain(); windGain.gain.value = .035;
    wind.connect(windFilter).connect(windGain).connect(master); wind.start();
    audio.current = { ctx, master, noise };
    void ctx.resume().catch(() => {});
    return () => { audio.current = null; surf.stop(); wind.stop(); tide.stop(); void ctx.close(); };
  }, [enabled]);
  useFrame((_, rawDt) => {
    const engine = audio.current;
    if (!engine) return;
    const game = useGame.getState();
    const active = game.state === 'EXPLORING' && !game.journalSection && !game.quickOpen;
    engine.master.gain.setTargetAtTime(game.state === 'PAUSED' || game.quickOpen ? .06 : .26, engine.ctx.currentTime, .1);
    const p = runtime.player;
    const thud = (metal = false, landing = false) => {
      const { ctx, master, noise } = engine;
      if (ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const source = ctx.createBufferSource(); source.buffer = noise;
      const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = metal ? 2200 : p.position.z < -25 && p.position.z > -33 ? 360 : 900;
      const gain = ctx.createGain(); gain.gain.setValueAtTime(landing ? .65 : .3, now); gain.gain.exponentialRampToValueAtTime(.001, now + .16);
      source.connect(filter).connect(gain).connect(master); source.start(now); source.stop(now + .18);
      source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
    };
    if (active && p.grounded && p.speed > .2) {
      travel.current += p.speed * Math.min(rawDt, .05);
      if (travel.current > (p.speed > 4 ? 1.5 : 1.15)) { travel.current = 0; thud(); }
    } else travel.current = 0;
    if (active && p.grounded && !previousGrounded.current) thud(false, true);
    if (active && game.mission.plankPlaced && !previousPlank.current) thud(false, true);
    previousPlank.current = game.mission.plankPlaced;
    previousGrounded.current = p.grounded;
    const gate = game.unlocked.includes('projects');
    if (gate && !previousGate.current) thud(true, true);
    previousGate.current = gate;
    const elapsed=game.mechanism.elapsed;
    if(active&&elapsed>=2&&previousMechanism.current<2&&engine.ctx.state==='running') {
      const {ctx,master}=engine,now=ctx.currentTime;
      for(const [hz,gainValue] of [[330,.13],[661,.06],[925,.025]]) {
        const oscillator=ctx.createOscillator(),gain=ctx.createGain();oscillator.frequency.value=hz;
        gain.gain.setValueAtTime(gainValue,now);gain.gain.exponentialRampToValueAtTime(.001,now+1.5);
        oscillator.connect(gain).connect(master);oscillator.start(now);oscillator.stop(now+1.6);
        oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};
      }
    }
    previousMechanism.current=elapsed;
  });
  return null;
}
