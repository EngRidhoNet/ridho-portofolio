import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { box, cyl, place, tree, windows, type Part, bake } from '../bake';
import { Baked, Moving, Plot, Sign, Tap } from '../Kit';
import { FLOORS, FLOOR_H } from '../career';
import { stopById } from '../layout';
import { Glide } from '../motion';
import { signals } from '../signals';

const W = 4.4;
const D = 3;
const FLOOR_COLORS = ['#dbe8f5', '#bfe8db', '#e8dff2', '#f4cbca', '#cfe9df'];

const parts: Part[] = [
  ...FLOORS.flatMap((_, i) => [
    box(W, FLOOR_H - 0.12, D, FLOOR_COLORS[i % FLOOR_COLORS.length], [0, 0.3 + i * FLOOR_H, 0], { r: 0.08 }),
    box(W + 0.24, 0.14, D + 0.24, '#ffffff', [0, 0.18 + i * FLOOR_H, 0], { r: 0.05 }),
  ]),
  box(W + 0.24, 0.2, D + 0.24, '#ffffff', [0, 0.2 + FLOORS.length * FLOOR_H, 0], { r: 0.05 }),
  // Lift shaft
  ...[2.45, 3.75].flatMap((x) => [cyl(0.05, 0.05, FLOORS.length * FLOOR_H + 0.6, '#5a6377', [x, 0, 1.5]), cyl(0.05, 0.05, FLOORS.length * FLOOR_H + 0.6, '#5a6377', [x, 0, 0.1])]),
  box(1.5, 0.35, 1.6, '#ffb743', [3.1, FLOORS.length * FLOOR_H + 0.6, 0.8], { r: 0.1 }),
  // Neighbours: a bank and a studio
  ...place([box(2.6, 4.4, 2.2, '#f6d9a8', [0, 0, 0], { r: 0.1 }), ...windows(3, 5, { w: 2.2, h: 3.6, y: 0.6, z: 1.11 })], [-5, 0, -1.8], 0.1),
  ...place([box(2.8, 3, 2.4, '#ffffff', [0, 0, 0], { r: 0.1 }), box(3, 0.3, 2.6, '#8db894', [0, 3, 0]), ...windows(3, 3, { w: 2.4, h: 2.2, y: 0.5, z: 1.21 })], [6.7, 0, -1.6], -0.1),
  // Sprint board
  ...place(
    [
      box(0.12, 1.5, 0.12, '#8a6a55', [-1.2, 0, 0]),
      box(0.12, 1.5, 0.12, '#8a6a55', [1.2, 0, 0]),
      box(2.8, 1.6, 0.12, '#ffffff', [0, 1.1, 0.03]),
      box(0.03, 1.3, 0.03, '#cdd6dd', [-0.45, 1.25, 0.1], { r: 0 }),
      box(0.03, 1.3, 0.03, '#cdd6dd', [0.45, 1.25, 0.1], { r: 0 }),
    ],
    [-4.7, 0, 1.7],
    0.22
  ),
  ...tree([-7.6, 0, 0.6], '#8dbf98', 1.1),
  ...tree([8.6, 0, 1.3], '#8dbf98', 0.95),
  ...tree([4.7, 0, -3.8], '#a5cda4', 1.7),
];

const CARDS = ['#ffb743', '#f4a9a6', '#8fb8ea', '#9fd4bf'];
const cab: Part[] = [
  box(1.2, 0.12, 1.3, '#ffb743', [0, 0, 0], { r: 0.04 }),
  box(1.2, 0.12, 1.3, '#ffb743', [0, 1.98, 0], { r: 0.04 }),
];

/** One floor's windows on their own material, so the chosen floor can glow. */
const Floor: React.FC<{ index: number; lit: boolean; onTap: () => void }> = ({ index, lit, onTap }) => {
  const y = 0.3 + index * FLOOR_H;
  const geometry = useMemo(() => bake(windows(4, 1, { w: W - 0.6, h: FLOOR_H - 0.3, y: 0.05, z: D / 2 + 0.01 }, [0.62, 0.72]))!, []);
  const material = useRef<THREE.MeshBasicMaterial>(null);
  const level = useRef(0);
  const color = useMemo(() => ({ off: new THREE.Color('#a9bccb'), on: new THREE.Color('#ffd98a') }), []);
  useFrame((_, dt) => {
    level.current = THREE.MathUtils.damp(level.current, lit ? 1 : signals.night * 0.9, 6, dt);
    material.current?.color.copy(color.off).lerp(color.on, level.current);
  });
  return (
    <>
      <mesh geometry={geometry} position={[0, y, 0]}>
        <meshBasicMaterial ref={material} />
      </mesh>
      <Tap size={[W, FLOOR_H - 0.05, D]} position={[0, y, 0]} onTap={onTap} />
    </>
  );
};

export const Office: React.FC<{ floor?: string; open: boolean; go: (hash: string) => void }> = ({ floor, open, go }) => {
  const at = Math.max(0, FLOORS.findIndex((f) => f.id === floor));
  const car = useRef<Glide | null>(null);
  const lift = (g: THREE.Group, _t: number, dt: number) => {
    car.current ??= new Glide(0.1);
    // Pulls away gently, runs at a steady pace, eases into the floor.
    signals.lift = car.current.to(open && !signals.boarding ? at * FLOOR_H + 0.2 : 0.1, 0.55, dt, 3.4);
    g.position.y = signals.lift;
  };
  const card = (i: number) => (g: THREE.Group, t: number, dt: number) => {
    // A sprint in ten seconds: cards cross the board, then start again.
    const p = (t * 0.1 + i * 0.23) % 1;
    const column = p < 0.3 ? 0 : p < 0.65 ? 1 : 2;
    g.position.x = THREE.MathUtils.damp(g.position.x, -0.9 + column * 0.9, 4.5, dt);
    g.rotation.z = (-0.9 + column * 0.9 - g.position.x) * -0.14;
  };
  return (
    <Plot at={stopById('office').at}>
      <Baked parts={parts} />
      {FLOORS.map((f, i) => (
        <Floor key={f.id} index={i} lit={open && i === at} onTap={() => go(`#experience/${f.id}`)} />
      ))}
      <Moving run={lift} position={[3.1, 0.1, 0.8]}>
        <Baked parts={cab} />
        <mesh position={[0, 1.05, 0]}>
          <boxGeometry args={[1.14, 1.86, 1.24]} />
          <meshLambertMaterial color="#dff0ff" transparent opacity={0.28} depthWrite={false} />
        </mesh>
      </Moving>
      <Tap size={[1.6, 3, 1.6]} position={[3.1, 0, 0.9]} onTap={() => go('#experience')} />
      <group position={[-4.7, 0, 1.7]} rotation={[0, 0.22, 0]}>
        {CARDS.map((color, i) => (
          <Moving key={color} run={card(i)} position={[-0.9, 2.32 - i * 0.32, 0.12]}>
            <mesh>
              <boxGeometry args={[0.62, 0.24, 0.05]} />
              <meshLambertMaterial color={color} />
            </mesh>
          </Moving>
        ))}
      </group>
      <Sign text="Eight floors, one job each" position={[0, FLOORS.length * FLOOR_H + 0.95, 1.4]} width={4} height={0.55} />
    </Plot>
  );
};
