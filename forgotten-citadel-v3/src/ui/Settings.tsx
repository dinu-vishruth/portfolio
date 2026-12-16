import { useGame } from '../game/store';
import { THIRD_PERSON,type QUALITY } from '../core/config';
import { runtime } from '../game/runtime';

export function Settings() {
  const quality = useGame(s => s.quality);
  const reduced = useGame(s => s.reducedMotion);
  const sound = useGame(s => s.soundEnabled);
  const view = useGame(s=>s.viewMode);
  return <div className="settings">
    <label>Graphics
      <select value={quality} onChange={e => useGame.getState().setQuality(e.target.value as keyof typeof QUALITY)}>
        <option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option>
      </select>
    </label>
    <label>Camera<select aria-label="Camera view" value={view} onChange={e=>useGame.setState({viewMode:e.target.value as 'THIRD_PERSON'|'FIRST_PERSON'})}><option value="THIRD_PERSON">Third person</option><option value="FIRST_PERSON">First person</option></select></label>
    {view==='THIRD_PERSON'&&<label>Camera distance<input aria-label="Camera distance" type="range" min={THIRD_PERSON.minDistance} max={THIRD_PERSON.maxDistance} step=".05" defaultValue={runtime.look.distance} onChange={e=>{runtime.look.distance=Number(e.target.value);}}/></label>}
    <label className="check"><input type="checkbox" checked={reduced} onChange={e => useGame.getState().setReducedMotion(e.target.checked)} />Reduced camera motion</label>
    <button aria-pressed={sound} onClick={() => useGame.setState({ soundEnabled: !sound })}>Sound {sound ? 'on' : 'off'}</button>
  </div>;
}
