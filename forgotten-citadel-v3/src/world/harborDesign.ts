import type { CourseBox } from './course.ts';

// Eight missing treads. The 1.6 m rise exceeds a running jump.
export const STAIR_BREAK = { near: -4.8, far: -9.6 } as const;
export const HARBOR_ARCH = { x: -7, y: 2.6, z: .4, inner: 1.64, outer: 2.24, depth: .72, segments: 15 } as const;
// Stored back in the harbor supply corner, away from the stair's sightline.
export const TIMBER_REST = { position: [1.25, .83, 10.7], rotation: [0, 0, 0] } as const;

// Coarse solid proxies for the large new pieces only. The 3.28 m clear arch
// opening preserves the 2.8 m stair corridor, and the rack stays outside it.
export const harborReferenceCourse: CourseBox[] = [
  ...[-1, 1].map(side => ({ id: `harbor-arch-pier-${side}`, position: [HARBOR_ARCH.x + side * 1.94, 1.3, HARBOR_ARCH.z] as [number, number, number], size: [.6, 2.6, .72] as [number, number, number], color: '#baa683', hidden: true })),
  ...Array.from({ length: HARBOR_ARCH.segments }, (_, i) => {
    const a = (i + .5) * Math.PI / HARBOR_ARCH.segments;
    return { id: `harbor-arch-stone-${i}`, position: [-7 + Math.cos(a) * 1.94, 2.6 + Math.sin(a) * 1.94, .4] as [number, number, number], size: [.39, .6, .72] as [number, number, number], rotation: [0, 0, a - Math.PI / 2] as [number, number, number], color: '#baa683', hidden: true };
  }),
  { id: 'harbor-journal-back', position: [-4.6, .55, 7.4], size: [2.1, 1.1, .32], color: '#baa683', hidden: true },
  { id: 'harbor-timber-rack', position: [1.25, .34, 10.7], size: [1.3, .68, 2.2], color: '#705439', hidden: true },
  { id: 'harbor-supply-crates', position: [2.5, .55, 9.1], size: [1.2, 1.1, 1.3], color: '#705439', hidden: true },
  // Solid pottery bodies from the retained environment. Leaves remain soft
  // dressing; the clay rims and bases must stop a person or carried panel.
  ...[[-7.9,11,.44],[-7.9,4.2,.39],[-5.6,8.4,.31],[-5.65,7.1,.28],[-3,7.05,.28]].map(([x,z,r],i)=>({
    id:`harbor-solid-pot-${i}`,position:[x,.285,z] as [number,number,number],size:[r*2,.57,r*2] as [number,number,number],color:'#a57251',hidden:true,
  })),
];
