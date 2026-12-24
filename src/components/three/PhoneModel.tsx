import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useLoader } from '@react-three/fiber';
import { Clay } from './Clay';
import { INK, roundedPanelGeometry, roundedRectShape } from './kit';

const PHONE_W = 1;
const PHONE_H = 2.1;
const DEPTH = 0.09;

const bodyGeometry = (() => {
  const bevel = 0.022;
  const g = new THREE.ExtrudeGeometry(
    roundedRectShape(PHONE_W - bevel * 2, PHONE_H - bevel * 2, 0.15),
    { depth: DEPTH - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 14 }
  );
  g.center();
  return g;
})();
const screenGeometry = roundedPanelGeometry(PHONE_W - 0.07, PHONE_H - 0.07, 0.135);
const bumpGeometry = roundedPanelGeometry(0.42, 0.42, 0.12);

interface PhoneModelProps {
  shot: string;
  /** Back panel colour: each app keeps its own pastel. */
  color?: string;
}

export const PhoneModel: React.FC<PhoneModelProps> = ({ shot, color = '#dbe8f5' }) => {
  const texture = useLoader(THREE.TextureLoader, shot);
  const backGeometry = useMemo(() => roundedPanelGeometry(PHONE_W - 0.06, PHONE_H - 0.06, 0.14), []);

  return (
    <group>
      <mesh geometry={bodyGeometry} castShadow>
        <meshStandardMaterial color={INK} roughness={0.35} metalness={0.2} />
      </mesh>
      <mesh geometry={screenGeometry} position={[0, 0, DEPTH / 2 + 0.002]}>
        <meshBasicMaterial map={texture} map-anisotropy={8} toneMapped={false} />
      </mesh>
      <mesh geometry={backGeometry} position={[0, 0, -DEPTH / 2 - 0.002]} rotation={[0, Math.PI, 0]}>
        <Clay color={color} roughness={0.5} />
      </mesh>
      <group position={[0.21, 0.76, -DEPTH / 2]} rotation={[0, Math.PI, 0]}>
        <mesh geometry={bumpGeometry} position={[0, 0, 0.012]}>
          <Clay color="#ffffff" roughness={0.4} />
        </mesh>
        {[
          [-0.085, 0.085],
          [-0.085, -0.085],
          [0.09, 0],
        ].map(([x, y]) => (
          <mesh key={`${x}${y}`} position={[x, y, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.068, 0.072, 0.045, 24]} />
            <meshStandardMaterial color="#12161f" roughness={0.2} metalness={0.4} />
          </mesh>
        ))}
      </group>
      <mesh position={[PHONE_W / 2 + 0.004, 0.32, 0]}>
        <boxGeometry args={[0.014, 0.26, 0.035]} />
        <Clay color="#2c3444" />
      </mesh>
    </group>
  );
};
