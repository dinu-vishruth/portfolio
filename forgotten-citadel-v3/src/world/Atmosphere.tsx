import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BackSide, Color, DataTexture, LinearFilter, LinearMipmapLinearFilter,
  RedFormat, RepeatWrapping, ShaderMaterial, Vector3,
} from 'three';
import { useGame } from '../game/store';
import { runtime } from '../game/runtime';
import { lightingColor, sunDirection } from './lighting';

// A small, repeatable noise field supplies both cloud cover and capillary waves.
// Mipmaps smooth away detail as the water approaches the horizon.
function makeNoise() {
  const size = 128;
  const data = new Uint8Array(size * size);
  let seed = 2701;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    data[i] = seed >>> 24;
  }
  const texture = new DataTexture(data, size, size, RedFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

const atmosphereUniforms = `
  uniform sampler2D uNoise;
  uniform float uTime;
  uniform float uDusk;
  uniform vec3 uSun;
  uniform vec3 uHorizon;
  uniform vec3 uZenith;
  uniform vec3 uCloudLight;
  uniform vec3 uCloudShade;
`;

const skyVertex = `
  varying vec3 vDirection;
  void main() {
    vDirection = position;
    vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
    gl_Position = clip.xyww;
  }
`;

const skyFragment = atmosphereUniforms + `
  varying vec3 vDirection;
  float cloudField(vec2 uv) {
    mat2 twist=mat2(.8,.6,-.6,.8);
    return .48*texture2D(uNoise,uv).r
         + .26*texture2D(uNoise,twist*uv*2.13+.31).r
         + .15*texture2D(uNoise,uv*4.45-.12).r
         + .075*texture2D(uNoise,twist*uv*9.1).r
         + .035*texture2D(uNoise,uv*18.2).r;
  }

  void main() {
    vec3 ray = normalize(vDirection);
    float height = max(ray.y, 0.);
    float skyBlend = 1. - exp(-height * 4.);
    vec3 sky = mix(uHorizon, uZenith, skyBlend);

    // Project onto an overhead cloud layer. Compress and fade its outer edge
    // into marine haze, so the projection stays finite along the horizon.
    vec2 uv = ray.xz / (.10 + height) * vec2(.012, .018);
    uv += vec2(.32 + uTime * .00018, .68);
    float field = cloudField(uv);
    float cover = smoothstep(.485, .655, field) * smoothstep(.005, .11, height);
    float glow = max(dot(ray, uSun), 0.);
    float rim = clamp(.5 + 4.5 * (field - cloudField(uv + uSun.xz * .0017)), 0., 1.);
    vec3 shade = uCloudShade;
    vec3 light = uCloudLight;
    sky += vec3(.65, .34, .15) * pow(glow, 15.) * (.28 + uDusk * .75);
    sky = mix(sky, mix(shade, light, rim), cover * .90);
    float disk = smoothstep(.99990, .99997, glow);
    sky += vec3(4., 2.7, 1.5) * disk * (1. - cover * .8);
    gl_FragColor = vec4(sky, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const waterVertex = `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const waterFragment = atmosphereUniforms + `
  varying vec3 vWorld;
  void main() {
    vec2 p = vWorld.xz;
    vec2 drift = vec2(.0008, -.0006) * uTime;
    float swell = texture2D(uNoise, p * vec2(.0011, .0027) + drift).r - .5;
    float chop = texture2D(uNoise, p * vec2(.005, .014) - drift * 2.).r - .5;
    float ripple = texture2D(uNoise, p.yx * vec2(.022, .008) + drift * 4.).r - .5;
    float crossWave=texture2D(uNoise,vec2(p.x+.62*p.y,p.y-.35*p.x)*vec2(.019,.045)-drift*5.).r-.5;
    vec3 normal=normalize(vec3(swell*.19+ripple*.16-crossWave*.09,1.,chop*.24+swell*.11+crossWave*.15));
    vec3 view = normalize(cameraPosition - vWorld);
    float grazing = pow(1. - clamp(dot(view, normal), 0., 1.), 3.);
    vec3 deep = mix(vec3(.008, .073, .096), vec3(.031, .053, .085), uDusk);
    vec3 surface = mix(vec3(.17, .32, .41), vec3(.31, .20, .19), uDusk);
    vec3 water = mix(deep, surface, grazing) * (1. + .34 * swell + .17 * chop);
    vec3 reflection=reflect(-view,normal);
    vec3 sky=mix(uHorizon,uZenith,smoothstep(0.,.85,reflection.y));
    water=mix(water,sky, .035+.59*grazing);
    // Broken arcs of foam around the stone pilings of the inlet.
    float shore=abs(abs(p.x-3.1)-3.25);
    float edge=length(vec2(shore,p.y+31.85));
    float crest=abs(edge-3.4-.34*sin(uTime*.82+chop)-.8*swell);
    float foam=(1.-smoothstep(.02,.66,crest))*smoothstep(-.12,.34,ripple+crossWave);
    water=mix(water,vec3(.7,.88,.84),foam*.7);
    vec3 halfVector = normalize(uSun + view);
    float glint = pow(max(dot(halfVector, normal), 0.), 310.);
    water += vec3(1.3, .84, .43) * glint * (.75 + uDusk);
    float haze = smoothstep(40., 195., distance(p, cameraPosition.xz));
    water = mix(water, uHorizon, haze * .78);
    gl_FragColor = vec4(water, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function Atmosphere() {
  const atmosphere = useMemo(() => {
    const noise = makeNoise();
    const uniforms = {
      uNoise: { value: noise }, uTime: { value: 0 }, uDusk: { value: 0 },
      uSun: { value: new Vector3() },
      uHorizon: { value: new Color() }, uZenith: { value: new Color() },
      uCloudLight: { value: new Color() }, uCloudShade: { value: new Color() },
    };
    const sky = new ShaderMaterial({
      uniforms, vertexShader: skyVertex, fragmentShader: skyFragment,
      side: BackSide, depthWrite: false,
    });
    const sea = new ShaderMaterial({ uniforms, vertexShader: waterVertex, fragmentShader: waterFragment });
    return { noise, uniforms, sky, sea };
  }, []);
  useFrame((_, dt) => {
    const game = useGame.getState();
    const { uTime, uDusk, uSun, uHorizon, uZenith, uCloudLight, uCloudShade } = atmosphere.uniforms;
    const step = Math.min(dt, .05);
    if (!game.reducedMotion) uTime.value += step;
    uDusk.value = runtime.environmentDusk;
    sunDirection(uDusk.value, uSun.value);
    lightingColor('fog', uDusk.value, uHorizon.value);
    lightingColor('zenith', uDusk.value, uZenith.value);
    lightingColor('cloudLight', uDusk.value, uCloudLight.value);
    lightingColor('cloudShade', uDusk.value, uCloudShade.value);
  });
  useEffect(() => () => {
    atmosphere.noise.dispose();
    atmosphere.sky.dispose();
    atmosphere.sea.dispose();
  }, [atmosphere]);
  return <>
    <mesh frustumCulled={false} material={atmosphere.sky} renderOrder={11}>
      <boxGeometry args={[2, 2, 2]} />
    </mesh>
    <mesh position={[0, -11.7, -35]} rotation={[-Math.PI / 2, 0, 0]} material={atmosphere.sea} renderOrder={10}>
      <planeGeometry args={[1200, 1200]} />
    </mesh>
  </>;
}
