import React from 'react';
import * as THREE from 'three';
import { featuredGithubRepos } from '../../../data/portfolioData';
import { ball, box, cone, cyl, place, ring, tree, type Part } from '../bake';
import { Baked, Moving, Plot, Sign, Tap } from '../Kit';
import { stopById } from '../layout';
import { lighthouseBeam } from '../materials';
import { signals } from '../signals';
import { STACK_X, TOWER_X } from '../spots';

const LAMP_Y = 8.35;

const parts: Part[] = [
  // Rocks and lighthouse
  ball(2.7, '#c9c4d8', [TOWER_X, -0.5, -1.4], { scale: [1.25, 0.55, 1] }),
  ball(1.2, '#b7b1cb', [TOWER_X + 2.4, -0.1, -0.5], { scale: [1.2, 0.7, 1] }),
  ball(0.9, '#d8d4e4', [TOWER_X - 2.5, 0, -0.3], { scale: [1.2, 0.7, 1] }),
  ...[0, 1, 2, 3].map((i) =>
    cyl(1.28 - (i + 1) * 0.14, 1.28 - i * 0.14, 1.65, i % 2 ? '#e2574c' : '#ffffff', [TOWER_X, 0.8 + i * 1.65, -1.4])
  ),
  cyl(1.05, 0.95, 0.22, '#1d2330', [TOWER_X, 7.4, -1.4]),
  ring(0.98, 0.03, '#1d2330', [TOWER_X, 7.95, -1.4], { rot: [Math.PI / 2, 0, 0] }),
  cone(0.9, 0.8, '#e2574c', [TOWER_X, 8.95, -1.4]),
  ball(0.12, '#ffb743', [TOWER_X, 9.85, -1.4]),
  box(0.72, 1.2, 0.1, '#1d2330', [TOWER_X, 0.85, -0.18], { r: 0.05 }),
  ...[2.7, 4.4, 6].map((y) => box(0.34, 0.5, 0.1, '#ffffff', [TOWER_X, y, -0.38 - y * 0.055], { glow: true, r: 0 })),
  // Letterbox
  cyl(0.06, 0.06, 0.8, '#5a6377', [-0.4, 0, 2.3]),
  box(0.8, 0.6, 0.5, '#1768e5', [-0.4, 0.8, 2.3], { r: 0.14 }),
  box(0.44, 0.06, 0.04, '#ffffff', [-0.4, 1.16, 2.56], { r: 0 }),
  box(0.05, 0.4, 0.05, '#e2574c', [0.04, 1.1, 2.3], { r: 0 }),
  // Quay and crane
  box(7.4, 0.24, 5, '#e9e4f1', [STACK_X, 0, -0.7], { r: 0.06 }),
  ...place(
    [
      box(0.4, 6.2, 0.4, '#ffb743', [0, 0, 0]),
      box(5.4, 0.34, 0.4, '#ffb743', [1.5, 6.1, 0]),
      box(0.9, 0.7, 0.7, '#ffffff', [0, 5.3, 0.1]),
      box(0.7, 0.7, 0.6, '#5a6377', [-0.9, 5.7, 0]),
    ],
    [STACK_X - 3.6, 0.2, -2.3],
    -0.1
  ),
  ...tree([-7.6, 0, 0.9], '#9d8fc4', 1.05),
  ...tree([8.9, 0, 0.8], '#9d8fc4', 0.9),
  ...tree([0.6, 0, -4.6], '#b0a4d2', 1.6),
];

// Containers are what I ship code in, so the open source work is stacked here.
const SPOTS: [number, number][] = [[-1.65, 0], [0, 0], [1.65, 0], [-1.65, 1], [0, 1], [1.65, 1], [-0.85, 2], [0.8, 2], [0, 3]];
const containerParts: Part[] = featuredGithubRepos.flatMap((repo, i) => {
  const [x, level] = SPOTS[i % SPOTS.length];
  const y = 0.24 + level * 1.02;
  const px = STACK_X + 0.4 + x;
  return [
    box(1.56, 0.98, 2.6, repo.surface, [px, y, -0.9], { r: 0.04 }),
    ...[-0.52, -0.26, 0, 0.26, 0.52].map((dx) => box(0.07, 0.8, 0.04, '#ffffff', [px + dx, y + 0.09, 0.41], { r: 0 })),
  ];
});

const beamGeometry = new THREE.ConeGeometry(1.9, 17, 28, 1, true).translate(0, -8.5, 0).rotateZ(Math.PI / 2);

export const Harbour: React.FC<{ go: (hash: string) => void }> = ({ go }) => {
  const spin = (g: THREE.Group, t: number) => {
    g.rotation.y = t * 0.55;
  };
  const lamp = (g: THREE.Group, t: number) => {
    g.scale.setScalar(0.8 + signals.festive * (0.5 + Math.sin(t * 4) * 0.05));
  };
  const hook = (g: THREE.Group, t: number) => {
    g.position.x = STACK_X - 1.4 + Math.sin(t * 0.35) * 1.1;
    g.rotation.z = Math.cos(t * 0.35) * 0.05;
  };
  return (
    <Plot at={stopById('harbour').at}>
      <Baked parts={parts} />
      <Baked parts={containerParts} />
      <Moving run={hook} position={[STACK_X - 1.4, 6.3, -2.3]}>
        <mesh position={[0, -0.7, 0]}>
          <boxGeometry args={[0.04, 1.4, 0.04]} />
          <meshBasicMaterial color="#5a6377" />
        </mesh>
      </Moving>
      <Moving run={lamp} position={[TOWER_X, LAMP_Y, -1.4]}>
        <mesh>
          <sphereGeometry args={[0.46, 22, 16]} />
          <meshBasicMaterial color="#ffe7a8" />
        </mesh>
      </Moving>
      <Moving run={spin} position={[TOWER_X, LAMP_Y, -1.4]}>
        {[0, Math.PI].map((r) => (
          <mesh key={r} geometry={beamGeometry} material={lighthouseBeam} rotation={[0, r, 0]} />
        ))}
      </Moving>
      <Sign text="Open source" position={[STACK_X + 0.4, 0.62, 0.95]} width={2} height={0.46} />
      <Tap size={[3.4, 9.5, 3]} position={[TOWER_X, 0, -1.2]} onTap={() => go('#contact')} />
      <Tap size={[1.2, 1.7, 0.8]} position={[-0.4, 0, 2.3]} onTap={() => go('#contact')} />
      <Tap size={[5.2, 4.6, 3]} position={[STACK_X + 0.4, 0, -0.8]} onTap={() => go('#repos')} />
    </Plot>
  );
};
