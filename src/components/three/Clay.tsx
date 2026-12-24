import React, { useMemo } from 'react';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const Clay: React.FC<{ color: string; roughness?: number }> = ({
  color,
  roughness = 0.85,
}) => <meshStandardMaterial color={color} roughness={roughness} />;

interface BoxProps {
  size: [number, number, number];
  color: string;
  radius?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export const Box: React.FC<BoxProps> = ({ size, color, radius = 0.05, position, rotation }) => {
  const [w, h, d] = size;
  const geometry = useMemo(
    () => new RoundedBoxGeometry(w, h, d, 3, Math.min(radius, w / 2, h / 2, d / 2)),
    [w, h, d, radius]
  );
  return (
    <mesh geometry={geometry} position={position} rotation={rotation} castShadow receiveShadow>
      <Clay color={color} />
    </mesh>
  );
};
