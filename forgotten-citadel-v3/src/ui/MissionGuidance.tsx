import { useGame } from '../game/store';
import { guidanceCopy, guidanceStage } from '../mission/guidance';

export function MissionGuidance() {
  const mission = useGame(s => s.mission);
  const contact = useGame(s => s.unlocked.includes('contact'));
  const guidance = useGame(s => s.guidance);
  const active = useGame(s => s.level === 'MISSION' && s.state === 'EXPLORING' && !s.journalSection && !s.quickOpen && !s.traversal && s.placement === null);
  const stage = guidanceStage(mission, contact);
  if (!active || stage === 'done') return null;
  const tier = guidance.stage === stage ? guidance.tier : 0;
  const copy = guidanceCopy[stage];
  return <aside className="location-note mission-guidance" aria-label="Mission objective">
    <span className="eyebrow">{copy.title}</span>
    {tier > 0 && <p role="status">{copy.hints[tier - 1]}</p>}
    {tier < 2 && <button className="hint-request" onClick={() => useGame.getState().requestHint()}>{tier === 0 ? 'Need a hint?' : 'Show another hint'}</button>}
  </aside>;
}
