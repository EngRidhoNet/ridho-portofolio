import * as THREE from 'three';
import { ISLAND } from './layout';

/** Shared by every building, so dusk is one colour change rather than hundreds. */
export const clay = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

/** Seconds, for everything that moves inside a shader. */
export const clock = { value: 0 };

/** Trees sway in slow gusts that cross the town; flags ripple away from their pole. */
clay.onBeforeCompile = (shader) => {
  shader.uniforms.uClock = clock;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float wind;\nuniform float uClock;')
    .replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      if (wind > 0.0) {
        vec3 at = (modelMatrix * vec4(position, 1.0)).xyz;
        float gust = 0.35 + 0.65 * smoothstep(-0.4, 1.0, sin(uClock * 0.42 - at.x * 0.09 - at.z * 0.06));
        float sway = sin(uClock * 1.5 + at.x * 0.31 + at.z * 0.23) + 0.45 * sin(uClock * 2.9 + at.x * 0.7);
        transformed.x += (sway * 0.055 + 0.04) * gust * wind;
        transformed.z += sway * 0.025 * gust * wind;
        transformed += objectNormal * sin(uClock * 4.2 + at.x * 5.0 + at.y * 7.0) * 0.009 * gust;
      } else if (wind < 0.0) {
        float along = -wind;
        float wave = along * 5.2 - uClock * 6.5 + position.y;
        transformed.z += sin(wave) * 0.15 * along;
        transformed.y -= along * along * (0.05 + 0.03 * sin(uClock * 1.7));
        #ifdef USE_COLOR
          vColor.rgb *= 1.0 + cos(wave) * 0.16 * min(1.0, along * 2.0);
        #endif
      }`
    );
};

/** Water: slow swell, glints that drift, and foam that washes up the shore and back. */
export const sea = new THREE.MeshBasicMaterial();
sea.onBeforeCompile = (shader) => {
  shader.uniforms.uClock = clock;
  shader.uniforms.uShore = { value: ISLAND + 0.65 };
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vSea;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSea = (modelMatrix * vec4(position, 1.0)).xz;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vSea;\nuniform float uClock;\nuniform float uShore;')
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      float shore = length(vSea) - uShore;
      float round = atan(vSea.x, vSea.y);
      float near = 1.0 - smoothstep(12.0, 75.0, shore);
      vec2 p = vSea + 0.9 * vec2(sin(vSea.y * 0.35 + uClock * 0.5), cos(vSea.x * 0.31 - uClock * 0.42));
      float swell = sin(p.x * 0.55 + uClock * 0.7) * sin(p.y * 0.62 - uClock * 0.55);
      float ripple = sin(p.x * 1.7 - uClock * 0.9 + sin(p.y * 0.9)) * sin(p.y * 2.3 + uClock * 0.8 + sin(p.x * 0.7));
      // Small ripples would turn into a pattern of dots from high up.
      float fine = near * (1.0 - smoothstep(0.03, 0.14, fwidth(vSea.x) + fwidth(vSea.y)));
      diffuseColor.rgb *= 1.0 + swell * 0.035 * near + (ripple * 0.018 + smoothstep(0.72, 0.98, ripple) * (0.5 + 0.5 * swell) * 0.2) * fine;
      // Foam: one line that breathes, and one wave rolling in behind it.
      float edge = 0.2 * sin(round * 13.0 + uClock * 0.35) + 0.09 * sin(round * 37.0 - uClock * 0.5);
      float wash = 0.75 + 0.4 * sin(uClock * 0.8 + round * 3.0) + edge * 0.6;
      float foam = (1.0 - smoothstep(wash - 0.12, wash + 0.1, shore)) * 0.55;
      float roll = fract(uClock * 0.11 + 0.18 * sin(round * 5.0));
      float crest = abs(shore - mix(5.2, 1.0, roll) - edge);
      foam += (1.0 - smoothstep(0.05, 0.26, crest)) * smoothstep(0.0, 0.35, roll) * (1.0 - smoothstep(0.8, 1.0, roll)) * 0.38;
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.45 + 0.55, min(foam, 0.75));`
    );
};

export const windowLight = new THREE.MeshBasicMaterial({ color: '#a9bccb' });
export const festiveLight = new THREE.MeshBasicMaterial({ color: '#56608f' });
export const gold = new THREE.MeshStandardMaterial({
  color: '#ffc23d',
  roughness: 0.32,
  metalness: 0.2,
  side: THREE.DoubleSide,
});

const glowTexture = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, 'rgba(255,255,255,1)');
  fade.addColorStop(0.4, 'rgba(255,255,255,0.35)');
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
};

const beamTexture = () => {
  const c = document.createElement('canvas');
  c.width = 2;
  c.height = 64;
  const g = c.getContext('2d')!;
  const fade = g.createLinearGradient(0, 0, 0, 64);
  fade.addColorStop(0, '#ffffff');
  fade.addColorStop(0.5, '#6a6a6a');
  fade.addColorStop(1, '#000000');
  g.fillStyle = fade;
  g.fillRect(0, 0, 2, 64);
  return new THREE.CanvasTexture(c);
};

/** A cone of light that thins out with distance. */
const beamLight = (color: string) =>
  new THREE.MeshBasicMaterial({
    color,
    map: beamTexture(),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
  });

export const lighthouseBeam = beamLight('#ffe3a0');
export const headlight = beamLight('#fff0c4');

/** Pools of lamplight on the ground; fades in after dark. */
export const lampPool = new THREE.MeshBasicMaterial({
  color: '#ffc879',
  map: glowTexture(),
  transparent: true,
  opacity: 0,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});

const WINDOW_DAY = new THREE.Color('#a9bccb');
const WINDOW_NIGHT = new THREE.Color('#ffd98a');
const FESTIVE_OFF = new THREE.Color('#56608f');
const FESTIVE_DAY = new THREE.Color('#c3d0dd');
const FESTIVE_ON = new THREE.Color('#ffdf95');

export function setLights(night: number, festive: number) {
  windowLight.color.copy(WINDOW_DAY).lerp(WINDOW_NIGHT, night);
  festiveLight.color.copy(FESTIVE_DAY).lerp(FESTIVE_OFF, night).lerp(FESTIVE_ON, festive);
  lampPool.opacity = night * 0.55;
  lighthouseBeam.opacity = festive * 0.5;
  headlight.opacity = night * 0.2;
}
