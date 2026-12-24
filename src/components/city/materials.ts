import * as THREE from 'three';

/** Shared by every building, so dusk is one colour change rather than hundreds. */
export const clay = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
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
