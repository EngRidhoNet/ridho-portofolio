import React, { useRef } from 'react';
import * as THREE from 'three';
import { writingPosts } from '../../../data/portfolioData';
import { ball, box, cone, cyl, dome, gable, place, ring, tree, windows, type Part } from '../bake';
import { Baked, Moving, Plot, Sign, Tap } from '../Kit';
import { stopById } from '../layout';
import { Glide } from '../motion';
import { SHELF_X, bookX } from '../spots';

const BOOK_COLORS = ['#1768e5', '#ffb743', '#e2574c', '#3fa58a', '#8d79c9', '#f4a9a6'];

const parts: Part[] = [
  // Faculty building
  ...place(
    [
      box(5.2, 0.35, 3, '#ffffff', [0, 0, 0]),
      box(4.8, 2.7, 2.5, '#eef3f9', [0, 0.35, -0.2]),
      gable(5.3, 1.25, 0.5, '#7fa6db', [0, 3.2, 1.05]),
      box(5.3, 0.22, 3, '#ffffff', [0, 3.02, 0]),
      ...[-2, -1.2, 1.2, 2].map((x) => cyl(0.16, 0.19, 2.7, '#ffffff', [x, 0.35, 1.2])),
      box(1, 1.7, 0.08, '#4a6fa5', [0, 0.35, 1.08]),
      ...windows(2, 1, { w: 1.6, h: 1.2, y: 1, z: 1.07, x: -1.6 }, [0.4, 0.8]),
      ...windows(2, 1, { w: 1.6, h: 1.2, y: 1, z: 1.07, x: 1.6 }, [0.4, 0.8]),
      // Clock tower
      box(1.3, 2.6, 1.3, '#eef3f9', [0, 3.2, -0.6]),
      cone(1.05, 1.1, '#7fa6db', [0, 5.8, -0.6], { rot: [0, Math.PI / 4, 0] }, 4),
      cyl(0.42, 0.42, 0.08, '#ffffff', [0, 4.9, 0.02], { rot: [Math.PI / 2, 0, 0], glow: true }),
      box(0.05, 0.28, 0.03, '#1d2330', [0, 4.9, 0.12], { r: 0 }),
      box(0.2, 0.05, 0.03, '#1d2330', [0.1, 4.88, 0.12], { r: 0 }),
    ],
    [0.4, 0, -1.6]
  ),
  // Mosque
  ...place(
    [
      box(3.2, 0.25, 2.8, '#ffffff', [0, 0, 0]),
      box(2.7, 1.8, 2.3, '#fdfaf3', [0, 0.25, 0]),
      cyl(0.95, 1, 0.35, '#fdfaf3', [0, 2.05, 0]),
      dome(0.95, '#3fa58a', [0, 2.4, 0], { scale: [1, 1.15, 1] }),
      cone(0.05, 0.5, '#ffb743', [0, 3.42, 0]),
      ...[-0.8, 0, 0.8].flatMap((x) => [
        box(0.46, 0.8, 0.06, '#ffffff', [x, 0.35, 1.15], { glow: true, r: 0 }),
        cyl(0.23, 0.23, 0.06, '#ffffff', [x, 1.15, 1.15], { rot: [Math.PI / 2, 0, 0], glow: true }),
      ]),
      ...[-1.75, 1.75].flatMap((x) => [
        cyl(0.17, 0.22, 3.4, '#fdfaf3', [x, 0, 0.9]),
        cyl(0.3, 0.24, 0.16, '#ffffff', [x, 2.6, 0.9]),
        cone(0.24, 0.6, '#3fa58a', [x, 3.4, 0.9]),
      ]),
    ],
    [6, 0, -0.3],
    -0.12
  ),
  // Open-air bookshelf
  ...place(
    [
      box(4.6, 0.2, 1.1, '#c79a6b', [0, 0.55, 0]),
      box(0.2, 3.4, 1.1, '#c79a6b', [-2.2, 0, 0]),
      box(0.2, 3.4, 1.1, '#c79a6b', [2.2, 0, 0]),
      box(4.9, 0.2, 1.25, '#a97c50', [0, 3.35, 0]),
      box(4.4, 2.8, 0.1, '#b98a5a', [0, 0.65, -0.5], { r: 0.02 }),
      // Graduation cap on top
      cyl(0.34, 0.4, 0.28, '#2c3a5e', [1.2, 3.55, 0]),
      box(1.1, 0.08, 1.1, '#2c3a5e', [1.2, 3.83, 0], { rot: [0, 0.5, 0], r: 0.03 }),
      box(0.04, 0.42, 0.04, '#ffb743', [1.75, 3.45, 0.3], { r: 0 }),
      box(0.8, 0.22, 0.6, '#f4a9a6', [-1, 3.55, 0], { rot: [0, 0.2, 0] }),
      box(0.7, 0.18, 0.55, '#3fa58a', [-1, 3.77, 0], { rot: [0, -0.2, 0] }),
    ],
    [SHELF_X, 0, 0.5]
  ),
  ring(0.55, 0.06, '#7fa6db', [2.9, 0.35, 2.1], { rot: [Math.PI / 2, 0, 0] }),
  ...tree([-8.2, 0, -0.6], '#8fbcd9', 1.2),
  ...tree([3.4, 0, -4.2], '#a9cbe3', 1.6),
  ...tree([8.7, 0, 1], '#8fbcd9', 0.9),
  ...tree([-2.6, 0, -4.6], '#a9cbe3', 1.7),
  ball(0.4, '#8fbcd9', [-1.9, 0.15, 1.8], { scale: [1.2, 0.8, 1] }),
];

const bookParts = writingPosts.map((_, i): Part[] => [
  box(0.52, 2 + ((i * 3) % 4) * 0.13, 0.82, BOOK_COLORS[i % BOOK_COLORS.length], [0, 0, 0], { r: 0.05 }),
  box(0.36, 0.3, 0.03, '#ffffff', [0, 1.3, 0.41], { r: 0.01 }),
  box(0.36, 0.06, 0.03, '#ffffff', [0, 0.3, 0.41], { r: 0.01 }),
]);

const Book: React.FC<{ index: number; open: boolean; onTap: () => void }> = ({ index, open, onTap }) => {
  const pulled = useRef<{ out: Glide; tilt: Glide } | null>(null);
  const run = (g: THREE.Group, t: number, dt: number) => {
    pulled.current ??= { out: new Glide(), tilt: new Glide() };
    // Clears the shelf first, and only then swings round to show its cover.
    const p = pulled.current.out.to(open ? 1 : 0, open ? 0.45 : 0.6, dt);
    const q = pulled.current.tilt.to(open && p > 0.6 ? 1 : 0, open ? 0.45 : 0.3, dt);
    g.position.set(bookX(index), 0.75 + q * (0.35 + Math.sin(t * 1.6) * 0.05), 0.55 + p * 1.15);
    g.rotation.set(q * 0.12, q * -0.55, Math.sin(t * 1.1) * 0.015 * q);
  };
  return (
    <>
      <Moving run={run} position={[bookX(index), 0.75, 0.55]}>
        <Baked parts={bookParts[index]} />
      </Moving>
      <Tap size={[0.62, 2.5, 1.2]} position={[bookX(index), 0.7, 0.9]} onTap={onTap} />
    </>
  );
};

export const Campus: React.FC<{ book?: string; go: (hash: string) => void }> = ({ book, go }) => (
  <Plot at={stopById('campus').at}>
    <Baked parts={parts} />
    {writingPosts.map((post, i) => (
      <Book key={post.id} index={i} open={book === post.id} onTap={() => go(`#writing/${post.id}`)} />
    ))}
    <Sign text="Library" position={[SHELF_X - 0.2, 4.35, 0.6]} width={1.9} height={0.5} />
    <Sign text="UIN Malang" position={[0.4, 3.27, 0]} width={2.3} height={0.42} background="#4a6fa5" />
    <Tap size={[4.8, 5.5, 2.6]} position={[0.4, 0, -1.4]} onTap={() => go('#about')} />
    <Tap size={[4, 4, 2.8]} position={[6, 0, -0.3]} onTap={() => go('#project/marbot-app')} />
  </Plot>
);
