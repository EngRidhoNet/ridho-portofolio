import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ball, box, cyl, person, place, type Part } from './bake';
import { Baked } from './Kit';
import { CAR_LANE, LINE, ROAD, polar, turn } from './layout';
import { signals } from './signals';

/* Townspeople, traffic and birds: nothing here is content, it just never stands still. */

/* ── People out for a walk ───────────────────────────────────────────────── */

const SHIRTS = ['#e2574c', '#3fa58a', '#ffb743', '#8d79c9', '#f4a9a6', '#ffffff', '#4a6fa5'];
const SKINS = ['#c98f68', '#e0ad86', '#a8704c', '#d79f78'];
const HAIRS = ['#2b2530', '#3a2a22', '#1d2330'];

const PEOPLE = Array.from({ length: 14 }, (_, i) => {
  // Most stroll along the pavement; a few jog by the water, the other way.
  const jogger = i % 5 === 4;
  return {
    from: i * 0.4488 + ((i * 7) % 5) * 0.06,
    r: jogger ? ROAD + 2.15 : LINE + 3.45,
    speed: jogger ? -2.7 : 0.95,
    size: 0.92 + ((i * 3) % 4) * 0.05,
    beat: i * 1.7,
  };
});

const root = new THREE.Object3D();
const limb = new THREE.Object3D();
const matrix = new THREE.Matrix4();
const GONE = new THREE.Matrix4().makeScale(0, 0, 0);

const Strollers: React.FC = () => {
  const torso = useRef<THREE.InstancedMesh>(null);
  const head = useRef<THREE.InstancedMesh>(null);
  const hair = useRef<THREE.InstancedMesh>(null);
  const legs = useRef<THREE.InstancedMesh>(null);
  const arms = useRef<THREE.InstancedMesh>(null);
  const walked = useRef(0);

  // Limbs hang from their joint.
  const [leg, arm] = useMemo(
    () => [new THREE.CapsuleGeometry(0.075, 0.24, 4, 8).translate(0, -0.17, 0), new THREE.CapsuleGeometry(0.055, 0.22, 4, 8).translate(0, -0.14, 0)],
    []
  );

  useLayoutEffect(() => {
    const color = new THREE.Color();
    PEOPLE.forEach((_, i) => {
      const shirt = SHIRTS[(i * 3) % SHIRTS.length];
      torso.current?.setColorAt(i, color.set(shirt));
      head.current?.setColorAt(i, color.set(SKINS[i % SKINS.length]));
      hair.current?.setColorAt(i, color.set(HAIRS[i % HAIRS.length]));
      [0, 1].forEach((s) => {
        arms.current?.setColorAt(i * 2 + s, color.set(shirt));
        legs.current?.setColorAt(i * 2 + s, color.set(i % 2 ? '#2c3444' : '#5a6377'));
      });
    });
  }, []);

  useFrame(() => {
    walked.current += signals.dt;
    const t = walked.current;
    PEOPLE.forEach((p, i) => {
      const a = p.from + (p.speed * t) / p.r;
      const parts = [torso.current, head.current, hair.current];
      if (Math.abs(turn(a - signals.camera)) > 0.75 && !signals.map) {
        parts.forEach((m) => m?.setMatrixAt(i, GONE));
        [0, 1].forEach((s) => {
          legs.current?.setMatrixAt(i * 2 + s, GONE);
          arms.current?.setMatrixAt(i * 2 + s, GONE);
        });
        return;
      }
      const run = Math.abs(p.speed) > 2;
      const phase = Math.abs(p.speed) * t * (run ? 4.2 : 6.4) + p.beat;
      const swing = Math.sin(phase);
      root.position.set(...polar(a, p.r, 0.03 + Math.abs(Math.cos(phase)) * (run ? 0.07 : 0.022)));
      root.rotation.set(0, a + (p.speed > 0 ? Math.PI / 2 : -Math.PI / 2), 0);
      root.scale.setScalar(p.size);
      root.updateMatrix();

      const put = (mesh: THREE.InstancedMesh | null, index: number, x: number, y: number, z: number, rx: number, rz = 0) => {
        limb.position.set(x, y, z);
        limb.rotation.set(rx, 0, rz);
        limb.updateMatrix();
        mesh?.setMatrixAt(index, matrix.multiplyMatrices(root.matrix, limb.matrix));
      };
      const lean = run ? 0.16 : 0.05;
      put(torso.current, i, 0, 0.66, 0.02, lean, Math.cos(phase) * 0.03);
      put(head.current, i, 0, 1.12, run ? 0.09 : 0.04, 0);
      put(hair.current, i, 0, 1.15, run ? 0.07 : 0.02, -0.35);
      [-1, 1].forEach((side, s) => {
        put(legs.current, i * 2 + s, side * 0.09, 0.42, 0, -swing * side * (run ? 0.85 : 0.52));
        put(arms.current, i * 2 + s, side * 0.22, 0.84, 0.02, swing * side * (run ? 0.9 : 0.5), side * 0.12);
      });
    });
    [torso, head, hair, legs, arms].forEach((m) => {
      if (m.current) m.current.instanceMatrix.needsUpdate = true;
    });
  });

  const n = PEOPLE.length;
  return (
    <>
      <instancedMesh ref={torso} args={[undefined, undefined, n]} frustumCulled={false} castShadow>
        <capsuleGeometry args={[0.18, 0.26, 5, 12]} />
        <meshLambertMaterial />
      </instancedMesh>
      <instancedMesh ref={head} args={[undefined, undefined, n]} frustumCulled={false} castShadow>
        <sphereGeometry args={[0.19, 14, 11]} />
        <meshLambertMaterial />
      </instancedMesh>
      <instancedMesh ref={hair} args={[undefined, undefined, n]} frustumCulled={false}>
        <sphereGeometry args={[0.205, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshLambertMaterial side={THREE.DoubleSide} />
      </instancedMesh>
      <instancedMesh ref={legs} args={[leg, undefined, n * 2]} frustumCulled={false} castShadow>
        <meshLambertMaterial />
      </instancedMesh>
      <instancedMesh ref={arms} args={[arm, undefined, n * 2]} frustumCulled={false}>
        <meshLambertMaterial />
      </instancedMesh>
    </>
  );
};

/* ── Traffic in the other lane ───────────────────────────────────────────── */

const tyre = (x: number, r = 0.19): Part[] => [0.38, -0.38].map((z) => cyl(r, r, 0.12, '#1d2330', [x, r, z - 0.06], { rot: [Math.PI / 2, 0, 0] }));
const lamps = (x: number, y: number): Part[] => [0.26, -0.26].map((z) => ball(0.075, '#ffffff', [x, y, z], { glow: true }));

const city = (color: string): Part[] => [
  box(1.9, 0.44, 0.9, color, [0, 0.16, 0], { r: 0.15 }),
  box(1.05, 0.4, 0.78, '#cfe0ee', [-0.08, 0.54, 0], { r: 0.13 }),
  box(0.86, 0.07, 0.72, color, [-0.08, 0.91, 0], { r: 0.03 }),
  ...tyre(-0.58),
  ...tyre(0.58),
  ...lamps(0.93, 0.42),
];
const scooter = (shirt: string): Part[] => [
  box(0.95, 0.16, 0.2, shirt, [-0.05, 0.28, 0], { r: 0.07 }),
  box(0.12, 0.55, 0.16, shirt, [0.36, 0.28, 0], { r: 0.05, rot: [0, 0, 0.25] }),
  cyl(0.025, 0.025, 0.5, '#1d2330', [0.28, 0.84, -0.25], { rot: [Math.PI / 2, 0, 0] }),
  ...[-0.42, 0.46].map((x) => cyl(0.18, 0.18, 0.1, '#1d2330', [x, 0.18, -0.05], { rot: [Math.PI / 2, 0, 0] })),
  ball(0.07, '#ffffff', [0.46, 0.68, 0], { glow: true }),
  ...place(person('#2c3444', '#c98f68', [0, 0, 0], Math.PI / 2, 0.95), [-0.12, 0.22, 0]),
  // Helmet on, always.
  ball(0.255, '#ffb743', [-0.13, 1.07, 0], { scale: [1, 0.92, 1] }),
];
const van = (color: string): Part[] => [
  box(2.3, 0.62, 0.96, color, [0, 0.18, 0], { r: 0.15 }),
  box(2.05, 0.46, 0.86, '#cfe0ee', [-0.06, 0.74, 0], { r: 0.12 }),
  box(2.15, 0.1, 0.92, '#ffffff', [-0.06, 1.16, 0], { r: 0.04 }),
  ...tyre(-0.7, 0.21),
  ...tyre(0.7, 0.21),
  ...lamps(1.13, 0.48),
];

const TRAFFIC: { parts: Part[]; from: number }[] = [
  { parts: city('#f4a9a6'), from: 0.55 },
  { parts: scooter('#3fa58a'), from: 1.32 },
  { parts: van('#3fa58a'), from: 2.35 },
  { parts: city('#fdf6e8'), from: 3.4 },
  { parts: scooter('#e2574c'), from: 4.05 },
  { parts: city('#8d79c9'), from: 5.1 },
];

const Traffic: React.FC = () => {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const driven = useRef(0);
  useFrame(() => {
    driven.current += signals.dt * 4.6;
    refs.current.forEach((g, i) => {
      if (!g) return;
      const at = driven.current + i * 13;
      const a = TRAFFIC[i].from - driven.current / CAR_LANE;
      g.visible = signals.map || Math.abs(turn(a - signals.camera)) < 0.85;
      if (!g.visible) return;
      const wobble = i % 3 === 1 ? 0.09 : 0.03;
      g.position.set(...polar(a, CAR_LANE + Math.sin(at * 0.21) * wobble, 0.035 + Math.sin(at * 2.1) * 0.008));
      g.rotation.set(Math.cos(at * 0.21) * wobble * 0.4, a + Math.PI, Math.sin(at * 1.3) * 0.006);
    });
  });
  return (
    <>
      {TRAFFIC.map((v, i) => (
        <group key={i} ref={(el) => { refs.current[i] = el; }}>
          <Baked parts={v.parts} />
        </group>
      ))}
    </>
  );
};

/* ── Birds ───────────────────────────────────────────────────────────────── */

const FLOCK = 9;
const wingGeometry = (side: number) => {
  const g = new THREE.BufferGeometry();
  // Root to tip, swept back: two triangles.
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.16, side * 0.5, 0, 0.02, 0, 0, -0.12, side * 0.5, 0, 0.02, side * 0.95, 0, -0.2, 0, 0, -0.12], 3));
  g.computeVertexNormals();
  return g;
};

const Birds: React.FC = () => {
  const left = useRef<THREE.InstancedMesh>(null);
  const right = useRef<THREE.InstancedMesh>(null);
  const torso = useRef<THREE.InstancedMesh>(null);
  const material = useMemo(() => new THREE.MeshBasicMaterial({ color: '#4f5a72', side: THREE.DoubleSide, transparent: true }), []);
  const paint = useRef(material);
  const [wingL, wingR] = useMemo(() => [wingGeometry(-1), wingGeometry(1)], []);
  const time = useRef(0);
  useFrame(() => {
    time.current += signals.dt;
    const t = time.current;
    const day = 1 - Math.min(1, signals.night * 1.6);
    const show = day > 0.02 && !signals.map;
    [left, right, torso].forEach((m) => {
      if (m.current) m.current.visible = show;
    });
    if (!show) return;
    paint.current.opacity = day * 0.95;
    for (let i = 0; i < FLOCK; i++) {
      // A loose V, circling over the old town so it shows from every stop.
      const lead = t * 0.17 - Math.ceil(i / 2) * 0.075;
      const at = lead;
      const r = 13 + Math.sin(lead * 2.3) * 2.5 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.85;
      const y = 12.6 + Math.sin(lead * 3.1 + 1) * 1.1 + ((i * 5) % 4) * 0.22;
      root.position.set(...polar(at, r, y));
      root.rotation.set(0, at + Math.PI / 2, Math.cos(lead * 2.3) * 0.25);
      root.scale.setScalar(0.8);
      root.updateMatrix();
      // Beat, beat, then glide.
      const effort = smoothPulse(t * 0.23 + i * 0.13);
      const beat = Math.sin(t * 9.5 + i * 1.1) * 0.62 * effort + 0.16;
      [left, right].forEach((m, s) => {
        limb.position.set(0, 0, 0);
        limb.rotation.set(0, 0, s ? beat : -beat);
        limb.updateMatrix();
        m.current?.setMatrixAt(i, matrix.multiplyMatrices(root.matrix, limb.matrix));
      });
      limb.position.set(0, beat * -0.06, 0);
      limb.rotation.set(0, 0, 0);
      limb.updateMatrix();
      torso.current?.setMatrixAt(i, matrix.multiplyMatrices(root.matrix, limb.matrix));
    }
    [left, right, torso].forEach((m) => {
      if (m.current) m.current.instanceMatrix.needsUpdate = true;
    });
  });
  return (
    <>
      <instancedMesh ref={left} args={[wingL, material, FLOCK]} frustumCulled={false} />
      <instancedMesh ref={right} args={[wingR, material, FLOCK]} frustumCulled={false} />
      <instancedMesh ref={torso} args={[undefined, material, FLOCK]} frustumCulled={false}>
        <capsuleGeometry args={[0.075, 0.3, 4, 8]} />
      </instancedMesh>
    </>
  );
};

/** 0 … 1 … 0: mostly working, with short rests. */
const smoothPulse = (x: number) => {
  const s = 0.5 + 0.5 * Math.sin(x * Math.PI * 2);
  return Math.min(1, s * 2.2);
};

export const Life: React.FC = () => (
  <>
    <Strollers />
    <Traffic />
    <Birds />
  </>
);
