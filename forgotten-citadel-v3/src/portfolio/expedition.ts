import type { JournalSection } from './discoveries.ts';

export const chapters: JournalSection[] = ['about', 'skills', 'projects', 'contact'];
export const chapterClues: Record<JournalSection, { title: string; hint: string }> = {
  about: { title: 'The harbor notebook', hint: 'A notebook rests on the stone bench beside the harbor house. Walk over and press E to learn who built this place.' },
  skills: { title: 'The rooftop workshop', hint: 'Read the harbor notebook first. Follow the stone stairs on the left to the rooftop workbench, then inspect its notebook.' },
  projects: { title: 'The clockmaker’s cipher', hint: 'Take the rope across the rooftop gap, then follow the eastern bridge to the clockmaker’s desk. Read the inscription and set the brass dials to open the workshop.' },
  contact: { title: 'A conversation at the summit', hint: 'Find the story, skills and projects, then climb the final stone staircase. Contact details and the resume await at the summit.' },
};
export const clockSymbols = ['sun', 'moon', 'compass'] as const;
export const clockSolution = [0, 2, 1];

const saveKey = 'forgotten-citadel-discoveries-v1';
export function restoreDiscoveries(): JournalSection[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(saveKey) ?? '[]');
    if (!Array.isArray(saved)) return [];
    // Restore only an ordered prefix; corrupt or future-version saves cannot
    // strand the visitor with contact unlocked but prerequisite chapters missing.
    const result: JournalSection[] = [];
    for (const chapter of chapters) { if (!saved.includes(chapter)) break; result.push(chapter); }
    return result;
  } catch { return []; }
}
export function saveDiscoveries(unlocked: JournalSection[]) {
  try { localStorage.setItem(saveKey, JSON.stringify(unlocked)); } catch { /* Exploration works without storage. */ }
}
