import { useGame } from '../game/store';
import { runtime } from '../game/runtime';

export function TraversalOverlay() {
  const kind = useGame(s => s.traversal?.kind ?? null);

  const level = useGame(s => s.level);
  const quick = useGame(s => s.quickOpen);
  const target = useGame(s => s.interactionTarget);
  const swingingForward = useGame(s => s.traversal?.kind === 'swing' && s.traversal.omega > 0 && s.traversal.angle>.52);
  if (level !== 'MISSION' || quick) return null;
  const near = target === 'climb' || target === 'rope' ? target : null;
  if (!kind) return near ? <button className="discovery-prompt traversal-grab" onClick={() => useGame.getState().interact(near)}><kbd>E</kbd><span>{near === 'climb' ? 'Grab the handholds' : 'Untie the rope'}<small>{near === 'climb' ? 'Climb to the rope ledge' : 'Free the knot on the pillar'}</small></span></button> : null;
  if(kind==='untie')return <div className="landmark-notice" role="status">Freeing the rope...</div>;
  if(kind==='ready')return <button className="discovery-prompt traversal-grab" onClick={()=>useGame.getState().grabTraversal()}><kbd>E</kbd><span>Swing across<small>Push off from the ledge</small></span></button>;
  const climbing = kind === 'climb' || kind === 'mantle';
  const farRoof = swingingForward;
  return <section className={`traversal-overlay ${farRoof ? 'release-ready' : ''}`} aria-label={climbing ? 'Climbing controls' : 'Rope swing controls'}>
    <p className="eyebrow">{climbing ? 'THE HIGH ROUTE' : farRoof ? 'OVER THE FAR ROOF' : 'ROOFTOP ROPE SWING'}</p>
    <h2>{climbing ? 'Find your next hold.' : farRoof ? 'Release onto the rooftop.' : 'Build your momentum.'}</h2>
    <p>{climbing ? 'W / S climb · A / D shimmy · keep climbing to pull over the ledge' : 'Hold W to pump · S to brake · Space to release · R to recover'}</p>
    <div className="traversal-actions">
      <button onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); runtime.input.z = -1; }} onPointerUp={() => { runtime.input.z = 0; }} onPointerCancel={() => { runtime.input.z = 0; }} onLostPointerCapture={() => { runtime.input.z = 0; }}>{climbing ? 'Climb up' : 'Pump swing'}</button>
      <button onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); runtime.input.z = 1; }} onPointerUp={() => { runtime.input.z = 0; }} onPointerCancel={() => { runtime.input.z = 0; }} onLostPointerCapture={() => { runtime.input.z = 0; }}>{climbing ? 'Climb down' : 'Brake'}</button>
      <button className={farRoof ? 'primary' : ''} onClick={() => { runtime.input.jumpQueued = true; }}>{climbing ? 'Pull up / jump off' : 'Release rope'}<kbd>Space</kbd></button>
    </div>
  </section>;
}
