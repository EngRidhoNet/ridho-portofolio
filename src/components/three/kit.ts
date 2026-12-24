import * as THREE from 'three';

export const INK = '#1d2330';
export const BRAND = '#1768e5';

export function roundedRectShape(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** Flat rounded panel whose UVs span 0..1, so a texture fills it edge to edge. */
export function roundedPanelGeometry(w: number, h: number, r: number) {
  const geometry = new THREE.ShapeGeometry(roundedRectShape(w, h, r), 10);
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  }
  return geometry;
}

export const damp = THREE.MathUtils.damp;

export const smooth = (t: number) => {
  const c = Math.min(Math.max(t, 0), 1);
  return c * c * (3 - 2 * c);
};

/** Overshooting ease for things that pop into place. */
export const backOut = (t: number) => {
  const c = Math.min(Math.max(t, 0), 1) - 1;
  return 1 + 2.70158 * c * c * c + 1.70158 * c * c;
};
