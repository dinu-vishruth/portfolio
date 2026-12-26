import { useEffect, useRef, useState } from 'react';
import { useGame } from '../game/store';
import { portfolio } from '../portfolio/content';
import { chapterNames, discoveries } from '../portfolio/discoveries';
import { Settings } from './Settings';
import { ContactLinks, FieldJournal } from './FieldJournal';
import { Icon } from './Icons';
import { TouchControls } from './TouchControls';
import { clearInput, runtime,interactionView } from '../game/runtime';
import { QuickPortfolio } from './QuickPortfolio';
import { PortfolioName } from './PortfolioName';
import { missionBrief } from '../mission/brief';
import { interactionTarget } from '../mission/interactions';
import { TraversalOverlay } from './TraversalOverlay';
import { MissionGuidance } from './MissionGuidance';
import { ARTIFACTS } from '../world/workshopLayout';
import { clockSymbols } from '../portfolio/expedition';
import { nearPlank } from '../mission/progress';

function Arrival() {
  return <main className="arrival">
    <p className="eyebrow">AI ENGINEERING · AN EXPLORABLE PORTFOLIO</p>
    <h1><PortfolioName /></h1>
    <p className="profession">{portfolio.title}</p><div className="gold-rule" />
    <p className="arrival-intro">{portfolio.introduction}</p>
    <p className="arrival-expedition">{missionBrief.game} · {missionBrief.title}<br />Follow the harbor, wake the clock, discover the workshop.</p>
    <p className="inspiration-credit">Inspired by Uncharted · An original third-person expedition</p>
    <div className="arrival-actions">
      <button className="primary" onClick={() => useGame.getState().start()}>Start mission</button>
      <button className="story-link" onClick={() => useGame.getState().openQuick()}><Icon name="book" size={19} />Quick portfolio</button>
    </div>
  </main>;
}

export function PauseMenu() {
  const dialog = useRef<HTMLDialogElement>(null);
  const needsPlank = useGame(s => s.level === 'MISSION' && s.mission.timberCollected && !s.mission.plankPlaced && nearPlank(runtime.player.position));
  const opening=useGame(s=>s.clockSolved&&!s.mechanism.opened);
  useEffect(() => { dialog.current?.showModal(); const element = dialog.current; return () => {
    element?.close(); requestAnimationFrame(() => { if (useGame.getState().state === 'EXPLORING' && !useGame.getState().journalSection) document.querySelector('canvas')?.focus({ preventScroll: true }); });
  }; }, []);
  return <dialog ref={dialog} className="pause-panel" aria-labelledby="pause-title" onCancel={e => { e.preventDefault(); useGame.getState().togglePause(); }}>
    <p className="eyebrow">AT YOUR OWN PACE</p><h2 id="pause-title">Take a moment.</h2><p>The coast will still be here.</p>
    <button autoFocus className="primary" onClick={() => useGame.getState().togglePause()}>Continue exploring</button>
    <button onClick={() => { useGame.getState().togglePause(); useGame.getState().openJournal('about'); }}>Open field journal</button>
    <button onClick={() => useGame.getState().openQuick()}>Quick portfolio</button>
    <button onClick={() => useGame.getState().restart()}>Return to last landmark</button>
    {needsPlank && <button onClick={() => { useGame.getState().finishPlank(true); useGame.getState().togglePause(); }}>Place the stair plank for me</button>}
    {opening&&<button onClick={()=>{useGame.getState().skipMechanism();useGame.getState().togglePause();}}>Finish opening the passage</button>}
    <details className="expedition-options"><summary>Start a new expedition</summary><p>This clears your discovered pages and returns to the harbor.</p><button onClick={() => useGame.getState().replay()}>Reset discoveries and restart</button></details>
    <Settings />
    <details className="technical-options"><summary>Technical options</summary><button onClick={() => { useGame.getState().toggleDebug(); useGame.getState().togglePause(); }}>Toggle diagnostics</button><button onClick={() => useGame.getState().start('LAB')}>Open movement lab</button><button onClick={() => useGame.getState().start('MISSION')}>Return to harbor</button></details>
  </dialog>;
}

function Diagnostics() {
  const debug = useGame(s => s.debug);
  const respawns = useGame(s => s.respawns);
  const gameState = useGame(s => s.state);
  const interaction = useGame(s => s.interactionDebug);
  return <aside className="debug" aria-label="Gameplay diagnostics"><div className="debug-title">DIAGNOSTICS <span>F3</span></div><dl>
    <div><dt>Look yaw</dt><dd data-testid="look-yaw">{runtime.look.yaw.toFixed(3)}</dd></div>
    <div><dt>Look pitch</dt><dd data-testid="look-pitch">{runtime.look.pitch.toFixed(3)}</dd></div>
    <div><dt>Facing yaw</dt><dd data-testid="body-yaw">{runtime.player.yaw.toFixed(3)}</dd></div>
    <div><dt>Precision input</dt><dd data-testid="precision-input">{runtime.input.walk||runtime.input.precisionTouch?'ON':'OFF'}</dd></div>
    <div><dt>Camera view</dt><dd data-testid="camera-mode">{useGame.getState().viewMode}</dd></div>
    <div><dt>Camera position</dt><dd data-testid="camera-position">{runtime.camera.eye.x.toFixed(3)}, {runtime.camera.eye.y.toFixed(3)}, {runtime.camera.eye.z.toFixed(3)}</dd></div>
    <div><dt>Camera distance</dt><dd data-testid="camera-distance">{debug.cameraDistance.toFixed(3)}</dd></div>
    <div><dt>Character ready</dt><dd data-testid="character-ready">{runtime.character.ready?'YES':'NO'}</dd></div>
    <div><dt>Character pose</dt><dd data-testid="character-pose">{runtime.character.pose}</dd></div>
    <div><dt>Gate angle</dt><dd data-testid="gate-angle">{debug.gateAngle.toFixed(3)}</dd></div>
    <div><dt>Mechanism time</dt><dd data-testid="mechanism-time">{debug.mechanismTime.toFixed(3)}</dd></div>
    <div><dt>App state</dt><dd>{gameState}</dd></div><div><dt>Render FPS</dt><dd>{debug.fps.toFixed(0)}</dd></div><div><dt>Position</dt><dd data-testid="position">{debug.position.x.toFixed(2)}, {debug.position.y.toFixed(2)}, {debug.position.z.toFixed(2)}</dd></div>
    <div><dt>Grounded</dt><dd>{debug.grounded ? 'YES' : 'NO'}</dd></div><div><dt>Movement</dt><dd>{debug.movement}</dd></div><div><dt>Speed</dt><dd>{debug.speed.toFixed(2)} m/s</dd></div><div><dt>Eye offset</dt><dd>{debug.cameraDistance.toFixed(2)} m</dd></div><div><dt>Eye elevation</dt><dd data-testid="eye-elevation">{debug.eyeY.toFixed(3)}</dd></div><div><dt>Draws / triangles</dt><dd>{debug.calls} / {debug.triangles.toLocaleString()}</dd></div><div><dt>Recoveries</dt><dd>{respawns}</dd></div></dl><span className="debug-foot" data-testid="interaction">{interaction}</span></aside>;
}

function LandmarkNotice({ checkpoint }: { checkpoint: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (checkpoint === 'arrival' || checkpoint === 'courtyard') { setVisible(false); return; }
    setVisible(true); const timer = window.setTimeout(() => setVisible(false), 4000); return () => window.clearTimeout(timer);
  }, [checkpoint]);
  return visible ? <div className="landmark-notice" role="status"><Icon name="compass" size={20} /><span>{chapterNames[checkpoint as keyof typeof chapterNames] ?? 'Landmark reached'}<small>Your place is saved</small></span></div> : null;
}

export function Interface() {
  const state = useGame(s => s.state);
  const section = useGame(s => s.journalSection);
  const cp = useGame(s => s.checkpoint);
  const debugVisible = useGame(s => s.debugVisible);
  const sceneReady = useGame(s => s.sceneReady);
  const unlocked = useGame(s => s.unlocked);
  const sound = useGame(s => s.soundEnabled);
  const journalRead = useGame(s => s.mission.journalRead);
  const carryingTimber=useGame(s=>s.mission.timberCollected&&!s.mission.plankPlaced);
  const carryBlocked=useGame(s=>!!s.debug.carryBlocked);
  const timberMessage=useGame(s=>s.timberMessage);
  const placing = useGame(s => s.placement !== null);
  const traversing = useGame(s => Boolean(s.traversal));
  const target = useGame(s => s.interactionTarget);
  const alignment=useGame(s=>s.clockAlignment);
  const opening=useGame(s=>s.clockSolved&&!s.mechanism.opened);
  const seconds=useGame(s=>Math.floor(s.mechanism.elapsed));
  const workshop=useGame(s=>s.mission.workshopEntered);
  const clockMessage=useGame(s=>s.clockMessage);
  const artifact=ARTIFACTS.find(a=>a.id===target);
  const specialLabel=target?.startsWith('clock-drum-')?`Rotate drum ${Number(target.slice(-1))+1}: ${clockSymbols[alignment[Number(target.slice(-1))]]}`:target==='clock-crank'?'Turn the crank':artifact?`Inspect ${portfolio.projects[artifact.index].name}`:null;
  const quickOpen=useGame(s=>s.quickOpen);
  const crankAvailable=useGame(s=>s.mission.skillsRead&&!s.clockSolved);
  const plankNearby = target === 'plank';
  const discovery = discoveries.find(d => d.id === target);
  const arrival = state === 'MENU';
  // A restored checkpoint is a resume destination while the menu is open.
  const summit = (state === 'EXPLORING' || state === 'COMPLETED')
    && cp === 'summit' && unlocked.includes('contact') && !section && !quickOpen;
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || !['KeyQ', 'KeyJ', 'KeyE', 'KeyF'].includes(event.code) || (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable="true"]'))) return;
      const game = useGame.getState();
      if (event.code === 'KeyQ') { event.preventDefault(); if (game.quickOpen) game.closeQuick(); else game.openQuick(); return; }
      if (game.quickOpen) return;
      if(event.code==='KeyF'){
        if(game.journalSection==='projects'){event.preventDefault();game.submitClock();}
        else if(!game.journalSection){event.preventDefault();game.turnNearbyCrank();}
        return;
      }
      if (event.code === 'KeyE') {
        if(game.traversal?.kind==='ready'){event.preventDefault();game.grabTraversal();return;}
        const target = interactionTarget(runtime.player.position, runtime.player.grounded, game, interactionView(), runtime.interactionVisible);
        useGame.setState({ interactionDebug: `${game.state}/${game.level}: ${target ?? 'out of range'} @ ${runtime.player.position.x.toFixed(1)},${runtime.player.position.y.toFixed(1)},${runtime.player.position.z.toFixed(1)}` });
        if (!target) return;
        event.preventDefault(); clearInput();
        game.interact(target);
        return;
      }
      event.preventDefault();
      if (game.journalSection) game.closeJournal();
      else if (game.state !== 'PAUSED' && game.state !== 'RESPAWNING') game.openJournal('about');
    };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, []);
  return <>
    <div className={`scene-shade ${arrival ? 'at-arrival' : ''} ${summit ? 'at-summit' : ''}`} aria-hidden="true" />
    <header className="experience-header"><div className="brand"><Icon name="compass" size={23} /><span>THE FORGOTTEN CITADEL{!arrival && <small>{chapterNames[cp as keyof typeof chapterNames] ?? 'Movement lab'}</small>}</span></div>
      <div className="header-actions"><button className="quick-access" aria-label="Open quick portfolio" onClick={() => useGame.getState().openQuick()}><Icon name="code" size={16} /><span>Quick portfolio</span><kbd>Q</kbd></button><button className="sound-toggle" aria-pressed={sound} onClick={() => useGame.setState({ soundEnabled: !sound })}>Sound {sound ? 'on' : 'off'}</button><button aria-label="Open field journal" onClick={() => useGame.getState().openJournal('about')}><Icon name="book" size={18} /><span>Field journal</span><kbd>J</kbd></button>{!arrival && <button className="icon-button" aria-label="Settings and pause" onClick={() => useGame.getState().togglePause()}><Icon name="settings" size={20} /></button>}</div>
    </header>
    {arrival && !section && <Arrival />}
    {summit && <section className="summit-contact"><p className="eyebrow">THE SUMMIT · A NEW PERSPECTIVE</p><h2><PortfolioName /></h2><p className="profession">AI Engineer</p><div className="gold-rule" /><h3>Let’s build something together.</h3><p>Every discovery begins with curiosity.</p><ContactLinks compact /></section>}
    <MissionGuidance />
    {!arrival && !section && state === 'EXPLORING' && plankNearby && !placing && <button className="discovery-prompt" onClick={() => useGame.getState().interact('plank')}><kbd>E</kbd><span>Set the timber across<small>The damaged stair</small></span><Icon name="compass" size={22} /></button>}
    {!arrival&&!section&&state==='EXPLORING'&&target==='timber'&&<button className="discovery-prompt" onClick={()=>useGame.getState().interact('timber')} disabled={!journalRead}><kbd>E</kbd><span>{journalRead?'Take the timber':'Read the harbor journal first'}<small>{timberMessage||'Harbor supplies'}</small></span><Icon name="compass" size={22}/></button>}
    {carryingTimber&&!arrival&&!section&&state==='EXPLORING'&&!placing&&<div className="carry-status" role="status">{carryBlocked?'Timber blocked · Back up and turn. Hold C to sidestep.':'Carrying timber · Hold C to sidestep'}</div>}
    {placing && !section && state === 'EXPLORING' && <div className="landmark-notice" role="status">Settling the timber into its supports…</div>}
    {!summit && !section && state === 'EXPLORING' && <div className={`aim-reticle ${discovery||specialLabel||target==='timber'||plankNearby ? 'can-inspect' : ''}`} aria-hidden="true" />}
    {specialLabel&&!section&&state==='EXPLORING'&&!traversing&&<button className="discovery-prompt" onClick={()=>useGame.getState().interact(target)}><kbd>E</kbd><span>{specialLabel}<small>{artifact?'The hidden workshop':target==='clock-crank'?'Test your alignment':'Read the inscription for a clue'}</small></span><Icon name="settings" size={22}/></button>}
    {crankAvailable&&state==='EXPLORING'&&!section&&!traversing&&!quickOpen&&(target?.startsWith('clock-drum-')||target==='projects')&&
      <button className="crank-action" onClick={()=>useGame.getState().turnNearbyCrank()}><kbd>F</kbd> Turn the crank</button>}
    {clockMessage&&!section&&state==='EXPLORING'&&!opening&&!workshop&&<div className="clock-feedback" role="status">{clockMessage}</div>}
    {opening&&!section&&state==='EXPLORING'&&<section className="mechanism-reveal" aria-label="Mechanism opening"><p className="eyebrow">THE MECHANISM WAKES</p><p>The hidden workshop is opening.</p><progress value={seconds} max={8} aria-label="Door opening progress"/><button onClick={()=>useGame.getState().skipMechanism()}>Skip opening</button></section>}
    {workshop&&cp==='chamber'&&!section&&!opening&&state==='EXPLORING'&&<div className="workshop-caption"><span className="eyebrow">THE HIDDEN WORKSHOP</span><p>Three ideas, made tangible. Inspect any artifact, or take the stairs on the right to the coast.</p></div>}
    {!arrival && !section && discovery && !summit && !traversing && <button className="discovery-prompt" onClick={() => useGame.getState().interact(discovery.id)}><kbd>E</kbd><span>{discovery.label}<small>{discovery.place}</small></span><Icon name={unlocked.includes(discovery.id) ? 'book' : 'compass'} size={22} /></button>}
    {!arrival && !section && state === 'EXPLORING' && <TraversalOverlay />}
    {!section && <footer className="experience-footer"><div className="desktop-controls"><span><kbd>W A S D</kbd> Move</span><span><Icon name="compass" size={16} />Click to look · Esc to release</span><span><kbd>Space</kbd> Jump</span><span><kbd>J</kbd> Field journal</span></div><span className="inspiration-credit">Inspired by Uncharted</span></footer>}
    {!arrival && !section && cp !== 'summit' && <LandmarkNotice checkpoint={cp} />}
    {debugVisible && !section && <Diagnostics />}
    {!arrival && !section && state === 'EXPLORING' && <TouchControls />}
    {(state === 'LOADING' || (arrival && !sceneReady)) && <div className="scene-loading" role="status"><span className="loading-orbit" /><span>{sceneReady ? 'Starting mission…' : 'Preparing the coast…'}</span></div>}
    {state === 'RESPAWNING' && <div className="respawning" role="status">Back to familiar ground…</div>}
    {state === 'PAUSED' && <PauseMenu />}
    <FieldJournal />
    <QuickPortfolio />
  </>;
}
