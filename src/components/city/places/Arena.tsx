import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { awardItems } from '../../../data/portfolioData';
import { box, cyl, flag, tree, type Part } from '../bake';
import { Baked, Moving, Plot, Sign, Tap } from '../Kit';
import { stopById } from '../layout';
import { gold } from '../materials';
import { Spring, hops } from '../motion';
import { podiumHeight, trophyX } from '../spots';

const MIDDLE = (awardItems.length - 1) / 2;
const trophyBase = (i: number) => 0.3 + podiumHeight(i);

const trophyGeometry = new THREE.LatheGeometry(
  [
    [0, 0], [0.42, 0], [0.42, 0.1], [0.16, 0.2], [0.09, 0.36], [0.09, 0.52], [0.24, 0.62],
    [0.42, 0.85], [0.5, 1.2], [0.52, 1.42], [0.46, 1.42], [0.42, 1.18], [0.3, 0.86], [0, 0.74],
  ].map(([x, y]) => new THREE.Vector2(x, y)),
  36
);
const handleGeometry = new THREE.TorusGeometry(0.21, 0.045, 10, 20, Math.PI);

const ROWS = 4;
const seat = (row: number) => ({ r: 6.2 + row * 0.95, y: 0.5 + row * 0.62 });
const standAngle = (t: number) => (t - 0.5) * 2.1;

const parts: Part[] = [
  cyl(6.1, 6.2, 0.3, '#fff3d9', [0, 0, -0.4], { scale: [1, 1, 0.62] }),
  ...awardItems.map((a, i) => box(1.3, podiumHeight(i), 1.3, a.surface, [trophyX(i), 0.3, 0.6 - Math.abs(i - MIDDLE) * 0.12], { r: 0.08 })),
  // Curved stand
  ...Array.from({ length: ROWS }, (_, row) =>
    Array.from({ length: 11 }, (_, k) => {
      const a = standAngle((k + 0.5) / 11);
      const { r, y } = seat(row);
      return box((r * 2.1) / 11 + 0.12, y, 0.98, row % 2 ? '#f0a93a' : '#ffc668', [Math.sin(a) * r, 0, -Math.cos(a) * r + 2.6], { rot: [0, -a, 0], r: 0.04 });
    })
  ).flat(),
  // Flags along the top
  ...[-0.42, -0.14, 0.14, 0.42].flatMap((t, i) => {
    const a = t * 2.1;
    const x = Math.sin(a) * 10.2;
    const z = -Math.cos(a) * 10.2 + 2.6;
    return [
      cyl(0.05, 0.05, 5.2, '#ffffff', [x, 0, z]),
      flag(1.35, 0.72, ['#1768e5', '#e2574c', '#3fa58a', '#8d79c9'][i], [x + 0.04, 4.74, z]),
    ];
  }),
  ...tree([-8.4, 0, 1.4], '#d9b45a', 1),
  ...tree([8.4, 0, 1.4], '#d9b45a', 1.1),
];

const SHIRTS = ['#1768e5', '#ffffff', '#3fa58a', '#e2574c', '#8d79c9', '#f4a9a6', '#2c3444'];
const SKINS = ['#c98f68', '#e0ad86', '#a8704c', '#d79f78'];
const dummy = new THREE.Object3D();

/** The crowd idles, and does a wave whenever a trophy goes up. */
const Crowd: React.FC<{ cheer: string }> = ({ cheer }) => {
  const bodies = useRef<THREE.InstancedMesh>(null);
  const heads = useRef<THREE.InstancedMesh>(null);
  const started = useRef(-10);
  const seen = useRef(cheer);
  const seats = useMemo(
    () =>
      Array.from({ length: ROWS }, (_, row) => {
        const count = 13 + row * 2;
        const { r, y } = seat(row);
        return Array.from({ length: count }, (_, k) => {
          const t = (k + 0.5) / count;
          const a = standAngle(t);
          return { x: Math.sin(a) * r, y, z: -Math.cos(a) * r + 2.6, t };
        });
      }).flat(),
    []
  );
  useLayoutEffect(() => {
    const color = new THREE.Color();
    seats.forEach((_, i) => {
      bodies.current?.setColorAt(i, color.set(SHIRTS[(i * 5) % SHIRTS.length]));
      heads.current?.setColorAt(i, color.set(SKINS[(i * 3) % SKINS.length]));
    });
  }, [seats]);
  const run = (_: THREE.Group, t: number) => {
    if (seen.current !== cheer) {
      seen.current = cheer;
      if (cheer) started.current = t;
    }
    const since = t - started.current;
    seats.forEach((s, i) => {
      // A wave along the rows, each person a touch early or late.
      const { y: up, squash } = hops(since - s.t * 0.9 - ((i * 7) % 5) * 0.035, 0.52 + ((i * 3) % 4) * 0.07, 4);
      const y = s.y + up;
      const lean = Math.sin(t * 0.9 + i * 2.3) * 0.05;
      const tall = 1 - squash * 0.16 + Math.sin(t * 1.7 + i * 1.3) * 0.012;
      dummy.position.set(s.x, y + 0.3 * tall, s.z);
      dummy.rotation.set(0, 0, lean);
      dummy.scale.set(1 + squash * 0.1, tall, 1 + squash * 0.1);
      dummy.updateMatrix();
      bodies.current?.setMatrixAt(i, dummy.matrix);
      dummy.scale.setScalar(1);
      dummy.position.x = s.x - lean * 0.5;
      dummy.position.y = y + 0.76 * tall;
      dummy.updateMatrix();
      heads.current?.setMatrixAt(i, dummy.matrix);
    });
    if (bodies.current) bodies.current.instanceMatrix.needsUpdate = true;
    if (heads.current) heads.current.instanceMatrix.needsUpdate = true;
  };
  return (
    <Moving run={run}>
      <instancedMesh ref={bodies} args={[undefined, undefined, seats.length]} frustumCulled={false}>
        <capsuleGeometry args={[0.19, 0.28, 4, 12]} />
        <meshLambertMaterial />
      </instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, seats.length]} frustumCulled={false}>
        <sphereGeometry args={[0.2, 14, 10]} />
        <meshLambertMaterial />
      </instancedMesh>
    </Moving>
  );
};

const Trophy: React.FC<{ index: number; up: boolean }> = ({ index, up }) => {
  const raised = useRef<Spring | null>(null);
  const spin = useRef(index);
  const run = (g: THREE.Group, t: number, dt: number) => {
    raised.current ??= new Spring();
    const k = raised.current.to(up ? 1 : 0, 38, 0.62, dt);
    // A flourish on the way up, then a slow turn on show.
    spin.current += dt * (0.4 + Math.abs(raised.current.velocity) * 1.6 + Math.max(0, k) * 0.5);
    g.position.y = Math.max(trophyBase(index), trophyBase(index) + k * (1.15 + Math.sin(t * 1.6) * 0.06));
    g.rotation.y = spin.current;
    g.scale.setScalar(0.85 + k * 0.3);
  };
  return (
    <Moving run={run} position={[trophyX(index), trophyBase(index), 0.6 - Math.abs(index - MIDDLE) * 0.12]}>
      <mesh geometry={trophyGeometry} material={gold} castShadow />
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={handleGeometry} material={gold} position={[s * 0.5, 1.08, 0]} rotation={[0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2]} />
      ))}
    </Moving>
  );
};

export const Arena: React.FC<{ award?: string; open: boolean; go: (hash: string) => void }> = ({ award, open, go }) => {
  return (
    <Plot at={stopById('arena').at}>
      <Baked parts={parts} />
      <Crowd cheer={open ? award ?? 'first' : ''} />
      {awardItems.map((a, i) => (
        <React.Fragment key={a.id}>
          <Trophy index={i} up={open && (award ? award === a.id : i === 0)} />
          <Tap size={[1.6, trophyBase(i) + 1.6, 1.5]} position={[trophyX(i), 0, 0.5]} onTap={() => go(`#awards/${a.id}`)} />
        </React.Fragment>
      ))}
      <Sign text="Seven small wins" position={[0, 4.6, -7.2]} width={3.6} height={0.7} background="#1768e5" />
    </Plot>
  );
};
