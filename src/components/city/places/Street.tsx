import React, { Suspense, useRef, useState } from 'react';
import * as THREE from 'three';
import { projectCaseStudies, storeReleases, type StoreRelease } from '../../../data/portfolioData';
import { PhoneModel } from '../../three/PhoneModel';
import { smooth } from '../../three/kit';
import { ball, box, cone, cyl, dome, gable, person, pill, place, ring, tree, type Part } from '../bake';
import { Baked, Moving, Plot, Sign, Tap } from '../Kit';
import { HOUSES } from '../layout';
import { Glide } from '../motion';
import { useApproached } from '../placeContext';

interface HouseProps {
  open: boolean;
}

/* ── Shared shop front ───────────────────────────────────────────────────── */

const awning = (w: number, y: number, z: number, a: string, b = '#ffffff'): Part[] => {
  const n = 7;
  return Array.from({ length: n }, (_, i) =>
    box(w / n, 0.08, 0.95, i % 2 ? b : a, [((i + 0.5) / n - 0.5) * w, y, z], { rot: [0.42, 0, 0], r: 0.02 })
  );
};

const shop = ({ w = 3.5, h = 2.7, d = 2.5, wall, trim, stripe }: { w?: number; h?: number; d?: number; wall: string; trim: string; stripe?: string }): Part[] => [
  box(w + 0.3, 0.16, d + 0.3, '#ffffff', [0, 0, 0], { r: 0.05 }),
  box(w, h, d, wall, [0, 0.16, 0], { r: 0.1 }),
  box(w + 0.2, 0.2, d + 0.2, trim, [0, h + 0.14, 0], { r: 0.06 }),
  box(0.78, 1.45, 0.07, trim, [w / 2 - 0.72, 0.16, d / 2], { r: 0.03 }),
  box(0.5, 0.6, 0.05, '#ffffff', [w / 2 - 0.72, 0.85, d / 2 + 0.03], { glow: true, r: 0 }),
  box(w - 1.75, 1.05, 0.05, '#ffffff', [-0.55, 0.62, d / 2 + 0.005], { glow: true, r: 0 }),
  box(w - 1.6, 0.1, 0.2, trim, [-0.55, 0.5, d / 2 + 0.06], { r: 0.03 }),
  ...(stripe ? awning(w, 1.86, d / 2 + 0.4, stripe) : []),
];

/* ── The buildings, each one a picture of what the product does ──────────── */

const flootyParts: Part[] = [
  ...shop({ wall: '#fff6e6', trim: '#4aa58a', stripe: '#6fc3a8' }),
  // Loaves cooling outside at closing time
  box(1.3, 0.55, 0.6, '#c79a6b', [-2.5, 0, 1.5], { rot: [0, 0.2, 0] }),
  ...[-0.35, 0, 0.35].map((x) => pill(0.13, 0.42, '#d99a4e', [-2.5 + x, 0.68, 1.5], { rot: [1.2, 0.2, 0.3] })),
  box(0.42, 0.5, 0.28, '#4aa58a', [2.35, 0, 1.7], { r: 0.03 }),
  ring(0.12, 0.02, '#fff6e6', [2.35, 0.53, 1.7]),
];
const loaf: Part[] = [
  pill(0.55, 1.05, '#d99a4e', [0, 0, 0], { rot: [0, 0, Math.PI / 2], scale: [0.85, 1, 1] }),
  ...[-0.4, 0, 0.4].map((x) => box(0.09, 0.06, 0.75, '#f7dcae', [x, 0.42, 0], { rot: [0, 0.45, 0], r: 0.03 })),
];
const Flooty: React.FC<HouseProps> = ({ open }) => (
  <>
    <Baked parts={flootyParts} />
    <Moving active={open} fast={1.9} position={[0, 3.75, 0]} run={(g, t, _, k) => { g.position.y = 3.74 + (0.5 - Math.cos(t * 1.9) * 0.5) * (0.08 + k * 0.2); g.rotation.y = Math.sin(t * 0.6) * 0.35; }}>
      <Baked parts={loaf} />
    </Moving>
  </>
);

const clovaParts: Part[] = [
  ...shop({ wall: '#fff3dc', trim: '#8a5a1c', stripe: '#ffb743' }),
  cyl(0.04, 0.04, 1.6, '#5a6377', [-2.9, 0, 1.4]),
  cyl(0.3, 0.34, 0.08, '#5a6377', [-2.9, 0, 1.4]),
];
const outfit = (color: string, angle: number): Part[] =>
  place([box(0.5, 0.62, 0.09, color, [0.55, -0.72, 0], { r: 0.04 }), box(0.7, 0.18, 0.09, color, [0.55, -0.24, 0], { r: 0.05 }), cyl(0.015, 0.015, 0.16, '#5a6377', [0.55, -0.08, 0])], [0, 0, 0], angle);
const rail: Part[] = ['#1768e5', '#f4a9a6', '#3fa58a', '#1d2330', '#e2574c'].flatMap((c, i) => outfit(c, (i / 5) * Math.PI * 2)).concat(ring(0.55, 0.025, '#5a6377', [0, 0.08, 0], { rot: [Math.PI / 2, 0, 0] }));
const hanger: Part[] = [
  ring(0.24, 0.05, '#ffb743', [0, 0.62, 0], { arc: Math.PI * 1.3, rot: [0, 0, -0.4] }),
  box(1.3, 0.1, 0.1, '#ffb743', [-0.52, 0.16, 0], { rot: [0, 0, 0.5], r: 0.05 }),
  box(1.3, 0.1, 0.1, '#ffb743', [0.52, 0.16, 0], { rot: [0, 0, -0.5], r: 0.05 }),
  box(2.1, 0.1, 0.1, '#ffb743', [0, -0.16, 0], { r: 0.05 }),
];
const Clova: React.FC<HouseProps> = ({ open }) => (
  <>
    <Baked parts={clovaParts} />
    <Moving active={open} fast={4} position={[-2.9, 1.6, 1.4]} run={(g, _, dt) => { g.rotation.y += dt * 0.4; }}>
      <Baked parts={rail} />
    </Moving>
    <Moving position={[0, 3.65, 0]} run={(g, t) => { g.rotation.z = Math.sin(t * 1.6) * 0.09; }}>
      <Baked parts={hanger} />
    </Moving>
  </>
);

/** A Mac and an iPad with an actual bridge between them. */
const bridgeParts: Part[] = [
  box(6.6, 0.05, 2.1, '#8fc0e6', [0, 0.02, 0.3], { r: 0.02 }),
  box(1.9, 0.5, 2.4, '#e7edf4', [-2.55, 0, 0.1], { r: 0.1 }),
  box(1.9, 0.5, 2.4, '#e7edf4', [2.55, 0, 0.1], { r: 0.1 }),
  // Mac
  box(2.2, 1.5, 0.14, '#1d2330', [-2.55, 1.3, -0.2], { r: 0.07 }),
  box(2.02, 1.3, 0.04, '#ffffff', [-2.55, 1.4, -0.12], { glow: true, r: 0 }),
  box(0.3, 0.85, 0.12, '#c4ccd8', [-2.55, 0.5, -0.32], { r: 0.03 }),
  box(0.9, 0.07, 0.6, '#c4ccd8', [-2.55, 0.5, -0.2], { r: 0.03 }),
  // iPad
  box(1.35, 1.85, 0.12, '#1d2330', [2.55, 0.62, -0.1], { r: 0.1, rot: [-0.12, 0, 0] }),
  box(1.18, 1.66, 0.04, '#ffffff', [2.55, 0.72, -0.05], { glow: true, r: 0, rot: [-0.12, 0, 0] }),
  // Bridge
  ...Array.from({ length: 9 }, (_, i) => {
    const t = (i + 0.5) / 9;
    return box(0.48, 0.14, 1.15, i % 2 ? '#ffffff' : '#e8eef6', [(t - 0.5) * 3.9, 0.42 + Math.sin(t * Math.PI) * 0.62, 0.3], { rot: [0, 0, Math.cos(t * Math.PI) * 0.45], r: 0.03 });
  }),
  ...[-0.26, 0.86].flatMap((z) => [
    ring(1.55, 0.05, '#1768e5', [0, 0.95, z], { arc: Math.PI }),
    ...[-1, -0.5, 0, 0.5, 1].map((x) => cyl(0.025, 0.025, Math.sqrt(2.4 - x * x) - 0.1, '#1768e5', [x, 0.98, z])),
  ]),
];
const Packet: React.FC<{ offset: number; open: boolean }> = ({ offset, open }) => {
  const at = useRef(offset);
  return (
    <Moving
      active={open}
      fast={2.1}
      run={(g, _, dt) => {
        at.current = (at.current + dt * 0.2) % 1;
        const t = at.current;
        g.position.set((t - 0.5) * 3.9, 0.78 + Math.sin(t * Math.PI) * 0.62, 0.3);
      }}
    >
      <mesh>
        <sphereGeometry args={[0.13, 14, 10]} />
        <meshBasicMaterial color="#1768e5" />
      </mesh>
    </Moving>
  );
};
const Bridge: React.FC<HouseProps> = ({ open }) => (
  <>
    <Baked parts={bridgeParts} />
    {[0, 0.25, 0.5, 0.75].map((o) => <Packet key={o} offset={o} open={open} />)}
  </>
);

/** A pavilion with a study circle. */
const halaqohParts: Part[] = [
  cyl(2.3, 2.4, 0.3, '#ffffff', [0, 0, 0]),
  cyl(2.1, 2.1, 0.04, '#5a9c74', [0, 0.3, 0]),
  ...[0, 1, 2, 3, 4, 5].map((i) => {
    const a = (i / 6) * Math.PI * 2 + 0.52;
    return cyl(0.09, 0.11, 2.4, '#c79a6b', [Math.sin(a) * 2, 0.3, Math.cos(a) * 2]);
  }),
  cone(2.75, 1.35, '#6fae88', [0, 2.7, 0], {}, 6),
  ball(0.17, '#ffb743', [0, 4.12, 0]),
  // Rehal with an open mushaf
  box(0.6, 0.06, 0.4, '#8a6a55', [0, 0.62, 0.05], { rot: [0.3, 0, 0], r: 0.02 }),
  box(0.12, 0.3, 0.3, '#8a6a55', [0, 0.34, 0], { r: 0.02 }),
  box(0.27, 0.05, 0.36, '#ffffff', [-0.14, 0.68, 0.05], { rot: [0.3, 0, 0.14], r: 0.01 }),
  box(0.27, 0.05, 0.36, '#ffffff', [0.14, 0.68, 0.05], { rot: [0.3, 0, -0.14], r: 0.01 }),
];
const KIDS = [0, 1, 2, 3, 4].map((i) => {
  const a = Math.PI * 0.62 + (i / 4) * Math.PI * 0.76;
  return { x: Math.sin(a) * 1.25, z: Math.cos(a) * 1.25, a, parts: person(['#3fa58a', '#ffffff', '#1768e5', '#ffb743', '#e8dff2'][i], ['#e0ad86', '#c98f68', '#d79f78', '#a8704c', '#e0ad86'][i], [0, 0, 0], a + Math.PI, 0.85) };
});
const Halaqoh: React.FC<HouseProps> = ({ open }) => (
  <>
    <Baked parts={halaqohParts} />
    {KIDS.map((k, i) => (
      // Reciting: a slow sway, each on their own beat.
      <Moving key={i} active={open} fast={1.6} position={[k.x, 0.24, k.z]} run={(g, t) => { g.rotation.x = Math.sin(t * 1.4 + i * 1.1) * 0.12; }}>
        <Baked parts={k.parts} />
      </Moving>
    ))}
  </>
);

/** A travel photo studio. */
const everusParts: Part[] = [
  ...shop({ wall: '#fbe4e2', trim: '#b9615c', stripe: '#e58f8c' }),
  box(0.85, 0.72, 0.4, '#b9615c', [-2.45, 0, 1.55], { r: 0.09 }),
  box(0.7, 0.5, 0.36, '#ffb743', [-2.4, 0.72, 1.55], { r: 0.08 }),
  box(0.26, 0.1, 0.08, '#5a6377', [-2.4, 1.22, 1.55], { r: 0.03 }),
];
const camera: Part[] = [
  box(1.6, 1, 0.75, '#1d2330', [0, 0, 0], { r: 0.14 }),
  box(0.6, 0.26, 0.5, '#1d2330', [0, 0.94, 0], { r: 0.08 }),
  cyl(0.4, 0.44, 0.35, '#5a6377', [0, 0.48, 0.32], { rot: [Math.PI / 2, 0, 0] }),
  cyl(0.29, 0.29, 0.04, '#8fc0e6', [0, 0.48, 0.67], { rot: [Math.PI / 2, 0, 0] }),
  box(0.24, 0.14, 0.2, '#e2574c', [0.52, 0.98, 0], { r: 0.04 }),
];
const Polaroid: React.FC<{ x: number; color: string; i: number }> = ({ x, color, i }) => (
  <Moving position={[x, 2.36, 1.95]} run={(g, t) => { g.rotation.z = Math.sin(t * 1.5 + i) * 0.13; }}>
    <mesh position={[0, -0.27, 0]}><boxGeometry args={[0.42, 0.52, 0.03]} /><meshLambertMaterial color="#ffffff" /></mesh>
    <mesh position={[0, -0.23, 0.02]}><planeGeometry args={[0.33, 0.33]} /><meshBasicMaterial color={color} /></mesh>
  </Moving>
);
const Everus: React.FC<HouseProps> = ({ open }) => {
  const flash = useRef<THREE.Mesh>(null);
  return (
    <>
      <Baked parts={everusParts} />
      <Moving
        position={[0, 3.1, 0]}
        run={(g, t) => {
          g.rotation.y = Math.sin(t * 0.7) * 0.5;
          const beat = t % (open ? 1.6 : 4);
          if (flash.current) flash.current.scale.setScalar(beat < 0.16 ? 1 : 0.001);
        }}
      >
        <Baked parts={camera} />
        <mesh ref={flash} position={[0, 1.12, 0.34]}>
          <sphereGeometry args={[0.34, 14, 10]} />
          <meshBasicMaterial color="#fffbe8" />
        </mesh>
      </Moving>
      <Baked parts={polaroidLine} />
      {['#8fc0e6', '#ffb743', '#9fd4bf', '#c9a9dc'].map((c, i) => <Polaroid key={c} color={c} i={i} x={-1.35 + i * 0.6} />)}
    </>
  );
};
const polaroidLine: Part[] = [cyl(0.012, 0.012, 2.9, '#5a6377', [1.05, 2.38, 1.95], { rot: [0, 0, Math.PI / 2] })];

/** An agent on its stage, answering in several languages at once. */
const winstaParts: Part[] = [
  box(4.2, 0.55, 2.8, '#8f5fb0', [0, 0, 0.1], { r: 0.08 }),
  box(4, 3, 0.25, '#f4cbca', [0, 0.55, -1.1], { r: 0.08 }),
  box(3, 1.75, 0.08, '#ffffff', [0, 1.35, -0.95], { glow: true, r: 0 }),
  ...[-1.85, 1.85].map((x) => box(0.5, 3.1, 0.6, '#e2574c', [x, 0.5, -0.75], { r: 0.16 })),
  box(4.5, 0.4, 0.7, '#e2574c', [0, 3.4, -0.85], { r: 0.1 }),
  ...[-1.4, -0.5, 0.5, 1.4].map((x) => ball(0.11, '#ffffff', [x, 0.42, 1.52], { glow: true })),
  // The workflow on the screen: one request, three platforms
  ...[0.42, 0, -0.42].map((y) => box(0.98, 0.05, 0.03, '#aeb8c8', [0.05, 2.2 + y / 2, -0.88], { r: 0, rot: [0, 0, y * 0.98] })),
  ball(0.21, '#1768e5', [-0.72, 2.2, -0.86], { scale: [1, 1, 0.3] }),
  ...['#e2574c', '#ffb743', '#3fa58a'].map((c, i) => box(0.5, 0.3, 0.07, c, [0.85, 2.47 - i * 0.42, -0.87], { r: 0.03 })),
];
const agentBody: Part[] = [
  cyl(0.3, 0.38, 0.12, '#5a6377', [0, 0, 0]),
  box(0.72, 0.72, 0.5, '#ffffff', [0, 0.14, 0], { r: 0.16 }),
  ball(0.09, '#ffb743', [0, 0.52, 0.25], { glow: true }),
  ...[-1, 1].map((s) => pill(0.09, 0.3, '#c4ccd8', [s * 0.47, 0.3, 0.02], { rot: [0, 0, s * 0.35] })),
];
const agentHead: Part[] = [
  box(0.86, 0.62, 0.58, '#ffffff', [0, 0, 0], { r: 0.18 }),
  box(0.66, 0.38, 0.06, '#1d2330', [0, 0.12, 0.28], { r: 0.1 }),
  ...[-0.15, 0.15].map((x) => ball(0.065, '#8fe3ff', [x, 0.31, 0.32], { glow: true })),
  cyl(0.025, 0.025, 0.2, '#5a6377', [0, 0.6, 0]),
  ball(0.08, '#e2574c', [0, 0.84, 0], { glow: true }),
];
/** A speech bubble; the bars are lines of text, and one of them reads from the right. */
const bubble = (color: string, lines: number[], fromRight = false): Part[] => [
  box(1.15, 0.74, 0.16, color, [0, 0, 0], { r: 0.16 }),
  box(0.22, 0.22, 0.14, color, [fromRight ? 0.3 : -0.3, -0.09, 0], { rot: [0, 0, Math.PI / 4], r: 0.02 }),
  ...lines.map((w, i) => box(w, 0.08, 0.04, '#ffffff', [(fromRight ? 1 : -1) * (0.42 - w / 2), 0.5 - i * 0.18, 0.08], { r: 0.03 })),
];
const BUBBLES = [
  { parts: bubble('#1768e5', [0.8, 0.56, 0.7]), at: [-1.35, 3.95, 0.2] },
  { parts: bubble('#3fa58a', [0.7, 0.84, 0.44], true), at: [0.05, 4.5, 0] },
  { parts: bubble('#e59a1c', [0.56, 0.8, 0.62]), at: [1.4, 3.95, 0.2] },
];
const Winsta: React.FC<HouseProps> = ({ open }) => (
  <>
    <Baked parts={winstaParts} />
    <group position={[0, 0.55, 0.6]}>
      <Baked parts={agentBody} />
      <Moving active={open} fast={1.8} position={[0, 0.92, 0]} run={(g, t) => { g.rotation.y = Math.sin(t * 0.9) * 0.4; g.rotation.z = Math.sin(t * 1.7) * 0.05; }}>
        <Baked parts={agentHead} />
      </Moving>
    </group>
    {BUBBLES.map(({ parts, at: [x, y, z] }, i) => (
      // They take turns speaking.
      <Moving key={x} active={open} fast={1.8} position={[x, y, z]} run={(g, t) => { const say = Math.max(0, Math.sin(t * 1.1 - i * 2.1)); g.scale.setScalar(0.8 + say * 0.24); g.position.y = y + say * 0.12; }}>
        <Baked parts={parts} />
      </Moving>
    ))}
  </>
);

/** A reading room with an open book for a roof. */
const SPINES = ['#6b2f45', '#2f5a86', '#efe0c6', '#3f7a4f', '#c8562f', '#c99a2b', '#23606b', '#8c2f2a'];
const bookmindParts: Part[] = [
  ...shop({ wall: '#7a5640', trim: '#4a3226' }),
  // A shelf out on the pavement
  box(1.75, 0.12, 0.6, '#4a3226', [-2.55, 0.05, 1.45], { r: 0.02 }),
  box(1.75, 0.1, 0.6, '#4a3226', [-2.55, 0.98, 1.45], { r: 0.02 }),
  ...[-0.85, 0.85].map((x) => box(0.1, 1.9, 0.6, '#5c3f2e', [-2.55 + x, 0, 1.45], { r: 0.02 })),
  ...SPINES.slice(0, 7).map((c, i) => box(0.18, 0.58 + ((i * 3) % 4) * 0.07, 0.42, c, [-3.2 + i * 0.215, 0.17, 1.47], { r: 0.02 })),
  ...SPINES.slice(2).map((c, i) => box(0.2, 0.5 + ((i * 5) % 3) * 0.08, 0.42, c, [-3.17 + i * 0.235, 1.08, 1.47], { r: 0.02 })),
  // The open book, and its ribbon hanging down the front
  box(1.72, 0.1, 1.5, '#8c2f2a', [-0.86, 3.4, 0.1], { rot: [0.8, 0, -0.16], r: 0.04 }),
  box(1.72, 0.1, 1.5, '#8c2f2a', [0.86, 3.4, 0.1], { rot: [0.8, 0, 0.16], r: 0.04 }),
  box(1.6, 0.2, 1.36, '#f7ecd6', [-0.82, 3.47, 0.16], { rot: [0.8, 0, -0.13], r: 0.05 }),
  box(1.6, 0.2, 1.36, '#f7ecd6', [0.82, 3.47, 0.16], { rot: [0.8, 0, 0.13], r: 0.05 }),
];
const page: Part[] = [
  box(1.5, 0.025, 1.28, '#fffaf0', [0.76, 0, 0], { r: 0 }),
  ...[-0.4, -0.2, 0, 0.2, 0.4].map((z, i) => box(i === 4 ? 0.7 : 1.1, 0.03, 0.045, '#c9b698', [i === 4 ? 0.6 : 0.8, 0.002, z], { r: 0 })),
];
const BookMind: React.FC<HouseProps> = ({ open }) => (
  <>
    <Baked parts={bookmindParts} />
    <group position={[0, 3.66, 0.34]} rotation={[0.8, 0, 0]}>
      {/* A page turns, then somebody reads for a while. */}
      <Moving active={open} fast={1.9} run={(g, t) => { const p = smooth(Math.min(1, (t % 4.2) / 1.7)); g.rotation.z = 0.15 + p * (Math.PI - 0.3); g.position.y = Math.sin(p * Math.PI) * 0.05; }}>
        <Baked parts={page} />
      </Moving>
    </group>
  </>
);

/** A clinic with its rota on the wall outside: empty shifts find a doctor. */
const doclocumParts: Part[] = [
  ...shop({ w: 3.6, wall: '#f2fafb', trim: '#2c8794', stripe: '#6fbcc6' }),
  box(0.34, 1.1, 0.2, '#2c8794', [-0.9, 3.02, 0.5], { r: 0.06 }),
  box(1.1, 0.34, 0.2, '#2c8794', [-0.9, 3.4, 0.5], { r: 0.06 }),
  // The rota
  ...[1.75, 3.35].map((x) => box(0.1, 1, 0.1, '#5a6377', [x, 0, 1.3], { r: 0.02 })),
  box(2, 1.8, 0.14, '#ffffff', [2.55, 0.75, 1.3], { r: 0.07 }),
  box(2, 0.36, 0.17, '#2c8794', [2.55, 2.25, 1.3], { r: 0.06 }),
  ...[0, 1, 2].flatMap((row) => [0, 1, 2, 3].map((c) => box(0.36, 0.36, 0.03, '#dfe9ec', [1.9 + c * 0.435, 0.9 + row * 0.44, 1.38], { r: 0.02 }))),
];
const doctor: Part[] = [
  ...person('#ffffff', '#c98f68', [0, 0, 0], 0, 1.15),
  ring(0.13, 0.022, '#2c8794', [0, 0.72, 0.13], { arc: Math.PI, rot: [0, 0, Math.PI] }),
  box(0.2, 0.26, 0.05, '#ffb743', [0.24, 0.42, 0.14], { r: 0.02 }),
];
/** Shifts still open this morning, in the order they get filled. */
const SHIFTS: { slot: [number, number]; color: string }[] = [
  { slot: [1, 2], color: '#3fa58a' },
  { slot: [3, 1], color: '#ffb743' },
  { slot: [0, 1], color: '#6d8fe0' },
  { slot: [2, 0], color: '#3fa58a' },
  { slot: [3, 2], color: '#e58f8c' },
  { slot: [1, 0], color: '#ffb743' },
];
const Doclocum: React.FC<HouseProps> = ({ open }) => (
  <>
    <Baked parts={doclocumParts} />
    {SHIFTS.map(({ slot: [c, row], color }, i) => (
      <Moving
        key={i}
        active={open}
        fast={1.8}
        position={[1.9 + c * 0.435, 1.08 + row * 0.44, 1.42]}
        run={(g, t) => {
          const at = t % 9;
          const p = THREE.MathUtils.clamp((at - 0.6 - i * 0.9) * 3, 0, 1) * THREE.MathUtils.clamp((8.8 - at) * 4, 0, 1);
          g.scale.setScalar(Math.max(0.001, smooth(p) * (1 + Math.sin(p * Math.PI) * 0.25)));
        }}
      >
        <mesh><boxGeometry args={[0.34, 0.34, 0.05]} /><meshLambertMaterial color={color} /></mesh>
      </Moving>
    ))}
    {/* The locum, on the way from the rota to the door and back. */}
    <Moving
      active={open}
      fast={1.5}
      position={[0.6, 0.02, 2.25]}
      run={(g, t) => {
        const turnAround = Math.cos(t * 0.5);
        g.position.x = 0.75 + Math.sin(t * 0.5) * 1.15;
        g.position.y = 0.02 + Math.abs(Math.sin(t * 4)) * 0.05 * Math.min(1, Math.abs(turnAround) * 2);
        g.rotation.y = THREE.MathUtils.clamp(turnAround * 3, -1, 1) * 1.35;
      }}
    >
      <Baked parts={doctor} />
    </Moving>
  </>
);

/** Cosmetics counter with an oversized lipstick. */
const noxioParts: Part[] = [
  ...shop({ wall: '#f1e8fa', trim: '#8d79c9', stripe: '#b9a5e0' }),
  // Bottle and jar
  box(0.62, 0.95, 0.42, '#f4a9a6', [-2.5, 0, 1.45], { r: 0.1 }),
  cyl(0.13, 0.13, 0.3, '#ffffff', [-2.5, 0.95, 1.45]),
  cyl(0.36, 0.36, 0.34, '#ffffff', [2.45, 0, 1.6]),
  cyl(0.38, 0.38, 0.16, '#ffb743', [2.45, 0.34, 1.6]),
];
const lipstickCase: Part[] = [cyl(0.46, 0.46, 0.75, '#1d2330', [0, 0, 0]), cyl(0.4, 0.4, 0.3, '#ffc23d', [0, 0.75, 0])];
const lipstick: Part[] = [cyl(0.3, 0.3, 0.75, '#e2574c', [0, 0, 0]), ball(0.3, '#e2574c', [0, 0.75, 0], { scale: [1, 1.1, 1] })];
const Noxio: React.FC<HouseProps> = ({ open }) => (
  <>
    <Baked parts={noxioParts} />
    <group position={[0, 3.05, 0]}>
      <Baked parts={lipstickCase} />
      <Moving active={open} fast={2.2} run={(g, t) => { g.position.y = 0.55 + (0.5 + Math.sin(t) * 0.5) * 0.5; }}>
        <Baked parts={lipstick} />
      </Moving>
    </group>
  </>
);

/** The depot where the town's own bus line lives. */
const depotParts: Part[] = [
  box(5, 0.16, 3, '#ffffff', [0, 0, 0], { r: 0.05 }),
  box(4.7, 2.9, 0.2, '#dff1ea', [0, 0.16, -1.2], { r: 0.05 }),
  ...[-2.25, 2.25].map((x) => box(0.22, 2.9, 2.5, '#dff1ea', [x, 0.16, 0], { r: 0.05 })),
  box(5.1, 0.24, 2.9, '#1768e5', [0, 3.06, 0], { r: 0.08 }),
  // Route screen
  box(2.9, 1.5, 0.1, '#1d2330', [0, 1.2, -1.05], { r: 0.04 }),
  ...[[-1.1, 1.5], [-0.5, 2.1], [0.2, 1.75], [0.9, 2.3]].map(([x, y]) => ball(0.09, '#ffffff', [x, y, -0.98], { glow: true })),
  box(0.9, 0.05, 0.04, '#ffb743', [-0.8, 1.78, -0.98], { rot: [0, 0, 0.78], r: 0 }),
  box(0.8, 0.05, 0.04, '#ffb743', [-0.15, 1.9, -0.98], { rot: [0, 0, -0.46], r: 0 }),
  box(0.88, 0.05, 0.04, '#ffb743', [0.55, 2, -0.98], { rot: [0, 0, 0.66], r: 0 }),
  ...[-1.5, 1.5].map((x) => box(0.5, 0.1, 0.1, '#ffffff', [x, 2.9, 0.4], { glow: true, r: 0 })),
];
const miniBus = (color: string): Part[] => [
  box(1.5, 0.62, 0.74, color, [0, 0.16, 0], { r: 0.14 }),
  box(1.42, 0.36, 0.68, '#dff0ff', [0, 0.66, 0], { r: 0.1 }),
  box(1.5, 0.12, 0.74, '#ffffff', [0, 1, 0], { r: 0.05 }),
  ...[-0.45, 0.45].flatMap((x) => [-0.34, 0.34].map((z) => cyl(0.17, 0.17, 0.1, '#1d2330', [x, 0.17, z - 0.05], { rot: [Math.PI / 2, 0, 0] }))),
];
const Depot: React.FC<HouseProps> = ({ open }) => {
  const [a, b] = depotBuses;
  return (
    <>
      <Baked parts={depotParts} />
      {[a, b].map((parts, i) => (
        <Moving key={i} active={open} fast={2} position={[i ? 1 : -1, 0.16, 0.5]} run={(g, t) => { g.position.z = 0.4 + smooth(Math.sin(t * 0.55 + i * Math.PI) * 1.3) * 1.1; }}>
          <group rotation={[0, -Math.PI / 2, 0]}><Baked parts={parts} /></group>
        </Moving>
      ))}
    </>
  );
};
const depotBuses = [miniBus('#3fa58a'), miniBus('#ffb743')];

/** Three lanes at the gate: allow, block, escalate. */
const gateParts: Part[] = [
  box(5.4, 0.14, 2.8, '#ffffff', [0, 0, 0.2], { r: 0.05 }),
  box(0.7, 3.2, 0.9, '#8d79c9', [-2.2, 0.14, -0.2], { r: 0.1 }),
  box(0.7, 3.2, 0.9, '#8d79c9', [2.2, 0.14, -0.2], { r: 0.1 }),
  box(5.3, 0.75, 1.05, '#6d5aa8', [0, 3.3, -0.2], { r: 0.12 }),
  ...[-2.45, -1.95, 1.95, 2.45].map((x) => box(0.32, 0.4, 0.5, '#6d5aa8', [x, 4.05, -0.2], { r: 0.05 })),
  // Guard booth
  box(1, 1.75, 1, '#e8dff2', [1.15, 0.14, 0.35], { r: 0.08 }),
  box(1.15, 0.15, 1.15, '#6d5aa8', [1.15, 1.89, 0.35], { r: 0.05 }),
  box(0.62, 0.55, 0.05, '#ffffff', [1.15, 1.05, 0.86], { glow: true, r: 0 }),
];
const VERDICTS = ['#3fa58a', '#e2574c', '#ffb743'];
const visitorParts = [person('#8fb8ea', '#d79f78', [0, 0, 0], -Math.PI / 2, 0.95), person('#4a5162', '#7d8496', [0, 0, 0], -Math.PI / 2, 0.95), person('#ffffff', '#c98f68', [0, 0, 0], -Math.PI / 2, 0.95)];
const barrier: Part[] = [box(2.1, 0.13, 0.11, '#ffffff', [-1.05, 0, 0], { r: 0.03 }), ...[-0.4, -1, -1.6].map((x) => box(0.28, 0.135, 0.115, '#e2574c', [x, 0, 0], { r: 0.01 }))];
const Gate: React.FC<HouseProps> = ({ open }) => {
  const arm = useRef<THREE.Group>(null);
  const lights = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const visitors = useRef<(THREE.Group | null)[]>([]);
  const time = useRef(0);
  const run = (_: THREE.Group, __: number, dt: number) => {
    time.current += dt * 0.8;
    const turnLength = 4.2;
    const verdict = Math.floor(time.current / turnLength) % 3;
    const t = (time.current % turnLength) / turnLength;
    const decided = t > 0.4;
    // One walks through, one turns back, one is taken to the booth.
    const x = !decided ? -2.9 + smooth(t / 0.38) * 1.7 : verdict === 0 ? -1.2 + smooth((t - 0.5) / 0.5) * 5 : verdict === 1 ? -1.2 - smooth((t - 0.55) / 0.45) * 2.6 : -1.2 + smooth((t - 0.5) / 0.3) * 1.35;
    visitors.current.forEach((v, i) => {
      if (!v) return;
      v.visible = i === verdict;
      v.position.set(x, 0.14 + Math.abs(Math.sin(time.current * 7)) * 0.05, 1.25);
      v.rotation.y = decided && verdict === 1 && t > 0.55 ? 0 : Math.PI;
      const edge = Math.min(1, t * 9, (1 - t) * 9);
      v.scale.setScalar(Math.max(0.001, edge));
    });
    if (arm.current) arm.current.rotation.z = THREE.MathUtils.damp(arm.current.rotation.z, decided && verdict === 0 ? -1.25 : 0, 7, dt);
    lights.current.forEach((m, i) => m?.color.set(decided && i === verdict ? VERDICTS[i] : '#4d5468'));
  };
  return (
    <>
      <Baked parts={gateParts} />
      <Moving run={run} active={open} fast={1.5}>
        <group ref={arm} position={[0.65, 0.85, 1.25]}><Baked parts={barrier} /></group>
        {visitorParts.map((parts, i) => (
          <group key={i} ref={(el) => { visitors.current[i] = el; }}><Baked parts={parts} /></group>
        ))}
        {VERDICTS.map((_, i) => (
          <mesh key={i} position={[-0.6 + i * 0.6, 3.05, 0.2]}>
            <sphereGeometry args={[0.2, 18, 14]} />
            <meshBasicMaterial ref={(m) => { lights.current[i] = m; }} color="#4d5468" />
          </mesh>
        ))}
      </Moving>
    </>
  );
};

/** An observatory with the planet it renders. */
const cosmosParts: Part[] = [
  cyl(1.9, 2, 1.9, '#e9f4ef', [0, 0, -0.2]),
  cyl(2, 2, 0.16, '#3fa58a', [0, 1.9, -0.2]),
  dome(1.85, '#cfd9ea', [0, 2.02, -0.2]),
  box(0.8, 1.3, 0.2, '#3fa58a', [0, 0.05, 1.72], { r: 0.05 }),
  box(0.5, 0.9, 0.05, '#ffffff', [0, 0.25, 1.83], { glow: true, r: 0 }),
  ...[-1, 1].map((s) => cyl(0.22, 0.22, 0.05, '#ffffff', [s * 1.15, 1.15, 1.42], { rot: [Math.PI / 2, 0, -s * 0.62], glow: true })),
  // Telescope through the dome
  cyl(0.3, 0.36, 1.9, '#1d2330', [0.5, 3, 0.35], { rot: [0.7, 0, -0.35] }),
  cyl(0.36, 0.36, 0.14, '#ffb743', [-0.02 + 1.1, 4.42, 1.5], { rot: [0.7, 0, -0.35] }),
];
const planet: Part[] = [
  ball(0.85, '#3d86d8', [0, 0, 0]),
  ball(0.4, '#6fbf8a', [0.42, 0.34, 0.5], { scale: [1.1, 0.8, 0.6] }),
  ball(0.36, '#6fbf8a', [-0.5, -0.15, 0.5], { scale: [0.8, 1.2, 0.6] }),
  ball(0.42, '#6fbf8a', [0.1, -0.3, -0.62], { scale: [1.2, 0.9, 0.5] }),
  ball(0.3, '#ffffff', [0, 0.76, 0], { scale: [1.4, 0.4, 1.4] }),
  ring(1.25, 0.03, '#ffb743', [0, 0, 0], { rot: [1.25, 0.2, 0] }),
];
const Cosmos: React.FC<HouseProps> = ({ open }) => (
  <>
    <Baked parts={cosmosParts} />
    <Moving active={open} fast={2.6} position={[-2.2, 3.9, 0.6]} run={(g, t, dt) => { g.rotation.y += dt * 0.45; g.position.y = 3.9 + Math.sin(t) * 0.12; }}>
      <Baked parts={planet} />
    </Moving>
  </>
);

/** Pit wall and a small circuit. */
const f1Parts: Part[] = [
  box(4.4, 2.5, 1.5, '#fff1d3', [0, 0, -1.25], { r: 0.08 }),
  box(4.7, 0.3, 1.8, '#e2574c', [0, 2.5, -1.25], { r: 0.08 }),
  ...[-1.35, 0, 1.35].map((x) => box(1.1, 0.75, 0.06, '#ffffff', [x, 1.45, -0.5], { glow: true, r: 0 })),
  ...[-1.35, 0, 1.35].map((x) => box(1.15, 1.15, 0.05, '#5a6377', [x, 0.05, -0.5], { r: 0.02 })),
  ...Array.from({ length: 12 }, (_, i) => box(0.24, 0.24, 0.05, i % 2 ? '#1d2330' : '#ffffff', [-1.32 + (i % 6) * 0.24 - 0.5, 2.95 + Math.floor(i / 6) * 0.24, -1.1], { r: 0 })),
  cyl(0.04, 0.04, 0.85, '#5a6377', [-1.95, 2.8, -1.1]),
  cyl(2.35, 2.35, 0.05, '#565e72', [0, 0.01, 1.25], { scale: [1, 1, 0.55] }),
  cyl(1.6, 1.6, 0.07, '#9ecb8f', [0, 0.01, 1.25], { scale: [1, 1, 0.42] }),
];
const f1Car = (color: string): Part[] => [
  box(1, 0.16, 0.26, color, [0, 0.12, 0], { r: 0.06 }),
  box(0.42, 0.16, 0.36, color, [-0.1, 0.14, 0], { r: 0.06 }),
  box(0.12, 0.06, 0.52, '#1d2330', [0.48, 0.1, 0], { r: 0.02 }),
  box(0.1, 0.22, 0.5, '#1d2330', [-0.46, 0.22, 0], { r: 0.02 }),
  ball(0.1, '#ffffff', [0.05, 0.34, 0]),
  ...[-0.3, 0.32].flatMap((x) => [-0.2, 0.2].map((z) => cyl(0.12, 0.12, 0.1, '#1d2330', [x, 0.12, z - 0.05], { rot: [Math.PI / 2, 0, 0] }))),
];
const f1Cars = [f1Car('#e2574c'), f1Car('#1768e5')];
const Racer: React.FC<{ i: number; open: boolean }> = ({ i, open }) => {
  const a = useRef(i * 2.2);
  return (
    <Moving
      active={open}
      fast={1.6}
      run={(g, _, dt) => {
        // Brakes for the tight ends, flat out along the straights.
        a.current -= dt * 1.7 * (1 - i * 0.07) * (0.72 + 0.5 * Math.sin(a.current) ** 2);
        const s = Math.sin(a.current);
        const c = Math.cos(a.current);
        g.position.set(c * 1.98, 0.06, 1.25 + s * 0.98);
        // Heading along the ellipse, travelling clockwise.
        g.rotation.y = Math.atan2(c * 0.98, s * 1.98);
      }}
    >
      <Baked parts={f1Cars[i]} />
    </Moving>
  );
};
const F1: React.FC<HouseProps> = ({ open }) => (
  <>
    <Baked parts={f1Parts} />
    {[0, 1].map((i) => <Racer key={i} i={i} open={open} />)}
  </>
);

/** A playroom where faces show how you feel. */
const auraParts: Part[] = [
  box(4.4, 0.18, 2.9, '#ffffff', [0, 0, 0], { r: 0.06 }),
  box(3.4, 2.2, 1.9, '#dbe8f5', [0, 0.18, -0.35], { r: 0.12 }),
  gable(3.9, 1.35, 2.2, '#8d79c9', [0, 2.38, -0.35]),
  box(0.8, 1.35, 0.06, '#ffb743', [0.95, 0.18, 0.61], { r: 0.03 }),
  cyl(0.4, 0.4, 0.05, '#ffffff', [-0.6, 1.4, 0.6], { rot: [Math.PI / 2, 0, 0], glow: true }),
  box(0.55, 0.55, 0.55, '#e2574c', [-1.75, 0.18, 1.05], { r: 0.06, rot: [0, 0.3, 0] }),
  box(0.55, 0.55, 0.55, '#ffb743', [-1.1, 0.18, 1.2], { r: 0.06, rot: [0, -0.2, 0] }),
  box(0.5, 0.5, 0.5, '#3fa58a', [-1.42, 0.73, 1.1], { r: 0.06, rot: [0, 0.6, 0] }),
  ...person('#f4a9a6', '#e0ad86', [0.05, 0.18, 1.15], 0, 0.8),
];
const face = (color: string, mood: 'happy' | 'calm' | 'sad'): Part[] => [
  ball(0.52, color, [0, 0, 0]),
  ball(0.065, '#1d2330', [-0.17, 0.12, 0.48]),
  ball(0.065, '#1d2330', [0.17, 0.12, 0.48]),
  mood === 'calm'
    ? box(0.26, 0.045, 0.04, '#1d2330', [0, -0.18, 0.47], { r: 0.01 })
    : ring(0.15, 0.026, '#1d2330', [0, mood === 'happy' ? -0.08 : -0.26, 0.47], { arc: Math.PI, rot: [0, 0, mood === 'happy' ? Math.PI : 0] }),
  cyl(0.012, 0.012, 1.3, '#5a6377', [0, -1.75, 0]),
];
const FACES = [face('#ffd45e', 'happy'), face('#8fc0e6', 'sad'), face('#9fd4bf', 'calm')];
const Aura: React.FC<HouseProps> = ({ open }) => (
  <>
    <Baked parts={auraParts} />
    {FACES.map((parts, i) => (
      <Moving key={i} position={[-1.3 + i * 1.3, 4.7 + (i % 2) * 0.45, 0.1]} active={open} fast={1.8} run={(g, t, _, k) => { g.position.y = 4.65 + (i % 2) * 0.45 + Math.sin(t * 1.1 + i * 1.7) * (0.12 + k * 0.14); g.position.x = -1.3 + i * 1.3 + Math.sin(t * 0.8 + i) * 0.09; g.rotation.z = -Math.sin(t * 0.8 + i) * 0.1; }}>
        <Baked parts={parts} />
      </Moving>
    ))}
  </>
);

/** A clinic with a lightbox you can read from the road. */
const clinicParts: Part[] = [
  ...shop({ w: 3.7, wall: '#f4faf6', trim: '#5a9c74' }),
  box(0.95, 0.3, 0.14, '#e2574c', [1.1, 3.55, 0.9], { r: 0.05 }),
  box(0.3, 0.95, 0.14, '#e2574c', [1.1, 3.22, 0.9], { r: 0.05 }),
  // Lightbox on its stand
  box(0.1, 1, 0.1, '#5a6377', [-3.05, 0, 1.3], { r: 0.02 }),
  box(0.1, 1, 0.1, '#5a6377', [-1.95, 0, 1.3], { r: 0.02 }),
  box(1.7, 1.95, 0.16, '#1d2330', [-2.5, 0.85, 1.3], { r: 0.07 }),
];
const lungs: Part[] = [
  ball(0.32, '#dbe8f5', [-0.32, 0, 0], { scale: [0.85, 1.7, 0.16] }),
  ball(0.32, '#dbe8f5', [0.32, 0, 0], { scale: [0.85, 1.7, 0.16] }),
  box(0.07, 1.35, 0.05, '#9fb3c9', [0, -0.62, 0.02], { r: 0.01 }),
  ...[-0.4, -0.13, 0.14, 0.41].map((y) => box(1.2, 0.035, 0.03, '#9fb3c9', [0, y, 0.06], { r: 0 })),
];
const Clinic: React.FC<HouseProps> = ({ open }) => {
  const heat = useRef<THREE.MeshBasicMaterial>(null);
  return (
    <>
      <Baked parts={clinicParts} />
      <group position={[-2.5, 1.83, 1.4]}>
        <Baked parts={lungs} shadow={false} />
        {/* Grad-CAM: the heatmap breathing over the opacity it found. */}
        <Moving active={open} fast={2} position={[0.33, -0.22, 0.1]} run={(g, t) => { const p = 0.5 + Math.sin(t * 1.4) * 0.5; g.scale.setScalar(0.75 + p * 0.45); if (heat.current) heat.current.opacity = 0.45 + p * 0.45; }}>
          <mesh><circleGeometry args={[0.24, 24]} /><meshBasicMaterial ref={heat} color="#ff7a45" transparent depthWrite={false} /></mesh>
          <mesh position={[0, 0, 0.01]}><circleGeometry args={[0.12, 20]} /><meshBasicMaterial color="#ffd45e" transparent opacity={0.9} depthWrite={false} /></mesh>
        </Moving>
      </group>
    </>
  );
};

/* ── The street ──────────────────────────────────────────────────────────── */

interface Design {
  Building: React.FC<HouseProps>;
  sign: { y: number; z: number; width?: number; background: string; color?: string };
  tap: [number, number];
}
const DESIGNS: Record<string, Design> = {
  flooty: { Building: Flooty, sign: { y: 2.5, z: 1.34, background: '#4aa58a' }, tap: [4.4, 4.4] },
  clova: { Building: Clova, sign: { y: 2.5, z: 1.34, background: '#8a5a1c' }, tap: [4.4, 4.4] },
  macbridge: { Building: Bridge, sign: { y: 3.05, z: 0.3, background: '#1768e5' }, tap: [6.4, 3.4] },
  myhalaqoh: { Building: Halaqoh, sign: { y: 2.34, z: 2.5, background: '#4d8a66' }, tap: [4.4, 4.2] },
  everus: { Building: Everus, sign: { y: 2.62, z: 1.34, background: '#b9615c' }, tap: [4.4, 4.4] },
  bookmind: { Building: BookMind, sign: { y: 2.5, z: 1.34, background: '#4a3226' }, tap: [4.4, 4.2] },
  doclocum: { Building: Doclocum, sign: { y: 2.5, z: 1.34, background: '#2c8794' }, tap: [5.2, 4.2] },
  winsta: { Building: Winsta, sign: { y: 3.6, z: -0.42, background: '#1d2330' }, tap: [4.6, 5] },
  'noxio-commerce': { Building: Noxio, sign: { y: 2.5, z: 1.34, background: '#8d79c9' }, tap: [4.4, 4.6] },
  angkutkita: { Building: Depot, sign: { y: 3.55, z: 1.4, background: '#1768e5' }, tap: [5, 3.8] },
  guardbench: { Building: Gate, sign: { y: 3.68, z: 0.4, background: '#1d2330' }, tap: [5.2, 4.3] },
  'cosmos-motion': { Building: Cosmos, sign: { y: 1.62, z: 2.05, background: '#1d2330' }, tap: [5, 4.8] },
  'f1-race-intelligence': { Building: F1, sign: { y: 2.65, z: -0.3, background: '#1d2330' }, tap: [4.8, 3.4] },
  'aura-plus': { Building: Aura, sign: { y: 2.72, z: 0.82, background: '#6d5aa8' }, tap: [4.4, 5.2] },
  'hybrid-densenet-pneumonia': { Building: Clinic, sign: { y: 2.5, z: 1.34, background: '#5a9c74' }, tap: [5.4, 4] },
};
const SHORT_NAME: Record<string, string> = {
  'f1-race-intelligence': 'F1 Race Intelligence',
  'noxio-commerce': 'Noxio',
  'hybrid-densenet-pneumonia': 'DenseNet X-ray clinic',
};
const greens = [tree([2.9, 0, -1.6], '#58a98f', 1.15), tree([-2.8, 0, -1.9], '#6fbba1', 1.3)];

/** The app itself, running on a phone outside its shop. */
const AppPhone: React.FC<{ app: StoreRelease; open: boolean }> = ({ app, open }) => {
  const near = useApproached(0.45);
  const [shot, setShot] = useState(0);
  const turnAt = useRef(-10);
  const swapped = useRef(true);
  const wanted = useRef(false);
  const lift = useRef<Glide | null>(null);
  if (!near) return null;
  const run = (g: THREE.Group, t: number, dt: number) => {
    if (wanted.current) {
      wanted.current = false;
      turnAt.current = t;
      swapped.current = false;
    }
    const p = (t - turnAt.current) / 1;
    if (!swapped.current && p > 0.5) {
      swapped.current = true;
      setShot((s) => (s + 1) % app.shots.length);
    }
    lift.current ??= new Glide();
    const k = lift.current.to(open ? 1 : 0, 0.55, dt);
    const flip = p > 0 && p < 1 ? Math.sin(p * Math.PI) : 0;
    g.position.set(2.55 - k * 0.15, 1.12 + k * 0.62 + Math.sin(t * 1.4) * 0.04 + flip * 0.16, 1.9 + k * 0.5);
    g.rotation.y = -0.18 + (p > 0 && p < 1 ? smooth(p) * Math.PI * 2 : 0) + Math.sin(t * 0.8) * 0.08;
    g.scale.setScalar(0.92 + k * 0.62);
  };
  return (
    <>
      <Moving position={[2.55, 1.12, 1.9]} run={run}>
        <Suspense fallback={null}>
          <PhoneModel shot={app.shots[shot]} color={app.surface} />
        </Suspense>
      </Moving>
      <Tap size={open ? [1.8, 3.4, 0.6] : [1.2, 2.2, 0.6]} position={[2.45, 0.1, 2.3]} onTap={() => { wanted.current = true; }} />
    </>
  );
};

export const Street: React.FC<{ open?: string; go: (hash: string) => void }> = ({ open, go }) => (
  <>
    {HOUSES.map(({ slug, at }, i) => {
      const { Building, sign, tap } = DESIGNS[slug];
      const project = projectCaseStudies.find((p) => p.slug === slug)!;
      const app = storeReleases.find((r) => r.caseSlug === slug);
      const name = SHORT_NAME[slug] ?? project.title;
      return (
        <Plot key={slug} at={at}>
          <group scale={0.86}>
            <Building open={open === slug} />
            <Baked parts={greens[i % 2]} />
            <Sign
              text={name}
              icon={app?.icon}
              position={[0, sign.y, sign.z]}
              width={sign.width ?? Math.min(3.1, 0.75 + name.length * 0.19 + (app ? 0.4 : 0))}
              height={0.52}
              background={sign.background}
              color={sign.color}
            />
            <Tap size={[tap[0], tap[1], 2.9]} position={[0, 0, 0]} onTap={() => go(`#project/${slug}`)} />
            {app && <AppPhone app={app} open={open === slug} />}
          </group>
        </Plot>
      );
    })}
  </>
);
