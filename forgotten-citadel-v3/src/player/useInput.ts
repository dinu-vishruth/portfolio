import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { FIRST_PERSON,THIRD_PERSON } from '../core/config';
import { runtime, clearInput } from '../game/runtime';
import { useGame } from '../game/store';

export function useInput() {
  const canvas = useThree(s => s.gl.domElement);
  useEffect(() => {
    const keys = new Set<string>();
    let dragging: number | null = null;
    let lastX = 0;
    let lastY = 0;
    const playing = () => useGame.getState().state === 'EXPLORING' && !useGame.getState().journalSection && !useGame.getState().quickOpen;
    const lookSettings=()=>useGame.getState().viewMode==='THIRD_PERSON'?THIRD_PERSON:FIRST_PERSON;
    const sync = () => {
      if (useGame.getState().placement !== null) { clearInput(); return; }
      runtime.input.x = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
      runtime.input.z = Number(keys.has('KeyS')) - Number(keys.has('KeyW'));
      runtime.input.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
      runtime.input.walk = keys.has('KeyC');
    };
    const clear = () => {
      keys.clear();
      clearInput();
      if (dragging !== null && canvas.hasPointerCapture(dragging)) canvas.releasePointerCapture(dragging);
      dragging = null;
      if (document.pointerLockElement === canvas) document.exitPointerLock();
    };
    const keydown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (useGame.getState().quickOpen) return;
      if (e.target instanceof HTMLElement && e.target.closest('button, input, select, textarea, a')) return;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyR', 'F3', 'Escape'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      if (e.code === 'Escape') { clear(); if (useGame.getState().journalSection) useGame.getState().closeJournal(); else useGame.getState().togglePause(); return; }
      if (e.code === 'F3') { useGame.getState().toggleDebug(); return; }
      if (!playing()) return;
      if (e.code === 'KeyR') { clear(); useGame.getState().restart(); return; }
      if (!['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'Space', 'ShiftLeft', 'ShiftRight'].includes(e.code)) return;
      keys.add(e.code);
      if (e.code === 'Space') runtime.input.jumpQueued = true;
      sync();
    };
    const keyup = (e: KeyboardEvent) => { keys.delete(e.code); sync(); };
    const down = (e: PointerEvent) => {
      if (!playing() || e.button !== 0) return;
      canvas.focus({ preventScroll: true });
      if (document.pointerLockElement === canvas) return;
      // Capture first: acquiring pointer lock invalidates pointer capture.
      try { canvas.setPointerCapture(e.pointerId); } catch { /* Uncaptured drag fallback. */ }
      dragging = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      if (e.pointerType === 'mouse') {
        try { canvas.requestPointerLock()?.catch(() => {}); } catch { /* Drag-look fallback. */ }
      }
    };
    const move = (e: PointerEvent) => {
      if (document.pointerLockElement === canvas || dragging !== e.pointerId || !playing()) return;
      const settings=lookSettings();
      runtime.look.yaw -= (e.clientX - lastX) * settings.sensitivity;
      runtime.look.pitch = Math.max(settings.minPitch, Math.min(settings.maxPitch, runtime.look.pitch + (e.clientY - lastY) * settings.sensitivity));
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const up = () => {
      if (dragging !== null && canvas.hasPointerCapture(dragging)) canvas.releasePointerCapture(dragging);
      dragging = null;
    };
    const wheel = (e: WheelEvent) => {
      if (!playing()) return;
      e.preventDefault();
      if(useGame.getState().viewMode==='THIRD_PERSON')runtime.look.distance=Math.max(THIRD_PERSON.minDistance,Math.min(THIRD_PERSON.maxDistance,runtime.look.distance+e.deltaY*.003));
    };
    const lockedMove = (e: MouseEvent) => {
      if (document.pointerLockElement !== canvas || !playing()) return;
      const settings=lookSettings();
      runtime.look.yaw -= e.movementX * settings.sensitivity;
      runtime.look.pitch = Math.max(settings.minPitch, Math.min(settings.maxPitch, runtime.look.pitch + e.movementY * settings.sensitivity));
    };
    const lockChanged = () => { if (!document.pointerLockElement && playing()) { clear(); useGame.getState().togglePause(); } };
    const blur = () => {
      clear();
      if (playing()) useGame.getState().togglePause();
    };
    const visibility = () => { if (document.hidden) blur(); };
    const unsubscribe = useGame.subscribe((state, previous) => {
      if(state.viewMode!==previous.viewMode){clear();runtime.camera.valid=false;runtime.look.pitch=state.viewMode==='THIRD_PERSON'?.18:0;}
      if (state.state !== previous.state || state.journalSection !== previous.journalSection || state.resetSerial !== previous.resetSerial || state.quickOpen !== previous.quickOpen) clear();
      // Keep look/pointer lock during placement, but discard every held key.
      if ((state.placement === null) !== (previous.placement === null)) { keys.clear(); clearInput(); }
      if (Boolean(state.traversal) !== Boolean(previous.traversal) ||
          (previous.traversal?.kind==='ready'&&state.traversal?.kind==='mount')) {
        keys.clear(); clearInput();
        if (playing()) canvas.focus({ preventScroll: true });
      }
      if (state.state === 'EXPLORING' && !state.journalSection && (state.state !== previous.state || state.journalSection !== previous.journalSection)) canvas.focus({ preventScroll: true });
    });
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'Citadel expedition. Click to capture the mouse, WASD to move, Space to jump, E to inspect, mouse wheel to adjust third-person camera distance, Escape to release the mouse.');
    document.addEventListener('mousemove', lockedMove);
    document.addEventListener('pointerlockchange', lockChanged);
    window.addEventListener('keydown', keydown);
    window.addEventListener('keyup', keyup);
    window.addEventListener('blur', blur);
    document.addEventListener('visibilitychange', visibility);
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', wheel, { passive: false });
    return () => {
      clear(); unsubscribe();
      document.removeEventListener('mousemove', lockedMove);
      document.removeEventListener('pointerlockchange', lockChanged);
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      window.removeEventListener('blur', blur);
      document.removeEventListener('visibilitychange', visibility);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('wheel', wheel);
    };
  }, [canvas]);
}
