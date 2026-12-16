export type CourseBox = {
  id: string;
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  rotation?: [number, number, number];
  collision?: boolean;
  hidden?: boolean;
};

// One source for visible surfaces, colliders, and headless physics tests. Units: meters.
export const course: CourseBox[] = [
  { id: 'ground', position: [0, -0.5, -5], size: [28, 1, 38], color: '#9e9989' },
  { id: 'wall-test', position: [0, 1.6, -1], size: [4, 3.2, 0.65], color: '#c5baa2' },
  { id: 'west-wall', position: [-10, 2.2, -8], size: [0.7, 4.4, 19], color: '#b7ab95' },
  { id: 'north-wall', position: [0, 2.2, -20], size: [20, 4.4, 0.7], color: '#b7ab95' },
  { id: 'east-wall', position: [10, 2.2, -8], size: [0.7, 4.4, 24], color: '#b7ab95' },
  { id: 'step-one', position: [-5, 0.225, 4], size: [3.2, 0.45, 2.2], color: '#c7bda9' },
  { id: 'step-two', position: [-5, 0.475, 1], size: [3.2, 0.95, 2.2], color: '#c7bda9' },
  { id: 'step-three', position: [-5, 0.75, -2], size: [3.2, 1.5, 2.2], color: '#c7bda9' },
  { id: 'terrace', position: [-5, 1.05, -6], size: [5, 2.1, 4], color: '#c7bda9' },
  { id: 'camera-corner-a', position: [5, 1.6, -9], size: [5, 3.2, 0.5], color: '#a7b3af' },
  { id: 'camera-corner-b', position: [7.25, 1.6, -6.5], size: [0.5, 3.2, 5], color: '#a7b3af' },
  { id: 'low-obstacle', position: [3.8, 0.4, 3], size: [1.4, 0.8, 1.4], color: '#817260' },
  { id: 'high-obstacle', position: [6, 0.8, 1], size: [1.4, 1.6, 1.4], color: '#817260' },
];
