import type { Vec3 } from '../core/config.ts';

export type JournalSection = 'about' | 'skills' | 'projects' | 'contact';
export type Discovery = { id: JournalSection; label: string; place: string; position: Vec3; radius: number };

export const discoveries: Discovery[] = [
  { id: 'about', label: 'Read my story', place: 'The harbor journal', position: { x: -4.2, y: 0, z: 8 }, radius: 3 },
  { id: 'skills', label: 'Tools of my craft', place: 'The rooftop workshop', position: { x: -8, y: 4, z: -16 }, radius: 3.1 },
  { id: 'projects', label: 'Explore my projects', place: 'The clockmaker’s desk', position: { x: 4.7, y: 4, z: -35 }, radius: 3.2 },
  { id: 'contact', label: 'Start a conversation', place: 'The citadel summit', position: { x: 3, y: 8, z: -53 }, radius: 3.5 },
];

export function nearbyDiscovery(position: Vec3): Discovery | undefined {
  return discoveries.find(d => Math.hypot(position.x - d.position.x, position.z - d.position.z) <= d.radius
    && Math.abs(position.y - d.position.y - 0.9) < 1.1);
}

export const chapterNames = { arrival: 'The harbor · About', 'stair-foot': 'The damaged stair', 'stair-top': 'The upper stair', rooftops: 'The ascent · Skills', crossing: 'The rooftops · Onward', chamber: 'The clock tower · Projects', summit: 'The summit · Contact' };
