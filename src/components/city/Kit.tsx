import React, { useContext, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { bake, type Part } from './bake';
import { LINE, rad, turn, type V3 } from './layout';
import { clay, windowLight } from './materials';
import { Glide } from './motion';
import { PlaceContext } from './placeContext';
import { signals } from './signals';

/** A plot on the ring: x runs along the road, z towards the sea, origin on the building line. */
export const Plot: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => (
  <PlaceContext.Provider value={rad(at)}>
    <group rotation={[0, rad(at), 0]}>
      <group position={[0, 0, LINE]}>{children}</group>
    </group>
  </PlaceContext.Provider>
);

/** Static parts, baked into one mesh (plus one more for whatever lights up). */
export const Baked: React.FC<{ parts: Part[]; light?: THREE.Material; shadow?: boolean }> = ({
  parts,
  light = windowLight,
  shadow = true,
}) => {
  const [solid, glow] = useMemo(
    () => [bake(parts.filter((p) => !p.glow)), bake(parts.filter((p) => p.glow))],
    [parts]
  );
  return (
    <>
      {solid && <mesh geometry={solid} material={clay} castShadow={shadow} receiveShadow />}
      {glow && <mesh geometry={glow} material={light} />}
    </>
  );
};

type Animate = (group: THREE.Group, time: number, dt: number, lively: number) => void;

interface MovingProps {
  /** `lively` eases from 0 to 1 while `active`, so nothing snaps when a place is opened. */
  run: Animate;
  active?: boolean;
  /** How much faster its time runs when active. */
  fast?: number;
  position?: V3;
  children: React.ReactNode;
}

/** A moving group with its own clock, which sleeps while the camera is elsewhere in town. */
export const Moving: React.FC<MovingProps> = ({ run, active = false, fast = 1, position, children }) => {
  const at = useContext(PlaceContext);
  const ref = useRef<THREE.Group>(null);
  const own = useRef<{ time: number; lively: Glide } | null>(null);
  useFrame(() => {
    if (!ref.current) return;
    if (!signals.map && Math.abs(turn(signals.camera - at)) > 0.7) return;
    own.current ??= { time: at * 7, lively: new Glide() };
    const { lively } = own.current;
    const k = lively.to(active ? 1 : 0, 0.5, signals.dt);
    const dt = signals.dt * (1 + (fast - 1) * k);
    own.current.time += dt;
    run(ref.current, own.current.time, dt, k);
  });
  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  );
};

interface TapProps {
  size: V3;
  /** Base of the target, like the parts. */
  position: V3;
  onTap: () => void;
}

/** Invisible target, so taps never depend on hitting thin geometry. */
export const Tap: React.FC<TapProps> = ({ size, position, onTap }) => {
  const cursor = (e: ThreeEvent<PointerEvent>, value: string) => {
    const el = e.nativeEvent.target;
    if (el instanceof HTMLElement) el.style.cursor = value;
  };
  return (
    <mesh
      visible={false}
      position={[position[0], position[1] + size[1] / 2, position[2]]}
      onClick={(e) => {
        if (e.delta > 8) return;
        e.stopPropagation();
        onTap();
      }}
      onPointerOver={(e) => cursor(e, 'pointer')}
      onPointerOut={(e) => cursor(e, '')}
    >
      <boxGeometry args={size} />
    </mesh>
  );
};

interface SignProps {
  text: string;
  position: V3;
  width: number;
  height?: number;
  rotation?: V3;
  background?: string;
  color?: string;
  icon?: string;
}

const PX = 180;

const signTexture = (width: number, height: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * PX);
  canvas.height = Math.round(height * PX);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};
const touchTexture = (texture: THREE.Texture) => {
  texture.needsUpdate = true;
};

/** Painted signboard. Redrawn once the web font and icon have arrived. */
export const Sign: React.FC<SignProps> = ({
  text,
  position,
  width,
  height = 0.6,
  rotation,
  background = '#1d2330',
  color = '#ffffff',
  icon,
}) => {
  const texture = useMemo(() => signTexture(width, height), [width, height]);

  useEffect(() => {
    let live = true;
    let image: HTMLImageElement | null = null;
    const draw = () => {
      if (!live) return;
      const canvas = texture.image as HTMLCanvasElement;
      const g = canvas.getContext('2d')!;
      const { width: w, height: h } = canvas;
      g.fillStyle = background;
      g.fillRect(0, 0, w, h);
      const pad = h * 0.2;
      const iconSize = image ? h - pad * 2 : 0;
      let size = h * 0.52;
      const room = w - pad * 2 - (image ? iconSize + pad * 0.8 : 0);
      g.font = `600 ${size}px Geist, Inter, sans-serif`;
      const measured = g.measureText(text).width;
      if (measured > room) {
        size *= room / measured;
        g.font = `600 ${size}px Geist, Inter, sans-serif`;
      }
      const textWidth = g.measureText(text).width;
      let x = (w - textWidth - (image ? iconSize + pad * 0.8 : 0)) / 2;
      if (image) {
        g.save();
        g.beginPath();
        g.roundRect(x, pad, iconSize, iconSize, iconSize * 0.24);
        g.clip();
        g.drawImage(image, x, pad, iconSize, iconSize);
        g.restore();
        x += iconSize + pad * 0.8;
      }
      g.fillStyle = color;
      g.textBaseline = 'middle';
      g.fillText(text, x, h / 2 + size * 0.05);
      touchTexture(texture);
    };
    draw();
    document.fonts?.load('600 40px Geist').then(draw, () => {});
    if (icon) {
      const img = new Image();
      img.onload = () => {
        image = img;
        draw();
      };
      img.src = icon;
    }
    return () => {
      live = false;
    };
  }, [texture, text, background, color, icon]);

  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0, -0.045]} castShadow>
        <boxGeometry args={[width + 0.1, height + 0.1, 0.08]} />
        <meshLambertMaterial color={background} />
      </mesh>
      <mesh>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
};
