import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Clay } from './Clay';
import { BRAND, INK, damp } from './kit';

export interface GuideDrive {
  /** Walk cycle position; advances with distance travelled. */
  phase: number;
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

  useFrame(({ clock }, dt) => {
    const d = drive.current;
    const t = clock.elapsedTime;
    const swing = Math.sin(d.phase) * 0.75 * d.stride;
    if (legL.current) legL.current.rotation.x = swing;
    if (legR.current) legR.current.rotation.x = -swing;
    if (armL.current) armL.current.rotation.x = -swing * 0.9;
    if (armR.current) {
      armR.current.rotation.x = swing * 0.9 * (1 - d.wave);
      armR.current.rotation.z = 0.12 + d.wave * (2.45 + Math.sin(t * 11) * 0.28);
    }
    if (body.current) {
      const breathe = Math.sin(t * 2.1) * 0.012 * (1 - d.stride);
      body.current.position.y = Math.abs(Math.sin(d.phase)) * 0.07 * d.stride + breathe;
      body.current.rotation.x = d.stride * 0.08;
    }
    if (head.current) {
      head.current.rotation.y = damp(head.current.rotation.y, d.lookX * 0.6, 6, dt);
      head.current.rotation.x = damp(head.current.rotation.x, d.lookY * 0.35, 6, dt);
      head.current.rotation.z = damp(head.current.rotation.z, d.wave * -0.12, 6, dt);
    }
    if (eyes.current) eyes.current.scale.y = t % 3.7 < 0.12 ? 0.12 : 1;
  });

  const jacket = JACKETS[outfit] ?? JACKETS[2];
  const hasLanyard = outfit >= 1 && outfit <= 3;

  return (
    <group>
      {[
        { ref: legL, x: -0.13 },
        { ref: legR, x: 0.13 },
      ].map(({ ref, x }) => (
        <group key={x} ref={ref} position={[x, 0.5, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.105, 0.24, 6, 14]} />
            <Clay color="#2c3444" />
          </mesh>
          <mesh position={[0, -0.43, 0.05]} scale={[1, 0.6, 1.5]} castShadow>
            <sphereGeometry args={[0.115, 16, 12]} />
            <Clay color="#ffffff" />
          </mesh>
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
          { ref: armL, x: -0.31, tilt: -0.12 },
          { ref: armR, x: 0.31, tilt: 0.12 },
        ].map(({ ref, x, tilt }) => (
          <group key={x} ref={ref} position={[x, 0.98, 0]} rotation={[0, 0, tilt]}>
            <mesh position={[0, -0.17, 0]} castShadow>
              <capsuleGeometry args={[0.083, 0.25, 6, 12]} />
              <Clay color={jacket} />
            </mesh>
            <mesh position={[0, -0.37, 0]}>
              <sphereGeometry args={[0.085, 14, 12]} />
              <Clay color={SKIN} />
            </mesh>
            {outfit === 4 && x > 0 && (
              <mesh position={[0.02, -0.42, 0.08]} rotation={[0.5, 0, 0]}>
                <boxGeometry args={[0.13, 0.25, 0.03]} />
                <Clay color={INK} />
              </mesh>
            )}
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
