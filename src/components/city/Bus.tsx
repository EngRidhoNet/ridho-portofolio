import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ball, box, cyl, type Part } from './bake';
import { Baked, Sign } from './Kit';
import { ROAD, polar, turn } from './layout';
import { headlight } from './materials';
import { signals } from './signals';

const body: Part[] = [
  box(3.3, 1, 1.5, '#1768e5', [0, 0.32, 0], { r: 0.2 }),
  box(3.16, 0.72, 1.42, '#dff0ff', [0, 1.18, 0], { r: 0.16 }),
  box(3.3, 0.2, 1.5, '#ffffff', [0, 1.84, 0], { r: 0.09 }),
  box(3.34, 0.12, 1.54, '#ffb743', [0, 0.72, 0], { r: 0.04 }),
  ...[-1.05, -0.35, 0.35, 1.1].map((x) => box(0.09, 0.72, 1.5, '#1768e5', [x, 1.16, 0], { r: 0.02 })),
  box(0.8, 0.24, 0.6, '#ffffff', [-0.7, 2.02, 0], { r: 0.08 }),
  ball(0.13, '#ffffff', [1.62, 0.6, 0.48], { glow: true }),
  ball(0.13, '#ffffff', [1.62, 0.6, -0.48], { glow: true }),
];
const wheel: Part[] = [
  cyl(0.33, 0.33, 0.22, '#1d2330', [0, 0, -0.11], { rot: [Math.PI / 2, 0, 0] }),
  cyl(0.15, 0.15, 0.24, '#ffffff', [0, 0, -0.12], { rot: [Math.PI / 2, 0, 0] }),
  box(0.4, 0.06, 0.25, '#c4ccd8', [0, -0.03, 0], { r: 0 }),
];
const beam = new THREE.ConeGeometry(1.05, 5, 20, 1, true).translate(0, -2.5, 0).rotateZ(Math.PI / 2);
/** Angkutkita, the transit project, doing its job. */
export const Bus: React.FC<{ parked: boolean; onHonk: () => void }> = ({ parked, onHonk }) => {
  const ref = useRef<THREE.Group>(null);
  const chassis = useRef<THREE.Group>(null);
  const wheels = useRef<(THREE.Group | null)[]>([]);
  const last = useRef<number | null>(null);
  const back = useRef(0.1);
  const honk = useRef(-10);
  const pressed = useRef(false);

  useFrame(({ clock }, rawDt) => {
    if (!ref.current || !chassis.current) return;
    const dt = Math.min(rawDt, 0.05);
    const t = clock.elapsedTime;
    if (pressed.current) {
      pressed.current = false;
      honk.current = t;
    }
    // Keeps a little behind the view, further when a panel is open.
    back.current = THREE.MathUtils.damp(back.current, parked ? 0.27 : 0.1, 2.5, dt);
    const a = signals.phi - back.current;
    const moved = last.current === null ? 0 : turn(a - last.current) * ROAD;
    last.current = a;
    const speed = Math.min(Math.abs(moved) / dt / 12, 1);
    const [x, , z] = polar(a, ROAD);
    ref.current.position.set(x, 0.04, z);
    ref.current.rotation.y = a;
    const since = t - honk.current;
    const hop = since < 0.6 ? Math.abs(Math.sin((since / 0.6) * Math.PI * 2)) * 0.28 : 0;
    chassis.current.position.y = hop + Math.sin(t * 22) * 0.012 * (0.3 + speed);
    chassis.current.rotation.z = Math.sin(t * 9) * 0.012 * speed;
    wheels.current.forEach((w) => w && (w.rotation.z -= moved / 0.33));
  });

  return (
    <group ref={ref}>
      <group ref={chassis}>
        <Baked parts={body} />
        <Sign text="Angkutkita" position={[0, 0.5, 0.8]} width={1.24} height={0.27} background="#1768e5" />
        {[-0.45, 0.45].map((z) => (
          <mesh key={z} geometry={beam} material={headlight} position={[1.65, 0.6, z]} rotation={[0, 0, -0.07]} />
        ))}
        <mesh
          visible={false}
          position={[0, 1.1, 0]}
          onClick={(e) => {
            if (e.delta > 8) return;
            e.stopPropagation();
            pressed.current = true;
            onHonk();
          }}
        >
          <boxGeometry args={[3.4, 2, 1.6]} />
        </mesh>
      </group>
      {[[-1.05, 0.72], [1.05, 0.72], [-1.05, -0.72], [1.05, -0.72]].map(([x, z], i) => (
        <group key={i} position={[x, 0.33, z]} ref={(el) => { wheels.current[i] = el; }}>
          <Baked parts={wheel} />
        </group>
      ))}
    </group>
  );
};
