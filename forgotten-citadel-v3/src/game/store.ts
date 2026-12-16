import { create } from 'zustand';
import type { QUALITY, Vec3, MovementState } from '../core/config';
import type { Level } from '../checkpoints/checkpoints';
import type { JournalSection } from '../portfolio/discoveries';
import { nearbyDiscovery } from '../portfolio/discoveries.ts';
import { chapters, clockSolution, restoreDiscoveries, saveDiscoveries } from '../portfolio/expedition.ts';
import { runtime,interactionView,presentInteraction } from './runtime.ts';
import { freshMission, restoreMission, saveMission, nearPlank, nearTimber, onFarRoof, placementTick, PLACEMENT_SECONDS, type MissionFacts } from '../mission/progress.ts';
import { missionCheckpoints } from '../world/mission.ts';
import { nearbyTraversal, type Traversal } from '../player/traversal.ts';
import { interactionTarget,interactionAim, type InteractionTarget } from '../mission/interactions.ts';
import { guidanceStage, type Guidance } from '../mission/guidance.ts';
import { advanceMechanism, freshMechanism, type ClockCode, type Mechanism } from '../mission/mechanism.ts';
import { ARTIFACTS, CLOCK_CRANK, inWorkshop } from '../world/workshopLayout.ts';
import { nearClockStation } from '../mission/clock.ts';

const restoredMission = restoreMission();
const restoredPages = restoreDiscoveries();
// Repair a missing page cache from validated world events; legacy pages alone
// still cannot synthesize a physical repair or a solve in the opposite direction.
for (const [section, completed] of [
  ['about', restoredMission.journalRead],
  ['skills', restoredMission.skillsRead],
  ['projects', restoredMission.clockSolved],
  ['contact', restoredMission.clockSolved && restoredMission.checkpoint === 'summit'],
] as const) {
  if (completed && !restoredPages.includes(section)) restoredPages.push(section);
}

export type GameState = 'MENU' | 'LOADING' | 'EXPLORING' | 'PAUSED' | 'RESPAWNING' | 'COMPLETED';
export type DebugSnapshot = {
  position: Vec3;
  grounded: boolean;
  movement: MovementState;
  speed: number;
  fps: number;
  calls: number;
  triangles: number;
  cameraDistance: number;
  eyeY: number;
  gateAngle: number;
  mechanismTime: number;
  carryBlocked?:boolean;
};

interface GameStore {
  viewMode:'THIRD_PERSON'|'FIRST_PERSON';
  ropeFlight: boolean;
  markRopeRelease: () => void;
  finishRopeLanding: () => boolean;
  takeTimber: () => boolean;
  timberMessage:string;
  clockAlignment: ClockCode;
  clockAttempts: number;
  clockMessage: string;
  mechanism: Mechanism;
  selectedProject: number;
  rotateClockDrum: (index: number) => boolean;
  submitClock: (assisted?: boolean) => boolean;
  turnNearbyCrank: () => boolean;
  tickMechanism: (dt: number) => void;
  skipMechanism: () => boolean;
  enterWorkshop: () => boolean;
  inspectArtifact: (index: number) => boolean;
  guidance: Guidance;
  guidanceSerial: number;
  requestHint: () => void;
  traversal: Traversal | null;
  grabTraversal: () => boolean;
  mission: MissionFacts;
  placement: number | null;
  placePlank: () => boolean;
  finishPlank: (assisted?: boolean) => boolean;
  tickPlacement: (dt: number) => void;
  state: GameState;
  level: Level;
  sceneReady: boolean;
  journalSection: JournalSection | null;
  quickOpen: boolean;
  openQuick: () => void;
  closeQuick: () => void;
  visited: JournalSection[];
  unlocked: JournalSection[];
  clockSolved: boolean;
  discover: (section: JournalSection) => boolean;
  solveClock: (code: number[]) => boolean;
  interactionDebug: string;
  interactionTarget: InteractionTarget;
  interact: (expected?: InteractionTarget) => boolean;
  openJournal: (section?: JournalSection) => void;
  closeJournal: () => void;
  quality: keyof typeof QUALITY;
  reducedMotion: boolean;
  soundEnabled: boolean;
  debugVisible: boolean;
  checkpoint: string;
  respawns: number;
  resetSerial: number;
  debug: DebugSnapshot;
  start: (level?: Level) => void;
  menu: () => void;
  complete: () => void;
  replay: () => void;
  ready: () => void;
  togglePause: () => void;
  restart: () => void;
  onRespawn: () => void;
  setCheckpoint: (id: string) => void;
  setQuality: (quality: keyof typeof QUALITY) => void;
  setReducedMotion: (value: boolean) => void;
  toggleDebug: () => void;
  report: (debug: DebugSnapshot) => void;
}

export const useGame = create<GameStore>((set, get) => {
  const acceptClock = (code: number[], assisted: boolean): boolean => {
    const s = get();
    if (s.clockSolved || s.quickOpen || s.traversal || s.placement !== null || (s.journalSection && s.journalSection !== 'projects') || s.state !== 'EXPLORING' || s.level !== 'MISSION' || !nearClockStation(runtime.player.position) || !s.mission.skillsRead) return false;
    if(!s.mission.ropeCrossed){
      set({clockMessage:'The rooftop crossing was not recorded. Press R to return to the checkpoint and land on the far roof using the rope.'});
      return false;
    }
    presentInteraction('crank',CLOCK_CRANK);
    if (!assisted && (code.length !== 3 || !code.every((v, i) => v === clockSolution[i]))) {
      set({ clockAttempts: s.clockAttempts + 1, clockMessage: 'The latch holds. Compare the symbols with the inscription.' }); return false;
    }
    const mission = { ...s.mission, clockSolved: true, clockAssisted: assisted };
    const unlocked = s.unlocked.includes('projects') ? s.unlocked : [...s.unlocked, 'projects' as const];
    saveMission(mission); saveDiscoveries(unlocked);
    set({ mission, unlocked, journalSection:null, clockSolved: true, clockAlignment: [...clockSolution] as ClockCode, mechanism: freshMechanism(), clockMessage: assisted ? 'The mechanism is opening with assistance.' : 'The alignment is true. The workshop is opening.' });
    return true;
  };
  return ({
  viewMode:'THIRD_PERSON',
  ropeFlight:false,
  markRopeRelease:()=>{
    const s=get(),t=s.traversal;
    // Any intentional swing release can be valid, including the return arc.
    // The actual grounded destination decides whether the crossing succeeded.
    if(s.state==='EXPLORING'&&s.level==='MISSION'&&!s.quickOpen&&!s.journalSection&&t?.kind==='swing')set({ropeFlight:true});
  },
  finishRopeLanding:()=>{
    const s=get();
    if(!s.ropeFlight||!runtime.player.grounded||s.level!=='MISSION'||s.state!=='EXPLORING'||s.quickOpen||s.journalSection||s.traversal)return false;
    set({ropeFlight:false});
    if(!s.mission.skillsRead||s.mission.ropeCrossed||!onFarRoof(runtime.player.position))return false;
    const mission={...s.mission,ropeCrossed:true};saveMission(mission);set({mission});return true;
  },
  takeTimber:()=>{
    const s=get();
    if(s.state!=='EXPLORING'||s.level!=='MISSION'||s.quickOpen||s.journalSection||s.traversal||s.placement!==null||!runtime.player.grounded||!s.mission.journalRead||s.mission.timberCollected||s.mission.plankPlaced||!nearTimber(runtime.player.position))return false;
    if(runtime.carry.canLift&&!runtime.carry.canLift()){set({timberMessage:'Step back or turn to make room to lift it.'});return false;}
    const mission={...s.mission,timberCollected:true};saveMission(mission);set({mission,timberMessage:''});return true;
  },
  timberMessage:'',
  clockAlignment: restoredMission.clockSolved ? [...clockSolution] as ClockCode : [0, 0, 0],
  clockAttempts: 0,
  clockMessage: '',
  mechanism: freshMechanism(restoredMission.clockSolved),
  selectedProject: 0,
  rotateClockDrum: index => {
    const s = get();
    if (!Number.isInteger(index) || index < 0 || index > 2 || s.clockSolved || !s.mission.skillsRead || s.state !== 'EXPLORING' || s.level !== 'MISSION' || s.quickOpen || s.traversal || s.placement !== null || (s.journalSection && s.journalSection !== 'projects') || !nearClockStation(runtime.player.position)) return false;
    const code = [...s.clockAlignment] as ClockCode; code[index] = (code[index] + 1) % 3;
    set({ clockAlignment: code, clockMessage: '' }); return true;
  },
  turnNearbyCrank: () => {
    const s=get();
    // Re-check the visible station at activation. F always tests the current
    // settings, even when a drum is closer to the reticle than the handle.
    const target=interactionTarget(runtime.player.position,runtime.player.grounded,s,interactionView(),runtime.interactionVisible);
    if(!target?.startsWith('clock-')&&target!=='projects')return false;
    return s.submitClock();
  },
  submitClock: (assisted = false) => acceptClock(get().clockAlignment, assisted),
  tickMechanism: dt => {
    const s = get(), active = s.state === 'EXPLORING' && !s.quickOpen && !s.journalSection;
    const mechanism = advanceMechanism(s.mechanism, s.clockSolved, active, s.reducedMotion, dt);
    if (mechanism !== s.mechanism) set({ mechanism, ...(mechanism.opened&&!s.mechanism.opened?{clockMessage:'The passage is clear. Enter the workshop.'}:{}) });
  },
  skipMechanism: () => {
    const s = get(); if (!s.clockSolved || s.mechanism.opened || s.quickOpen || !['EXPLORING', 'PAUSED'].includes(s.state)) return false;
    set({ mechanism: freshMechanism(true), clockMessage:'The passage is clear. Enter the workshop.' }); return true;
  },
  enterWorkshop: () => {
    const s = get();
    if (s.mission.workshopEntered || !s.clockSolved || !s.mechanism.opened || s.level !== 'MISSION' || s.state !== 'EXPLORING' || s.quickOpen || s.journalSection || !inWorkshop(runtime.player.position)) return false;
    const mission = { ...s.mission, workshopEntered: true }; saveMission(mission); set({ mission }); return true;
  },
  inspectArtifact: index => {
    const s = get(), item = ARTIFACTS[index];
    if (!item || s.level !== 'MISSION' || !s.mission.workshopEntered || !s.clockSolved || !s.mechanism.opened || s.quickOpen || s.journalSection || s.state !== 'EXPLORING' || Math.abs(runtime.player.position.y - 4.905) > .6 || Math.hypot(runtime.player.position.x - item.position.x, runtime.player.position.z - item.position.z) > 2.8) return false;
    set({ selectedProject: index }); get().openJournal('projects'); return true;
  },
  guidance: { stage: 'journal', tier: 0 },
  guidanceSerial: 0,
  requestHint: () => {
    const s = get();
    if (s.level !== 'MISSION' || s.state !== 'EXPLORING' || s.journalSection || s.quickOpen || s.traversal || s.placement !== null) return;
    const stage = guidanceStage(s.mission, s.unlocked.includes('contact'));
    if (stage === 'done') return;
    set({ guidance: { stage, tier: Math.min(2, (s.guidance.stage === stage ? s.guidance.tier : 0) + 1) } });
  },
  traversal: null,
  grabTraversal: () => {
    const s = get();
    if (s.state !== 'EXPLORING' || s.level !== 'MISSION' || s.quickOpen || s.journalSection || s.placement !== null) return false;
    if(s.traversal?.kind==='ready'){
      if(!s.mission.skillsRead||s.mission.ropeCrossed||nearbyTraversal(runtime.player.position)!=='rope')return false;
      set({traversal:{kind:'mount',from:{...runtime.player.position},elapsed:0}});
      runtime.look.yaw=-Math.PI/2+(s.viewMode==='THIRD_PERSON'&&!s.reducedMotion?.48:0);runtime.look.pitch=.15;
      return true;
    }
    if(s.traversal||!runtime.player.grounded)return false;
    const near = nearbyTraversal(runtime.player.position);
    if (!near) return false;
    if(near==='rope'&&(!s.mission.skillsRead||s.mission.ropeCrossed))return false;
    set({ ropeFlight:false,traversal: near === 'climb' ? { kind: 'climb',position:{...runtime.player.position},entry:{from:{...runtime.player.position},elapsed:0} } : { kind: 'untie', from: { ...runtime.player.position }, elapsed: 0 } });
    runtime.look.yaw = near === 'climb' ? 0 : -.62;
    runtime.look.pitch = near === 'climb' ? -.2 : .15;
    return true;
  },
  mission: restoredMission,
  placement: null,
  placePlank: () => {
    const s = get();
    if (s.state !== 'EXPLORING' || s.level !== 'MISSION' || s.quickOpen || s.journalSection || s.traversal || !runtime.player.grounded || !nearPlank(runtime.player.position) || !s.mission.journalRead || !s.mission.timberCollected || s.mission.plankPlaced || s.placement !== null) return false;
    set({ placement: 0 });
    if (s.reducedMotion) get().finishPlank();
    return true;
  },
  finishPlank: (assisted = false) => {
    const s = get();
    if (s.mission.plankPlaced || !s.mission.journalRead || !s.mission.timberCollected || s.level !== 'MISSION') return false;
    if(assisted&&(!nearPlank(runtime.player.position)||!runtime.player.grounded))return false;
    if (assisted ? s.state !== 'PAUSED' || s.quickOpen : s.placement === null || (!s.reducedMotion && s.placement < PLACEMENT_SECONDS)) return false;
    const mission = { ...s.mission, plankPlaced: true, plankAssisted: assisted };
    saveMission(mission);
    set({ mission, placement: null });
    return true;
  },
  tickPlacement: dt => {
    const s = get();
    if (s.placement === null) return;
    const next = placementTick(s.placement, dt, s.state === 'EXPLORING' && !s.quickOpen && !s.journalSection);
    if (next === s.placement) return;
    set({ placement: next });
    if (next >= PLACEMENT_SECONDS) get().finishPlank();
  },
  state: 'MENU',
  level: 'MISSION',
  sceneReady: false,
  journalSection: null,
  quickOpen: false,
  openQuick: () => set({ quickOpen: true }),
  closeQuick: () => set({ quickOpen: false }),
  visited: [],
  unlocked: restoredPages,
  clockSolved: restoredMission.clockSolved,
  interactionDebug: 'No interaction yet',
  interactionTarget: null,
  interact: expected => {
    const s = get();
    const target = interactionTarget(runtime.player.position, runtime.player.grounded, s, interactionView(), runtime.interactionVisible);
    if (!target || (expected !== undefined && target !== expected)) return false;
    if(target.startsWith('clock-drum-')||target.startsWith('artifact-'))presentInteraction(target.startsWith('artifact-')?'inspect':'reach',interactionAim(target,runtime.player.position));
    if (target === 'timber') return s.takeTimber();
    if (target === 'plank') return s.placePlank();
    if (target === 'climb' || target === 'rope') return s.grabTraversal();
    if (target.startsWith('clock-drum-')) return s.rotateClockDrum(Number(target.slice(-1)));
    if (target === 'clock-crank') return s.submitClock();
    const artifact = ARTIFACTS.find(a => a.id === target);
    if (artifact) return s.inspectArtifact(artifact.index);
    return s.discover(target as JournalSection);
  },
  openJournal: (section = 'about') => set(s => ({ journalSection: section, visited: !s.unlocked.includes(section) || s.visited.includes(section) ? s.visited : [...s.visited, section] })),
  discover: section => {
    const s = get();
    if (s.quickOpen || s.traversal || s.state !== 'EXPLORING' || s.level !== 'MISSION' || nearbyDiscovery(runtime.player.position)?.id !== section) return false;
    const index = chapters.indexOf(section);
    const prerequisites = chapters.slice(0, index).every(chapter => s.unlocked.includes(chapter));
    if (!prerequisites || (section !== 'about' && !s.mission.plankPlaced) || (section === 'projects' && !s.clockSolved) || (section === 'contact' && !s.mission.workshopEntered)) {
      s.openJournal(section); return false;
    }
    const unlocked = s.unlocked.includes(section) ? s.unlocked : [...s.unlocked, section];
    saveDiscoveries(unlocked);
    const mission = { ...s.mission, journalRead: s.mission.journalRead || section === 'about', skillsRead: s.mission.skillsRead || section === 'skills' };
    saveMission(mission);
    set({ unlocked, mission });
    get().openJournal(section);
    return true;
  },
  solveClock: code => acceptClock(code, false),
  closeJournal: () => set(s => ({ journalSection: null, state: s.state === 'COMPLETED' ? 'EXPLORING' : s.state })),
  quality: 'MEDIUM',
  soundEnabled: false,
  reducedMotion: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  debugVisible: false,
  checkpoint: restoredMission.checkpoint,
  respawns: 0,
  resetSerial: 0,
  debug: { position: { x: 0, y: 0, z: 0 }, grounded: false, movement: 'IDLE', speed: 0, fps: 0, calls: 0, triangles: 0, cameraDistance: 0, eyeY: 0, gateAngle: 0, mechanismTime: 0 },
  start: (level = 'MISSION') => set(s => ({ state: 'LOADING', traversal: null, ropeFlight:false, sceneReady: s.sceneReady && s.level === level, journalSection: null, placement: null, mechanism: freshMechanism(s.clockSolved), level, debugVisible: level === 'LAB', checkpoint: level === 'MISSION' ? s.mission.checkpoint : 'courtyard', respawns: 0, resetSerial: s.resetSerial + 1 })),
  menu: () => { if (get().traversal) get().restart(); set({ state: 'MENU', journalSection: null }); },
  complete: () => { if (get().discover('contact')) set({ state: 'COMPLETED' }); else get().openJournal('contact'); },
  replay: () => { saveDiscoveries([]); const mission = freshMission(); saveMission(mission); set(s => ({ state: 'EXPLORING', traversal: null, ropeFlight:false, mission, placement: null, unlocked: [], visited: [], clockSolved: false, clockAlignment: [0,0,0], clockAttempts: 0, clockMessage: '', mechanism: freshMechanism(), selectedProject: 0, journalSection: null, checkpoint: s.level === 'MISSION' ? 'arrival' : 'courtyard', respawns: 0, resetSerial: s.resetSerial + 1, guidance: { stage: 'journal', tier: 0 }, guidanceSerial: s.guidanceSerial + 1 })); },
  ready: () => set(s => ({ sceneReady: true, state: s.state === 'LOADING' ? 'EXPLORING' : s.state })),
  togglePause: () => {
    const state = get().state;
    if (state === 'EXPLORING') set({ state: 'PAUSED' });
    else if (state === 'PAUSED') set({ state: 'EXPLORING' });
  },
  restart: () => set(s => ({ resetSerial: s.resetSerial + 1, traversal: null, ropeFlight:false, placement: null, journalSection: null, mechanism: freshMechanism(s.clockSolved), state: 'EXPLORING' })),
  onRespawn: () => set(s => ({ state: 'RESPAWNING', traversal: null, ropeFlight:false, mechanism: freshMechanism(s.clockSolved), respawns: s.respawns + 1 })),
  setCheckpoint: checkpoint => {
    const s = get();
    if (s.level === 'LAB') { set({ checkpoint }); return; }
    if (!missionCheckpoints.some(cp => cp.id === checkpoint)) return;
    if (checkpoint !== 'arrival' && !s.mission.journalRead) return;
    if (!['arrival', 'stair-foot'].includes(checkpoint) && !s.mission.plankPlaced) return;
    if(['crossing','chamber','summit'].includes(checkpoint)&&!s.mission.ropeCrossed)return;
    if (checkpoint === 'summit' && (!s.clockSolved || !s.mission.workshopEntered || !s.mechanism.opened)) return;
    const mission = { ...s.mission, checkpoint }; saveMission(mission); set({ checkpoint, mission });
  },
  setQuality: quality => set({ quality }),
  setReducedMotion: reducedMotion => set({ reducedMotion }),
  toggleDebug: () => set(s => ({ debugVisible: !s.debugVisible })),
  report: debug => set({ debug }),
  });
});
