import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { V3 } from './layout';

/**
 * Buildings are described as lists of simple parts and baked into one mesh each,
 * which keeps a whole street at a handful of draw calls.
 */
export interface Part {
  geo: THREE.BufferGeometry;
  color: string;
  matrix: THREE.Matrix4;
  /** Lit from inside after dark. */
  glow?: boolean;
  /** How much the wind moves it. Flags stream from their pole instead. */
  wind?: number | 'flag';
}

interface Options {
  rot?: V3;
  scale?: V3;
  glow?: boolean;
  /** Corner radius for boxes. */
  r?: number;
}

const cache = new Map<string, THREE.BufferGeometry>();
const cached = (key: string, make: () => THREE.BufferGeometry) => {
  let geo = cache.get(key);
  if (!geo) {
    geo = make();
    cache.set(key, geo);
  }
  return geo;
};

const matrixOf = (pos: V3, { rot, scale }: Options = {}, base = 0) => {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...pos),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot ?? [0, 0, 0]))),
    new THREE.Vector3(...(scale ?? [1, 1, 1]))
  );
  return base ? m.multiply(new THREE.Matrix4().makeTranslation(0, base, 0)) : m;
};

/** Boxes, cylinders and cones stand on their y; balls and rings are centred on it. */
export const box = (w: number, h: number, d: number, color: string, pos: V3, o: Options = {}): Part => {
  const r = Math.min(o.r ?? 0.06, w / 2.01, h / 2.01, d / 2.01);
  return {
    geo: cached(`b${w},${h},${d},${r}`, () =>
      r < 0.012 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, r > 0.07 ? 2 : 1, r)
    ),
    color,
    matrix: matrixOf(pos, o, h / 2),
    glow: o.glow,
  };
};

export const cyl = (top: number, bottom: number, h: number, color: string, pos: V3, o: Options = {}): Part => ({
  geo: cached(`c${top},${bottom},${h}`, () => new THREE.CylinderGeometry(top, bottom, h, Math.max(top, bottom) > 0.4 ? 28 : 12)),
  color,
  matrix: matrixOf(pos, o, h / 2),
  glow: o.glow,
});

export const cone = (r: number, h: number, color: string, pos: V3, o: Options = {}, sides = 24): Part => ({
  geo: cached(`k${r},${h},${sides}`, () => new THREE.ConeGeometry(r, h, sides)),
  color,
  matrix: matrixOf(pos, o, h / 2),
  glow: o.glow,
});

export const ball = (r: number, color: string, pos: V3, o: Options = {}): Part => ({
  geo: cached(`s${r}`, () => new THREE.SphereGeometry(r, r > 0.7 ? 24 : r > 0.3 ? 16 : 10, r > 0.7 ? 16 : r > 0.3 ? 11 : 7)),
  color,
  matrix: matrixOf(pos, o),
  glow: o.glow,
});

export const dome = (r: number, color: string, pos: V3, o: Options = {}): Part => ({
  geo: cached(`d${r}`, () => new THREE.SphereGeometry(r, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
  color,
  matrix: matrixOf(pos, o),
  glow: o.glow,
});

export const ring = (r: number, tube: number, color: string, pos: V3, o: Options & { arc?: number } = {}): Part => ({
  geo: cached(`t${r},${tube},${o.arc}`, () => new THREE.TorusGeometry(r, tube, 10, 30, o.arc ?? Math.PI * 2)),
  color,
  matrix: matrixOf(pos, o),
  glow: o.glow,
});

export const pill = (r: number, length: number, color: string, pos: V3, o: Options = {}): Part => ({
  geo: cached(`p${r},${length}`, () => new THREE.CapsuleGeometry(r, length, 5, 14)),
  color,
  matrix: matrixOf(pos, o),
  glow: o.glow,
});

/** Triangular prism: gables and roofs. */
export const gable = (w: number, h: number, d: number, color: string, pos: V3, o: Options = {}): Part => ({
  geo: cached(`g${w},${h},${d}`, () => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(0, h);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
  }),
  color,
  matrix: matrixOf(pos, o),
  glow: o.glow,
});

/** Moves a group of parts as one. */
export const place = (parts: Part[], pos: V3, turnY = 0, scale = 1): Part[] => {
  const m = matrixOf(pos, { rot: [0, turnY, 0], scale: [scale, scale, scale] });
  return parts.map((p) => ({ ...p, matrix: m.clone().multiply(p.matrix) }));
};

export const windows = (
  cols: number,
  rows: number,
  area: { w: number; h: number; y: number; z: number; x?: number },
  size: [number, number] = [0.34, 0.4]
): Part[] =>
  Array.from({ length: cols * rows }, (_, i) =>
    box(
      size[0],
      size[1],
      0.05,
      '#ffffff',
      [
        (area.x ?? 0) + (((i % cols) + 0.5) / cols - 0.5) * area.w,
        area.y + ((Math.floor(i / cols) + 0.5) / rows) * area.h - size[1] / 2,
        area.z,
      ],
      { glow: true, r: 0 }
    )
  );

export const tree = (pos: V3, color = '#8dbf98', scale = 1): Part[] =>
  place(
    [
      cyl(0.09, 0.12, 0.6, '#8a6a55', [0, 0, 0]),
      { ...ball(0.62, color, [0, 1.1, 0]), wind: scale },
      { ...ball(0.4, color, [0.28, 1.58, 0.06]), wind: scale * 1.7 },
    ],
    pos,
    pos[0] * 3,
    scale
  );

export const person = (shirt: string, skin: string, pos: V3, turnY = 0, scale = 1): Part[] =>
  place(
    [
      pill(0.19, 0.3, shirt, [0, 0.34, 0]),
      ball(0.2, skin, [0, 0.84, 0]),
      dome(0.215, '#2b2530', [0, 0.87, -0.015], { rot: [-0.35, 0, 0] }),
    ],
    pos,
    turnY,
    scale
  );

/** Cloth on a pole, hanging from its left edge. */
export const flag = (w: number, h: number, color: string, pos: V3): Part => ({
  geo: cached(`f${w},${h}`, () => new THREE.BoxGeometry(w, h, 0.035, 12, 2, 1).translate(w / 2, 0, 0)),
  color,
  matrix: matrixOf(pos),
  wind: 'flag',
});

export function bake(parts: Part[]): THREE.BufferGeometry | null {
  if (!parts.length) return null;
  const color = new THREE.Color();
  const pieces = parts.map((p) => {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    g.deleteAttribute('uv');
    g.applyMatrix4(p.matrix);
    color.set(p.color);
    const n = g.attributes.position.count;
    const colors = new Float32Array(n * 3);
    const wind = new Float32Array(n);
    const local = p.wind === 'flag' ? (p.geo.index ? p.geo.toNonIndexed() : p.geo).attributes.position : null;
    for (let i = 0; i < n; i++) {
      color.toArray(colors, i * 3);
      // Negative marks cloth, measured from the pole.
      wind[i] = local ? -local.getX(i) : ((p.wind as number | undefined) ?? 0);
    }
    g.setAttribute('wind', new THREE.BufferAttribute(wind, 1));
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.clearGroups();
    return g;
  });
  const merged = mergeGeometries(pieces);
  pieces.forEach((g) => g.dispose());
  return merged;
}
