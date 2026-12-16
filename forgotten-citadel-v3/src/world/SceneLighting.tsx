import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Color, DataTexture, EquirectangularReflectionMapping, LinearFilter, Mesh, MeshStandardMaterial, PointLight, DirectionalLight, Fog, HemisphereLight, Object3D, Vector3 } from 'three';
import { QUALITY } from '../core/config';
import { runtime } from '../game/runtime';
import { useGame } from '../game/store';
import { advanceDusk, LIGHT_PALETTE, sunDirection } from './lighting';

// A small sky capture for rough reflections on wet rock, bronze and leather.
// The renderer filters it once for the different material roughness levels.
function coastalLight(){
  const width=128,height=64,pixels=new Uint8Array(width*height*4);
  const horizon=new Color('#d9e4e8'),sky=new Color('#76aede'),land=new Color('#6e5742'),c=new Color();
  for(let y=0;y<height;y++){
    const h=Math.sin(Math.PI*((y+.5)/height-.5));
    c.copy(horizon).lerp(h>0?sky:land,1-Math.exp(-Math.abs(h)*3));
    for(let x=0;x<width;x++){
      const shade=h<0?.65+.17*Math.cos(x*.34):1;
      const i=4*(y*width+x);
      pixels[i]=255*c.r*shade;pixels[i+1]=255*c.g*shade;pixels[i+2]=255*c.b*shade;pixels[i+3]=255;
    }
  }
  const map=new DataTexture(pixels,width,height);
  map.mapping=EquirectangularReflectionMapping;map.magFilter=map.minFilter=LinearFilter;map.needsUpdate=true;
  return map;
}

export function SceneLighting() {
  const light = useRef<DirectionalLight>(null), fill = useRef<HemisphereLight>(null);
  const practical = useRef<PointLight>(null), workshop = useRef<PointLight>(null);
  const shadowAge = useRef(1);
  const mission = useGame(s=>s.level==='MISSION');
  const quality = useGame(s => s.quality), scene = useThree(s => s.scene);
  const preset = QUALITY[quality];
  const data = useMemo(() => ({ target: new Object3D(), right:new Vector3(), up:new Vector3(), sun: new Vector3(), fog: new Fog(LIGHT_PALETTE.day.fog, 15, 138), background: new Color(LIGHT_PALETTE.day.fog), day: Object.fromEntries(Object.entries(LIGHT_PALETTE.day).map(([k, v]) => [k, new Color(v)])), dusk: Object.fromEntries(Object.entries(LIGHT_PALETTE.dusk).map(([k, v]) => [k, new Color(v)])) }), []);
  useEffect(() => {
    const oldEnvironment=scene.environment,oldIntensity=scene.environmentIntensity;
    const capture=quality==='LOW'?null:coastalLight();
    // Full image-based lighting on High. On Medium only reflective surfaces
    // sample the filtered sky; rough limestone uses the matched hemisphere.
    const reflective = new Set<MeshStandardMaterial>();
    scene.environment=quality==='HIGH'?capture:null;
    if(quality==='MEDIUM'&&capture) scene.traverse(object=>{
      if(!(object instanceof Mesh))return;
      const materials=Array.isArray(object.material)?object.material:[object.material];
      for(const m of materials)if(m instanceof MeshStandardMaterial && !m.envMap &&
        (m.metalness>.18 || m.roughness<.53)) {
        reflective.add(m);
        m.envMap=capture;
        m.needsUpdate=true;
      }
    });
    const oldFog = scene.fog, oldBackground = scene.background;
    scene.fog = data.fog; scene.background = data.background;
    return () => {
      for(const m of reflective){m.envMap=null;m.needsUpdate=true;}
      scene.fog=oldFog;scene.background=oldBackground;scene.environment=oldEnvironment;
      scene.environmentIntensity=oldIntensity;capture?.dispose();
    };
  }, [scene, data,quality,mission]);
  // Update before atmosphere shaders: sky, water, key, fill and fog share the
  // same direction, palette and single dusk transition on every frame.
  useFrame((_, dt) => {
    const game = useGame.getState();
    const t = advanceDusk(runtime.environmentDusk, game.checkpoint === 'summit', game.reducedMotion, dt);
    runtime.environmentDusk = t;
    sunDirection(t, data.sun);
    data.fog.color.copy(data.day.fog).lerp(data.dusk.fog, t);
    data.background.copy(data.fog.color);
    const p = runtime.player.position;
    scene.environmentIntensity=.36-.22*t;
    // Two persistent slots avoid four point lights on every fragment and
    // prevent shader variant changes as the player crosses room boundaries.
    if(practical.current && workshop.current){
      const lamp=practical.current;
      const harbor=p.z>-12;
      lamp.position.set(harbor?-6.7:5.5,harbor?2.7:6.7,harbor?7.5:-34);
      lamp.intensity=harbor?10:16;
    }
    // Stabilise the moving shadow projection to avoid crawling stone edges.
    const texel=34/Math.max(1,preset.shadowSize);
    const target=data.target.position.set(p.x,p.y,p.z-3);
    // Quantise on the light camera's image plane, even as the sun moves.
    const right=data.right.set(data.sun.z,0,-data.sun.x).normalize();
    const up=data.up.crossVectors(data.sun,right);
    const u=target.dot(right),v=target.dot(up);
    target.addScaledVector(right,Math.round(u/texel)*texel-u)
          .addScaledVector(up,Math.round(v/texel)*texel-v);
    if (light.current) {
      const shadow=light.current.shadow;
      shadowAge.current+=dt;
      // Keep full shadow cadence in movement. Idle breathing only needs
      // occasional refreshes, with no penalty to input latency.
      const moving=runtime.player.speed>.05||game.traversal||game.placement!==null||
        runtime.player.movement!=='IDLE'||(game.clockSolved&&!game.mechanism.opened);
      shadow.autoUpdate=false;
      if(!shadow.map||moving||shadowAge.current>=.05){
        shadow.needsUpdate=true;
        shadowAge.current=0;
      }
      light.current.position.copy(data.target.position).addScaledVector(data.sun, 55);
      light.current.color.copy(data.day.sun).lerp(data.dusk.sun, t);
      light.current.intensity = 2.54 - t * .33;
    }
    if (fill.current) {
      fill.current.color.copy(data.day.sky).lerp(data.dusk.sky, t);
      fill.current.groundColor.copy(data.day.ground).lerp(data.dusk.ground, t);
      fill.current.intensity = (quality==='HIGH'?.89:1.17) - t * .18;
    }
  }, -10);
  return <>
    <primitive object={data.target} />
    {mission&&<>
      <pointLight ref={practical} distance={6} color="#ffcf91" decay={2}/>
      <pointLight ref={workshop} position={[1.85,6.82,-44]} intensity={44} distance={11} color="#ffdaa8" decay={2}/>
    </>}
    <hemisphereLight ref={fill} args={[LIGHT_PALETTE.day.sky, LIGHT_PALETTE.day.ground, .88]} />
    <directionalLight key={quality} ref={light} target={data.target} castShadow={preset.shadows} intensity={2.8} color={LIGHT_PALETTE.day.sun} shadow-mapSize={[preset.shadowSize, preset.shadowSize]} shadow-camera-left={-17} shadow-camera-right={17} shadow-camera-top={17} shadow-camera-bottom={-17} shadow-camera-near={1} shadow-camera-far={100} shadow-bias={-.0002} shadow-normalBias={.022} shadow-radius={2.5} />
  </>;
}
