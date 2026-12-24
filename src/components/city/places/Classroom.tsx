import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import { box, cyl, person, tree, windows, place, type Part } from '../bake';
import { Baked, Moving, Plot, Sign, Tap } from '../Kit';
import { stopById } from '../layout';
import { hops } from '../motion';
import { signals } from '../signals';

const BOARD_W = 5.2;
const BOARD_H = 2.6;
const BOARD_Y = 2.35;
const BOARD_Z = -2.62;

const parts: Part[] = [
  box(10.4, 0.18, 6.6, '#fdeeea', [0, 0, 0], { r: 0.06 }),
  box(10.4, 4.3, 0.24, '#fff7f4', [0, 0.18, -3], { r: 0.05 }),
  box(0.24, 4.3, 3.4, '#f7d6d2', [-5.08, 0.18, -1.4], { r: 0.05 }),
  box(10.7, 0.18, 0.5, '#d98a87', [0, 4.48, -3]),
  box(BOARD_W + 0.24, BOARD_H + 0.24, 0.1, '#c79a6b', [0, BOARD_Y - BOARD_H / 2 - 0.12, BOARD_Z - 0.09], { r: 0.03 }),
  box(BOARD_W, 0.08, 0.24, '#a97c50', [0, BOARD_Y - BOARD_H / 2 - 0.16, BOARD_Z + 0.06], { r: 0.02 }),
  ...windows(1, 1, { w: 1, h: 1.6, y: 1.8, z: -2.86, x: -3.9 }, [0.95, 1.3]),
  ...windows(1, 1, { w: 1, h: 1.6, y: 1.8, z: -2.86, x: 3.9 }, [0.95, 1.3]),
  // Bookcase and globe
  box(1.2, 1.1, 0.5, '#c79a6b', [4.2, 0.18, -2.3]),
  cyl(0.05, 0.16, 0.26, '#8a6a55', [4.2, 1.28, -2.3]),
  ...tree([-7, 0, -0.6], '#e58f8c', 1.3),
  ...tree([7.1, 0, 0.6], '#e58f8c', 1.05),
  ...tree([6.6, 0, -3.6], '#efa9a4', 1.7),
  ...tree([-6, 0, -4.6], '#efa9a4', 1.6),
];

const SHIRTS = ['#1768e5', '#ffb743', '#3fa58a', '#ffffff', '#e2574c', '#8d79c9'];
const SKINS = ['#c98f68', '#e0ad86', '#a8704c', '#d79f78'];
const DESKS = Array.from({ length: 12 }, (_, i) => ({
  x: ((i % 4) - 1.5) * 2.1 + (Math.floor(i / 4) % 2) * 0.2,
  z: -0.75 + Math.floor(i / 4) * 1.25,
  i,
}));
const deskParts = DESKS.flatMap(({ x, z }) => [
  box(1.05, 0.09, 0.5, '#dfb98c', [x, 0.72, z - 0.42], { r: 0.03 }),
  box(0.07, 0.56, 0.4, '#8a6a55', [x - 0.42, 0.18, z - 0.42], { r: 0.02 }),
  box(0.07, 0.56, 0.4, '#8a6a55', [x + 0.42, 0.18, z - 0.42], { r: 0.02 }),
  box(0.34, 0.03, 0.26, '#ffffff', [x, 0.81, z - 0.42], { r: 0.01 }),
]);
const studentParts = DESKS.map(({ i }) => place(person(SHIRTS[(i * 5) % SHIRTS.length], SKINS[i % SKINS.length], [0, 0, 0], Math.PI), [0, 0, 0]));

const GREEN = '#24513f';

function drawLesson(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = GREEN;
  g.fillRect(0, 0, w, h);
  const layers: [number, number[]][] = [
    [0.09, [0.3, 0.5, 0.7]],
    [0.22, [0.2, 0.4, 0.6, 0.8]],
    [0.35, [0.38, 0.62]],
  ];
  g.strokeStyle = 'rgba(238,247,241,0.4)';
  g.lineWidth = 3;
  layers.slice(0, -1).forEach(([x1, ys], l) =>
    ys.forEach((y1) =>
      layers[l + 1][1].forEach((y2) => {
        g.beginPath();
        g.moveTo(x1 * w, y1 * h);
        g.lineTo(layers[l + 1][0] * w, y2 * h);
        g.stroke();
      })
    )
  );
  g.strokeStyle = '#eef7f1';
  g.lineWidth = 6;
  layers.forEach(([x, ys]) =>
    ys.forEach((y) => {
      g.beginPath();
      g.arc(x * w, y * h, 22, 0, Math.PI * 2);
      g.fillStyle = GREEN;
      g.fill();
      g.stroke();
    })
  );
  g.fillStyle = '#ffd57a';
  g.font = '600 74px Geist, Inter, sans-serif';
  g.fillText('Your turn.', w * 0.48, h * 0.42);
  g.fillStyle = '#eef7f1';
  g.font = '500 42px Geist, Inter, sans-serif';
  g.fillText('Draw something here', w * 0.48, h * 0.6);
}

const canvas = document.createElement('canvas');
canvas.width = 1024;
canvas.height = 512;
const texture = new THREE.CanvasTexture(canvas);
texture.colorSpace = THREE.SRGBColorSpace;
texture.anisotropy = 8;

/** A blackboard that takes chalk: drag across it to write, and the class answers. */
const Board: React.FC<{ active: boolean; wiped: number; onEnter: () => void; onStroke: () => void }> = ({ active, wiped, onEnter, onStroke }) => {
  const last = useRef<[number, number] | null>(null);
  const clean = useRef(true);

  useEffect(() => {
    let live = true;
    const draw = () => {
      if (!live || !clean.current) return;
      drawLesson(canvas.getContext('2d')!, canvas.width, canvas.height);
      texture.needsUpdate = true;
    };
    clean.current = true;
    draw();
    document.fonts?.load('600 74px Geist').then(draw, () => {});
    return () => {
      live = false;
    };
  }, [wiped]);

  useEffect(() => {
    const up = () => {
      if (last.current) onStroke();
      last.current = null;
      signals.drawing = false;
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [onStroke]);

  const point = (e: ThreeEvent<PointerEvent>): [number, number] => [e.uv!.x * canvas.width, (1 - e.uv!.y) * canvas.height];

  return (
    <mesh
      position={[0, BOARD_Y, BOARD_Z]}
      onClick={(e) => {
        if (active || e.delta > 8) return;
        e.stopPropagation();
        onEnter();
      }}
      onPointerDown={(e) => {
        if (!active || !e.uv) return;
        const g = canvas.getContext('2d')!;
        if (clean.current) {
          // First touch of the chalk clears the lesson.
          clean.current = false;
          g.fillStyle = GREEN;
          g.fillRect(0, 0, canvas.width, canvas.height);
        }
        signals.drawing = true;
        last.current = point(e);
      }}
      onPointerMove={(e) => {
        const el = e.nativeEvent.target;
        if (el instanceof HTMLElement) el.style.cursor = active ? 'crosshair' : 'pointer';
        if (!last.current || !e.uv) return;
        const g = canvas.getContext('2d')!;
        const [x, y] = point(e);
        g.strokeStyle = '#f6fbf8';
        g.lineWidth = 11;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(...last.current);
        g.lineTo(x, y);
        g.stroke();
        last.current = [x, y];
        texture.needsUpdate = true;
      }}
      onPointerOut={(e) => {
        const el = e.nativeEvent.target;
        if (el instanceof HTMLElement) el.style.cursor = '';
      }}
    >
      <planeGeometry args={[BOARD_W, BOARD_H]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
};

export const Classroom: React.FC<{ open: boolean; wiped: number; go: (hash: string) => void }> = ({ open, wiped, go }) => {
  const [answer, setAnswer] = React.useState(0);
  const cheer = React.useCallback(() => setAnswer((a) => a + 1), []);
  const started = useRef<number[]>([]);
  const seen = useRef<number[]>([]);
  const student = (i: number) => (g: THREE.Group, t: number) => {
    if (seen.current[i] !== answer) {
      started.current[i] = seen.current[i] === undefined ? -10 : t;
      seen.current[i] = answer;
    }
    const local = t - started.current[i] - (i % 4) * 0.08 - Math.floor(i / 4) * 0.12;
    const { y, squash } = hops(local, 0.5, 3);
    g.position.y = 0.3 + y;
    g.scale.set(1 + squash * 0.09, 1 - squash * 0.14 + Math.sin(t * 1.5 + i) * 0.012, 1 + squash * 0.09);
    // Mostly watching the board, now and then a glance at a neighbour.
    const glance = Math.max(0, Math.sin(t * 0.45 + i * 2.1) - 0.72) * 3.2;
    g.rotation.set(Math.sin(t * 0.8 + i * 1.7) * 0.025, glance * (i % 2 ? 0.6 : -0.6) + Math.sin(t * 0.7 + i) * 0.05, 0);
  };
  return (
    <Plot at={stopById('class').at}>
      <Baked parts={parts} />
      <Baked parts={deskParts} />
      {DESKS.map(({ x, z, i }) => (
        <Moving key={i} run={student(i)} position={[x, 0.3, z + 0.1]}>
          <Baked parts={studentParts[i]} />
        </Moving>
      ))}
      <Board active={open} wiped={wiped} onEnter={() => go('#teaching')} onStroke={cheer} />
      {!open && <Tap size={[9, 1.6, 3.6]} position={[0, 0.2, 0.6]} onTap={() => { cheer(); go('#teaching'); }} />}
      <Sign text="Future AI Indonesia" position={[0, 4.95, -2.8]} width={3.8} height={0.6} background="#d98a87" />
    </Plot>
  );
};
