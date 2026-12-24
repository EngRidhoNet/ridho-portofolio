import React from 'react';
import { box, cyl, place, tree, ball, type Part } from '../bake';
import { Baked, Plot, Sign, Tap } from '../Kit';
import { stopById } from '../layout';

const parts: Part[] = [
  // Shelter
  ...place(
    [
      box(4.6, 0.14, 1.9, '#ffffff', [0, 0, 0]),
      box(4.8, 0.18, 2.1, '#1768e5', [0, 2.75, 0], { r: 0.09 }),
      ...[-2.1, 2.1].flatMap((x) => [cyl(0.06, 0.06, 2.65, '#5a6377', [x, 0.1, -0.8]), cyl(0.06, 0.06, 2.65, '#5a6377', [x, 0.1, 0.8])]),
      box(4.2, 1.9, 0.06, '#dcebf8', [0, 0.65, -0.82], { r: 0.02 }),
      box(2.6, 0.12, 0.55, '#c79a6b', [-0.6, 0.62, -0.35]),
      box(0.1, 0.5, 0.45, '#5a6377', [-1.6, 0.14, -0.35]),
      box(0.1, 0.5, 0.45, '#5a6377', [0.4, 0.14, -0.35]),
      // Suitcase, packed for the day
      box(0.6, 0.62, 0.32, '#ffb743', [-0.2, 0.74, -0.35], { r: 0.08 }),
      box(0.22, 0.12, 0.08, '#8a6a55', [-0.2, 1.36, -0.35]),
    ],
    [0.6, 0, 2.2]
  ),
  // Ticket machine
  ...place(
    [
      box(0.85, 1.75, 0.6, '#1d2330', [0, 0, 0], { r: 0.1 }),
      box(0.62, 0.5, 0.05, '#ffffff', [0, 1.02, 0.3], { glow: true, r: 0 }),
      box(0.5, 0.08, 0.06, '#ffb743', [0, 0.72, 0.31], { r: 0.02 }),
      box(0.3, 0.2, 0.05, '#ffffff', [0, 0.36, 0.31], { r: 0.01 }),
    ],
    [4.2, 0, 2.5]
  ),
  // Bus stop pole
  cyl(0.05, 0.05, 2.9, '#5a6377', [-2.6, 0, 3.1]),
  ...tree([6.4, 0, -0.6], '#8fbcd9', 1.4),
  ...tree([-5.6, 0, 0.2], '#8fbcd9', 1.1),
  ...tree([5.2, 0, -3.4], '#a9cbe3', 1.7),
  ...tree([-3.4, 0, -3.6], '#a9cbe3', 1.5),
  ...[-4.6, -4, 2.9].map((x) => ball(0.42, '#8fbcd9', [x, 0.18, 2.6], { scale: [1.2, 0.8, 1] })),
];

export const Home: React.FC<{ onTerminal: () => void }> = ({ onTerminal }) => (
  <Plot at={stopById('home').at}>
    <Baked parts={parts} />
    <Sign text="Home stop" position={[-2.6, 2.75, 3.15]} width={1.7} height={0.5} background="#1768e5" />
    <Sign text="Ask me" position={[4.2, 1.98, 2.62]} width={1} height={0.32} background="#ffb743" color="#1d2330" />
    <Tap size={[1.3, 2.6, 1]} position={[4.2, 0, 2.6]} onTap={onTerminal} />
  </Plot>
);
