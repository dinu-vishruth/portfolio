import { useRef, useState } from 'react';
import { runtime } from '../game/runtime';
import { useGame } from '../game/store';

export function TouchControls() {
  const origin = useRef({ x: 0, y: 0 });
  const [stick, setStick] = useState({ x: 0, y: 0 });
  const carrying=useGame(s=>s.level==='MISSION'&&s.mission.timberCollected&&!s.mission.plankPlaced);
  const [precision,setPrecision]=useState(false);
  const release=()=>{runtime.input.precisionTouch=false;setPrecision(false);};
  const reset = () => { runtime.input.x = 0; runtime.input.z = 0; setStick({ x: 0, y: 0 }); };
  return <div className="touch-controls">
    <div className="touch-stick" role="group" aria-label="Touch movement" onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); const rect = event.currentTarget.getBoundingClientRect(); origin.current = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }; }} onPointerMove={event => {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
      const dx = event.clientX - origin.current.x, dy = event.clientY - origin.current.y;
      const scale = Math.max(1, Math.hypot(dx, dy) / 38);
      const x = dx / scale, y = dy / scale;
      runtime.input.x = x / 38; runtime.input.z = y / 38; setStick({ x, y });
    }} onPointerUp={reset} onPointerCancel={reset} onLostPointerCapture={reset}><span style={{ transform: `translate(${stick.x}px, ${stick.y}px)` }} /></div>
    <button className={`touch-jump${carrying?' touch-carry':''}`} aria-pressed={carrying?precision:undefined}
      onPointerDown={e => {if(carrying){e.currentTarget.setPointerCapture(e.pointerId);runtime.input.precisionTouch=true;setPrecision(true);}else runtime.input.jumpQueued = true;}}
      onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>{carrying?'Sidestep':'Jump'}</button>
  </div>;
}
