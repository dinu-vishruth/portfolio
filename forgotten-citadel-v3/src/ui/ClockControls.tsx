import { useGame } from '../game/store';
import { clockSymbols } from '../portfolio/expedition';
import { Icon } from './Icons';
import { useState } from 'react';
import { clockClue } from '../mission/clock';

export function ClockControls() {
  const code=useGame(s=>s.clockAlignment),message=useGame(s=>s.clockMessage),solved=useGame(s=>s.clockSolved);
  const [hint,setHint]=useState(false);
  return <>
    <div className="cipher-dials" aria-label="Three brass cipher dials">{code.map((value,i)=><button key={i} disabled={solved} aria-label={`Dial ${i+1}: ${clockSymbols[value]}`} onClick={()=>useGame.getState().rotateClockDrum(i)}><Icon name={clockSymbols[value]} size={30}/><span>{clockSymbols[value]}</span></button>)}</div>
    <button className="primary" disabled={solved} onClick={()=>useGame.getState().submitClock()}>Turn the crank</button>
    <button className="text-button" disabled={solved} aria-expanded={hint} onClick={()=>setHint(!hint)}>Consider a hint</button>
    <p className="cipher-message" role="status">{message}</p>
    {hint&&!solved&&<p className="inscription">{clockClue.hint}</p>}
  </>;
}
