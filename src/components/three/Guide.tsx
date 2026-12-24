import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Clay } from './Clay';
import { BRAND, INK, damp } from './kit';

export interface GuideDrive {
  /** Walk cycle position; advances with distance travelled. */
  phase: number;
  /** Forward lean from speeding up or slowing down. */
  lean: number;
  /** 0 standing … 1 walking. */
  stride: number;
  /** 0 … 1, raises and waves the right arm. */
  wave: number;
  /** Head direction, -1 … 1. */
  lookX: number;
  lookY: number;
}

interface GuideProps {
  drive: React.RefObject<GuideDrive>;
  /** Chapter outfit: 0 student, 1 intern, 2 finalist, 3 teacher, 4 shipping. */
  outfit?: number;
}

const JACKETS = ['#5b87c5', '#f1f3f7', '#232a3a', '#1768e5', '#232a3a'];
const SKIN = '#dba57f';
const HAIR = '#1b1a1f';

/** A small clay Ridho: round glasses, dark blazer, blue and orange lanyard. */
export const Guide: React.FC<GuideProps> = ({ drive, outfit = 2 }) => {
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const kneeL = useRef<THREE.Group>(null);
  const kneeR = useRef<THREE.Group>(null);
  const footL = useRef<THREE.Group>(null);
  const footR = useRef<THREE.Group>(null);
  const elbowL = useRef<THREE.Group>(null);
  const elbowR = useRef<THREE.Group>(null);
  const blink = useRef(2);

  useFrame(({ clock }, rawDt) => {
    const d = drive.current;
    const dt = Math.min(rawDt, 0.1);
    const t = clock.elapsedTime;
    const s = d.stride;
    const rest = Math.max(0, 1 - s * 2);
    const swing = Math.sin(d.phase);
    const reach = Math.cos(d.phase);

    // Legs: the knee folds while the leg travels forward and is straight when it lands.
    const leg = (hip: THREE.Group | null, knee: THREE.Group | null, foot: THREE.Group | null, side: number) => {
      if (!hip || !knee || !foot) return;
      const thigh = -swing * side * 0.56 * s;
      const fold = Math.max(0, reach * side) ** 1.4 * 1.05 * s;
      hip.rotation.x = thigh - fold * 0.32;
      knee.rotation.x = fold;
      foot.rotation.x = -(thigh + fold * 0.68) * 0.65;
    };
    leg(legL.current, kneeL.current, footL.current, 1);
    leg(legR.current, kneeR.current, footR.current, -1);

    // Arms swing against the legs, elbows loose.
    const idle = Math.sin(t * 1.25) * 0.035 * rest;
    if (armL.current && elbowL.current) {
      armL.current.rotation.x = swing * 0.62 * s + idle;
      elbowL.current.rotation.x = -(0.16 + s * (0.42 - swing * 0.3));
    }
    if (armR.current && elbowR.current) {
      const free = 1 - d.wave;
      armR.current.rotation.x = (-swing * 0.62 * s - idle) * free;
      armR.current.rotation.z = 0.12 + d.wave * 2.05;
      elbowR.current.rotation.x = -(0.16 + s * (0.42 + swing * 0.3)) * free;
      elbowR.current.rotation.z = d.wave * (0.42 + Math.sin(t * 8.5) * 0.42);
    }

    // Weight shifts over the standing leg; hips dip as both feet touch down.
    if (body.current) {
      const breathe = Math.sin(t * 1.9) * 0.009 * rest;
      body.current.position.y = Math.cos(d.phase * 2) * 0.026 * s - 0.012 * s + breathe;
      body.current.position.x = reach * 0.022 * s + Math.sin(t * 0.62) * 0.014 * rest;
      body.current.rotation.set(s * 0.07 + d.lean, swing * 0.13 * s, reach * -0.035 * s + Math.sin(t * 0.62) * -0.022 * rest - d.wave * 0.05);
    }
    if (head.current) {
      // The head stays level and looks ahead while the body works underneath it.
      head.current.rotation.y = damp(head.current.rotation.y, d.lookX * 0.6 - swing * 0.1 * s, 7, dt);
      head.current.rotation.x = damp(head.current.rotation.x, d.lookY * 0.35 - d.lean * 0.7 + Math.sin(t * 1.9 - 0.6) * 0.012, 7, dt);
      head.current.rotation.z = damp(head.current.rotation.z, d.wave * -0.13 + Math.sin(t * 0.43) * 0.03 * rest, 5, dt);
    }
    if (eyes.current) {
      if (t > blink.current + 0.16) blink.current = t + 1.8 + ((Math.sin(t * 91) + 1) / 2) * 3.4;
      const p = (t - blink.current) / 0.16;
      eyes.current.scale.y = p > 0 && p < 1 ? 1 - Math.sin(p * Math.PI) * 0.9 : 1;
    }
  });

  const jacket = JACKETS[outfit] ?? JACKETS[2];
  const hasLanyard = outfit >= 1 && outfit <= 3;

  return (
    <group>
      {[
        { hip: legL, knee: kneeL, foot: footL, x: -0.13 },
        { hip: legR, knee: kneeR, foot: footR, x: 0.13 },
      ].map(({ hip, knee, foot, x }) => (
        <group key={x} ref={hip} position={[x, 0.5, 0]}>
          <mesh position={[0, -0.1, 0]} castShadow>
            <capsuleGeometry args={[0.108, 0.13, 6, 14]} />
            <Clay color="#2c3444" />
          </mesh>
          <group ref={knee} position={[0, -0.21, 0]}>
            <mesh position={[0, -0.09, 0]} castShadow>
              <capsuleGeometry args={[0.098, 0.11, 6, 14]} />
              <Clay color="#2c3444" />
            </mesh>
            <group ref={foot} position={[0, -0.2, 0]}>
              <mesh position={[0, -0.02, 0.05]} scale={[1, 0.6, 1.5]} castShadow>
                <sphereGeometry args={[0.115, 16, 12]} />
                <Clay color="#ffffff" />
              </mesh>
            </group>
          </group>
        </group>
      ))}

      <group ref={body}>
        <mesh position={[0, 0.78, 0]} scale={[1, 1, 0.84]} castShadow>
          <capsuleGeometry args={[0.285, 0.24, 8, 22]} />
          <Clay color={jacket} />
        </mesh>
        {/* Shirt */}
        <mesh position={[0, 0.93, 0.155]} rotation={[0, 0, Math.PI / 4]} scale={[1, 1, 0.55]}>
          <boxGeometry args={[0.2, 0.2, 0.2]} />
          <Clay color={outfit === 1 ? '#c9d6ea' : '#27406e'} />
        </mesh>

        {hasLanyard && (
          <group>
            <mesh position={[-0.085, 0.86, 0.247]} rotation={[-0.08, 0, 0.32]}>
              <boxGeometry args={[0.045, 0.36, 0.02]} />
              <Clay color="#f39a3c" />
            </mesh>
            <mesh position={[0.085, 0.86, 0.247]} rotation={[-0.08, 0, -0.32]}>
              <boxGeometry args={[0.045, 0.36, 0.02]} />
              <Clay color={BRAND} />
            </mesh>
            <mesh position={[0, 0.63, 0.262]}>
              <boxGeometry args={[0.15, 0.11, 0.025]} />
              <Clay color={BRAND} />
            </mesh>
          </group>
        )}

        {outfit === 0 && (
          <group position={[0, 0.8, -0.32]}>
            <mesh castShadow>
              <capsuleGeometry args={[0.2, 0.18, 6, 16]} />
              <Clay color="#ffb743" />
            </mesh>
            <mesh position={[0, -0.08, -0.15]}>
              <boxGeometry args={[0.22, 0.16, 0.12]} />
              <Clay color="#e58a1c" />
            </mesh>
          </group>
        )}

        {[
          { arm: armL, elbow: elbowL, x: -0.31, tilt: -0.12 },
          { arm: armR, elbow: elbowR, x: 0.31, tilt: 0.12 },
        ].map(({ arm, elbow, x, tilt }) => (
          <group key={x} ref={arm} position={[x, 0.98, 0]} rotation={[0, 0, tilt]}>
            <mesh position={[0, -0.09, 0]} castShadow>
              <capsuleGeometry args={[0.086, 0.11, 6, 12]} />
              <Clay color={jacket} />
            </mesh>
            <group ref={elbow} position={[0, -0.18, 0]}>
              <mesh position={[0, -0.07, 0]} castShadow>
                <capsuleGeometry args={[0.079, 0.1, 6, 12]} />
                <Clay color={jacket} />
              </mesh>
              <mesh position={[0, -0.19, 0]}>
                <sphereGeometry args={[0.085, 14, 12]} />
                <Clay color={SKIN} />
              </mesh>
              {outfit === 4 && x > 0 && (
                <mesh position={[0.02, -0.24, 0.08]} rotation={[0.5, 0, 0]}>
                  <boxGeometry args={[0.13, 0.25, 0.03]} />
                  <Clay color={INK} />
                </mesh>
              )}
            </group>
          </group>
        ))}

        <group ref={head} position={[0, 1.2, 0]}>
          <mesh position={[0, 0.2, 0]} scale={[1, 0.98, 0.95]} castShadow>
            <sphereGeometry args={[0.31, 32, 24]} />
            <Clay color={SKIN} />
          </mesh>
          {/* Hair: cap plus a swept fringe */}
          <mesh position={[0, 0.235, -0.025]} rotation={[-0.42, 0, 0]} castShadow>
            <sphereGeometry args={[0.335, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
            <meshStandardMaterial color={HAIR} roughness={0.7} side={THREE.DoubleSide} />
          </mesh>
          {[
            [-0.15, 0.4, 0.2, 0.5],
            [-0.02, 0.43, 0.23, 0.35],
            [0.12, 0.42, 0.21, 0.1],
          ].map(([x, y, z, r]) => (
            <mesh key={x} position={[x, y, z]} rotation={[0.5, 0, r]} scale={[1.25, 0.6, 0.7]}>
              <sphereGeometry args={[0.12, 16, 12]} />
              <Clay color={HAIR} roughness={0.7} />
            </mesh>
          ))}
          {[-0.305, 0.305].map((x) => (
            <mesh key={x} position={[x, 0.17, 0]} scale={[0.5, 1, 0.8]}>
              <sphereGeometry args={[0.07, 12, 10]} />
              <Clay color={SKIN} />
            </mesh>
          ))}
          {/* Glasses */}
          <group position={[0, 0.195, 0.292]}>
            {[-0.115, 0.115].map((x) => (
              <mesh key={x} position={[x, 0, 0]} rotation={[0, x * 1.6, 0]}>
                <torusGeometry args={[0.082, 0.0125, 8, 28]} />
                <Clay color="#3a2c28" roughness={0.4} />
              </mesh>
            ))}
            <mesh position={[0, 0.01, 0.012]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.01, 0.01, 0.07, 8]} />
              <Clay color="#3a2c28" roughness={0.4} />
            </mesh>
          </group>
          <group ref={eyes} position={[0, 0.19, 0.272]}>
            {[-0.112, 0.112].map((x) => (
              <mesh key={x} position={[x, 0, 0]}>
                <sphereGeometry args={[0.031, 12, 10]} />
                <meshBasicMaterial color={INK} />
              </mesh>
            ))}
          </group>
          {/* Smile */}
          <mesh position={[0, 0.075, 0.272]} rotation={[0.25, 0, Math.PI + 0.45]}>
            <torusGeometry args={[0.055, 0.011, 6, 16, Math.PI - 0.9]} />
            <meshBasicMaterial color="#7a3f2c" />
          </mesh>
        </group>
      </group>
    </group>
  );
};
