import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ball, box, cyl, person, type Part } from './bake';
import { Baked, Sign } from './Kit';
import { BUS_LANE, polar } from './layout';
import { headlight, windowLight } from './materials';
import { Glide, Spring } from './motion';
import { signals } from './signals';

const body: Part[] = [
  box(3.3, 0.86, 1.5, '#1768e5', [0, 0.32, 0], { r: 0.2 }),
  box(3.3, 0.2, 1.5, '#ffffff', [0, 1.84, 0], { r: 0.09 }),
  box(3.34, 0.12, 1.54, '#ffb743', [0, 0.72, 0], { r: 0.04 }),
  ...[-1.55, -0.78, 0, 0.78, 1.55].flatMap((x) => [0.68, -0.68].map((z) => box(0.1, 0.78, 0.09, '#1768e5', [x, 1.1, z], { r: 0.02 }))),
  box(0.8, 0.24, 0.6, '#ffffff', [-0.7, 2.02, 0], { r: 0.08 }),
  // Bumper and mirror
  box(0.12, 0.16, 1.3, '#e9eef5', [1.64, 0.36, 0], { r: 0.05 }),
  box(0.06, 0.26, 0.14, '#1d2330', [1.62, 1.34, 0.86], { r: 0.02 }),
  // Seats
  ...[-1.15, -0.4, 0.35].map((x) => box(0.12, 0.42, 1.1, '#e0a648', [x - 0.24, 1.1, 0], { r: 0.05 })),
  ball(0.13, '#ffffff', [1.62, 0.6, 0.48], { glow: true }),
  ball(0.13, '#ffffff', [1.62, 0.6, -0.48], { glow: true }),
];
const wheel: Part[] = [
  cyl(0.33, 0.33, 0.22, '#1d2330', [0, 0, -0.11], { rot: [Math.PI / 2, 0, 0] }),
  cyl(0.17, 0.17, 0.24, '#ffffff', [0, 0, -0.12], { rot: [Math.PI / 2, 0, 0] }),
  ...[0, 1, 2].map((i) => box(0.3, 0.035, 0.26, '#aab4c2', [0, -0.0175, 0], { r: 0, rot: [0, 0, (i * Math.PI) / 3] })),
];
const RIDERS: { x: number; z: number; parts: Part[] }[] = [
  { x: 1.02, z: -0.3, parts: person('#2c3444', '#c98f68', [0, 0, 0], Math.PI / 2, 0.95) },
  { x: 0.35, z: 0.32, parts: person('#f4a9a6', '#e0ad86', [0, 0, 0], Math.PI / 2, 0.92) },
  { x: -0.4, z: -0.28, parts: person('#3fa58a', '#a8704c', [0, 0, 0], Math.PI / 2, 0.95) },
  { x: -1.15, z: 0.3, parts: person('#ffb743', '#d79f78', [0, 0, 0], Math.PI / 2, 0.88) },
];
const beam = new THREE.ConeGeometry(1.05, 5, 20, 1, true).translate(0, -2.5, 0).rotateZ(Math.PI / 2);
const WHEELS = [[-1.05, 0.72], [1.05, 0.72], [-1.05, -0.72], [1.05, -0.72]];
const BRAKE_OFF = new THREE.Color('#8f2f2a');
const BRAKE_ON = new THREE.Color('#ff5a45');

/* ── Dust kicked up when it pulls away ───────────────────────────────────── */

const PUFFS = 18;
const dummy = new THREE.Object3D();
interface Puff { born: number; x: number; y: number; z: number; size: number }

/** Angkutkita, the transit project, doing its job: it has weight, springs and passengers. */
export const Bus: React.FC<{ parked: boolean; onHonk: () => void }> = ({ parked, onHonk }) => {
  const ref = useRef<THREE.Group>(null);
  const chassis = useRef<THREE.Group>(null);
  const wheels = useRef<(THREE.Group | null)[]>([]);
  const riders = useRef<(THREE.Group | null)[]>([]);
  const brakes = useRef<THREE.MeshBasicMaterial>(null);
  const glass = useRef<THREE.MeshBasicMaterial>(null);
  const dust = useRef<THREE.InstancedMesh>(null);
  const pressed = useRef(false);
  const drive = useMemo(
    () => ({
      started: false,
      at: new Glide(),
      back: new Glide(0.1),
      push: new Glide(),
      pitch: new Spring(),
      roll: new Spring(),
      heave: new Spring(),
      lean: new Spring(),
      odometer: 0,
      last: 0,
      since: 0,
    }),
    []
  );
  const state = useRef(drive);
  const puffs = useRef<Puff[]>(Array.from({ length: PUFFS }, () => ({ born: -10, x: 0, y: 0, z: 0, size: 0 })));
  const nextPuff = useRef(0);

  useFrame(({ clock }) => {
    if (!ref.current || !chassis.current) return;
    const s = state.current;
    const dt = signals.dt;
    const t = clock.elapsedTime;

    // Keeps a little behind the view, further when a panel is open.
    const back = s.back.to(parked ? 0.27 : 0.1, 0.9, dt);
    if (!s.started) {
      s.started = true;
      s.at.set(signals.phi - back);
    }
    const before = s.at.velocity;
    const a = s.at.toAngle(signals.phi - back, 0.24, dt, 1.7);
    const speed = s.at.velocity * BUS_LANE;
    const accel = s.push.to(((s.at.velocity - before) * BUS_LANE) / Math.max(dt, 0.004), 0.12, dt);
    const pace = Math.abs(speed);
    signals.bus = a;
    signals.busSpeed = pace;
    s.odometer += speed * dt;

    const [x, , z] = polar(a, BUS_LANE);
    ref.current.position.set(x, 0.04, z);
    ref.current.rotation.y = a;

    // Suspension: squats when pulling away, dives on the brakes, leans out of the bend.
    if (pressed.current) {
      pressed.current = false;
      s.heave.velocity += 3.4;
    }
    const cap = THREE.MathUtils.clamp;
    const pitch = s.pitch.to(cap(accel * 0.0021, -0.055, 0.055), 70, 0.32, dt);
    const roll = s.roll.to(0.045 * Math.min(1, (pace / 20) ** 2), 55, 0.4, dt);
    const road = (Math.sin(s.odometer * 1.9) + 0.6 * Math.sin(s.odometer * 4.3 + 1)) * 0.016 * Math.min(1, pace / 7);
    const heave = Math.max(-0.12, s.heave.to(road, 130, 0.3, dt));
    const idle = Math.sin(t * 19) * 0.0035 * (1 - Math.min(1, pace / 3));
    chassis.current.position.y = heave + idle;
    chassis.current.rotation.set(roll, 0, pitch);

    wheels.current.forEach((w, i) => {
      if (!w) return;
      w.rotation.z = -s.odometer / 0.33;
      if (w.parent) {
        // Front wheels steer into the bend.
        w.parent.rotation.y = i % 2 ? 0.07 * Math.min(1, pace / 2) : 0;
        w.parent.position.y = 0.33 + Math.max(0, heave) * 0.35;
      }
    });

    // Passengers are thrown the other way, a beat later.
    const lean = s.lean.to(cap(accel * 0.0055, -0.22, 0.22), 34, 0.35, dt);
    riders.current.forEach((r, i) => {
      if (!r) return;
      r.rotation.set(roll * 2.2, 0, lean * (i ? 1 : 0.4) + Math.sin(t * 0.9 + i * 2) * 0.02);
      r.position.y = 0.62 - heave * 0.6;
    });

    brakes.current?.color.copy(BRAKE_OFF).lerp(BRAKE_ON, cap(-accel * Math.sign(speed || 1) * 0.09, signals.night * 0.35, 1));
    if (glass.current) {
      glass.current.color.set('#dff0ff').lerp(windowLight.color, signals.night * 0.8);
      glass.current.opacity = 0.34 + signals.night * 0.08;
    }

    // Dust from the back wheels while it is working hard.
    s.since += dt;
    if (accel > 5 && pace > 1.2 && s.since > 0.05) {
      s.since = 0;
      const i = nextPuff.current++ % PUFFS;
      const [px, , pz] = polar(a - 1.75 / BUS_LANE, BUS_LANE + (i % 2 ? 0.55 : -0.55));
      puffs.current[i] = { born: t, x: px, y: 0.16, z: pz, size: 0.11 + ((i * 7) % 5) * 0.025 };
    }
    const m = dust.current;
    if (m) {
      let any = false;
      puffs.current.forEach((p, i) => {
        const age = (t - p.born) / 0.95;
        const alive = age >= 0 && age < 1;
        any ||= alive;
        dummy.position.set(p.x, p.y + age * 0.55, p.z);
        dummy.scale.setScalar(alive ? p.size * (0.5 + age * 1.7) * (1 - age * age) : 0);
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
      });
      m.visible = any;
      m.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <group ref={ref}>
        <group ref={chassis}>
          <Baked parts={body} />
          {RIDERS.map((r, i) => (
            <group key={i} ref={(el) => { riders.current[i] = el; }} position={[r.x, 0.62, r.z]}>
              <Baked parts={r.parts} shadow={false} />
            </group>
          ))}
          <mesh position={[0, 1.5, 0]}>
            <boxGeometry args={[3.14, 0.7, 1.38]} />
            <meshBasicMaterial ref={glass} color="#dff0ff" transparent opacity={0.34} depthWrite={false} />
          </mesh>
          {[0.52, -0.52].map((z) => (
            <mesh key={z} position={[-1.64, 0.62, z]}>
              <boxGeometry args={[0.06, 0.2, 0.24]} />
              <meshBasicMaterial ref={z > 0 ? brakes : undefined} color="#8f2f2a" />
            </mesh>
          ))}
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
        {WHEELS.map(([x, z], i) => (
          <group key={i} position={[x, 0.33, z]}>
            <group ref={(el) => { wheels.current[i] = el; }}>
              <Baked parts={wheel} />
            </group>
          </group>
        ))}
      </group>
      <instancedMesh ref={dust} args={[undefined, undefined, PUFFS]} frustumCulled={false} visible={false}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshBasicMaterial color="#f3eee8" transparent opacity={0.3} depthWrite={false} />
      </instancedMesh>
    </>
  );
};
