import type { LoadingManager } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// Decoder ships in the local JS bundle; models never depend on a decoder CDN.
export class CitadelAssetLoader extends GLTFLoader {
  constructor(manager?: LoadingManager) { super(manager); this.setMeshoptDecoder(MeshoptDecoder); }
}
