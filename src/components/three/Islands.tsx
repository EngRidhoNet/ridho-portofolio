import React, { Suspense, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { storeReleases } from '../../data/portfolioData';
import { Box, Clay } from './Clay';
import { BRAND, INK, backOut, damp, smooth } from './kit';
import { PhoneModel } from './PhoneModel';

export interface IslandProps {
  /** How many times this island's object has been used. */
  pokes: number;
  onPoke: () => void;
}

/** Seconds since the last poke (Infinity before the first one). */
function usePokeClock(pokes: number) {
  const seen = useRef(pokes);
  const startedAt = useRef(-Infinity);
  return (elapsed: number) => {
    if (seen.current !== pokes) {
      seen.current = pokes;
      startedAt.current = elapsed;
    }
    return elapsed - startedAt.current;
  };
}

/** Click target wrapper: pointer cursor, and ignores the end of a drag. */
const Tappable: React.FC<{ onTap: () => void; children: React.ReactNode }> = ({
  onTap,
  children,
}) => {
  const setCursor = (e: ThreeEvent<PointerEvent>, cursor: string) => {
    const target = e.nativeEvent.target;
    if (target instanceof HTMLElement) target.style.cursor = cursor;
  };
  return (
    <group
      onClick={(e) => {
        if (e.delta > 8) return;
        e.stopPropagation();
        onTap();
      }}
      onPointerOver={(e) => setCursor(e, 'pointer')}
      onPointerOut={(e) => setCursor(e, '')}
    >
      {children}
    </group>
  );
};

const islandProfile = [
  [0, 0],
  [3.55, 0],
  [3.72, -0.04],
  [3.82, -0.15],
  [3.84, -0.32],
  [3.7, -0.62],
  [3.2, -1.05],
  [2.1, -1.55],
  [0.8, -1.9],
  [0, -1.98],
].map(([x, y]) => new THREE.Vector2(x, y));
const islandGeometry = new THREE.LatheGeometry(islandProfile, 64);

export const IslandBase: React.FC<{ top: string; side: string }> = ({ top, side }) => (
  <group>
    <mesh geometry={islandGeometry} castShadow>
      <meshStandardMaterial color={side} roughness={0.9} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[3.6, 64]} />
      <Clay color={top} roughness={0.95} />
    </mesh>
  </group>
);

const Tree: React.FC<{
  position: [number, number, number];
  scale?: number;
  color?: string;
}> = ({ position, scale = 1, color = '#7fb58a' }) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 0.2, 0]} castShadow>
      <cylinderGeometry args={[0.06, 0.08, 0.4, 10]} />
      <Clay color="#8a6a55" />
    </mesh>
    <mesh position={[0, 0.72, 0]} castShadow>
      <sphereGeometry args={[0.42, 20, 16]} />
      <Clay color={color} />
    </mesh>
    <mesh position={[0.18, 1.02, 0.05]} castShadow>
      <sphereGeometry args={[0.26, 18, 14]} />
      <Clay color={color} />
    </mesh>
  </group>
);

/* ── 01 · A book that opens into the mosque-management paper ─────────────── */

export const CuriousIsland: React.FC<IslandProps> = ({ pokes, onPoke }) => {
  const cover = useRef<THREE.Group>(null);
  const mosque = useRef<THREE.Group>(null);
  const open = useRef(0);
  const isOpen = pokes % 2 === 1;

  useFrame(({ clock }, dt) => {
    open.current = damp(open.current, isOpen ? 1 : 0, 4.5, dt);
    // Ajar and breathing while closed, so it reads as something to open.
    const ajar = 0.2 + Math.sin(clock.elapsedTime * 1.8) * 0.07;
    if (cover.current) cover.current.rotation.z = ajar + open.current * (Math.PI - 0.06 - ajar);
    if (mosque.current) {
      const grow = backOut((open.current - 0.35) / 0.65);
      mosque.current.scale.set(1, Math.max(grow, 0.001), 1);
      mosque.current.visible = open.current > 0.36;
    }
  });

  return (
    <group>
      <Tappable onTap={onPoke}>
        <group position={[0.75, 0.02, -0.75]} rotation={[0, -0.12, 0]}>
          {/* Right half: back cover and pages */}
          <Box size={[2, 0.1, 2.7]} color={BRAND} position={[1, 0.06, 0]} />
          <Box size={[1.88, 0.24, 2.54]} color="#ffffff" radius={0.03} position={[0.95, 0.22, 0]} />
          {/* Front cover hinges on the spine */}
          <group ref={cover} position={[0, 0.34, 0]}>
            <Box size={[2, 0.1, 2.7]} color={BRAND} position={[1, 0.05, 0]} />
            <Box size={[1.3, 0.03, 0.2]} color="#ffb743" radius={0.01} position={[1, 0.11, -0.6]} />
            <Box size={[0.9, 0.03, 0.12]} color="#ffffff" radius={0.01} position={[1, 0.11, -0.25]} />
          </group>
          <group ref={mosque} position={[0.98, 0.34, -0.05]}>
            <Box size={[1.25, 0.62, 1.1]} color="#fdfaf3" position={[0, 0.31, 0]} />
            <mesh position={[0, 0.62, 0]} castShadow>
              <sphereGeometry args={[0.46, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <Clay color="#3fa58a" />
            </mesh>
            <mesh position={[0, 1.2, 0]}>
              <coneGeometry args={[0.04, 0.28, 10]} />
              <Clay color="#ffb743" />
            </mesh>
            {[-0.32, 0, 0.32].map((x) => (
              <Box key={x} size={[0.18, 0.34, 0.04]} color="#3fa58a" radius={0.02} position={[x, 0.2, 0.55]} />
            ))}
            {[-0.74, 0.74].map((x) => (
              <group key={x} position={[x, 0, 0.42]}>
                <mesh position={[0, 0.6, 0]} castShadow>
                  <cylinderGeometry args={[0.08, 0.1, 1.2, 14]} />
                  <Clay color="#fdfaf3" />
                </mesh>
                <mesh position={[0, 1.32, 0]} castShadow>
                  <coneGeometry args={[0.13, 0.28, 14]} />
                  <Clay color="#3fa58a" />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      </Tappable>

      {/* Reading pile */}
      <group position={[-2.05, 0, -0.95]}>
        <Box size={[1.15, 0.24, 0.85]} color="#f4a9a6" position={[0, 0.12, 0]} rotation={[0, 0.2, 0]} />
        <Box size={[1.05, 0.2, 0.8]} color="#ffb743" position={[0.05, 0.34, 0]} rotation={[0, -0.15, 0]} />
        <Box size={[0.95, 0.26, 0.72]} color="#3fa58a" position={[-0.03, 0.57, 0]} rotation={[0, 0.34, 0]} />
        <Box size={[0.9, 0.16, 0.7]} color={INK} position={[0.03, 0.78, 0]} rotation={[0, 0.05, 0]} />
        {/* Graduation cap on top */}
        <group position={[0, 0.9, 0]} rotation={[0.06, 0.6, -0.08]}>
          <mesh position={[0, 0.07, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.26, 0.18, 20]} />
            <Clay color="#2c3a5e" />
          </mesh>
          <Box size={[0.72, 0.05, 0.72]} color="#2c3a5e" radius={0.02} position={[0, 0.19, 0]} />
          <Box size={[0.03, 0.3, 0.03]} color="#ffb743" radius={0.01} position={[0.35, 0.05, 0.35]} />
        </group>
      </group>
      <Tree position={[-0.75, 0, -2.45]} scale={1.15} color="#8fbcd9" />
      <Tree position={[-2.75, 0, 0.75]} scale={0.6} color="#8fbcd9" />
    </group>
  );
};

/* ── 02 · Two offices whose lights come on floor by floor ────────────────── */

const tmp = new THREE.Object3D();
const tmpColor = new THREE.Color();
const windowOff = new THREE.Color('#9fb4c4');
const windowOn = new THREE.Color('#ffd57a');

const Tower: React.FC<{
  position: [number, number, number];
  size: [number, number, number];
  cols: number;
  rows: number;
  color: string;
  sinceOn: React.RefObject<number>;
  delay: number;
}> = ({ position, size, cols, rows, color, sinceOn, delay }) => {
  const windows = useRef<THREE.InstancedMesh>(null);
  const [w, h, d] = size;

  useLayoutEffect(() => {
    const mesh = windows.current;
    if (!mesh) return;
    let i = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        tmp.position.set(
          ((c + 0.5) / cols - 0.5) * (w - 0.24),
          0.75 + (r / rows) * (h - 0.95),
          d / 2 + 0.01
        );
        tmp.updateMatrix();
        mesh.setMatrixAt(i, tmp.matrix);
        mesh.setColorAt(i, windowOff);
        i++;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [cols, rows, w, h, d]);

  useFrame(() => {
    const mesh = windows.current;
    if (!mesh?.instanceColor) return;
    for (let i = 0; i < cols * rows; i++) {
      const row = Math.floor(i / cols);
      // A couple of desks are always lit; the rest follow the switch.
      const always = (i * 7) % 11 === 0 ? 1 : 0;
      const lit = Math.max(always, smooth((sinceOn.current - delay - row * 0.13 - ((i * 5) % 4) * 0.05) / 0.2));
      mesh.setColorAt(i, tmpColor.copy(windowOff).lerp(windowOn, lit));
    }
    mesh.instanceColor.needsUpdate = true;
  });

  return (
    <group position={position}>
      <Box size={size} color={color} radius={0.1} position={[0, h / 2, 0]} />
      <Box size={[w * 0.55, 0.16, d * 0.55]} color="#ffffff" position={[0, h + 0.07, 0]} />
      <Box size={[0.42, 0.5, 0.06]} color={INK} radius={0.02} position={[0, 0.26, d / 2 + 0.01]} />
      <instancedMesh ref={windows} args={[undefined, undefined, cols * rows]}>
        <boxGeometry args={[((w - 0.24) / cols) * 0.62, 0.22, 0.04]} />
        <meshBasicMaterial />
      </instancedMesh>
    </group>
  );
};

const CARD_COLORS = ['#ffb743', '#f4a9a6', '#8fb8ea'];

export const IndustryIsland: React.FC<IslandProps> = ({ pokes, onPoke }) => {
  const since = useRef(-1);
  const cards = useRef<(THREE.Group | null)[]>([]);
  const isOn = pokes % 2 === 1;

  useFrame((_, dt) => {
    since.current = isOn ? Math.max(since.current, 0) + dt : -1;
    // Sprint cards cross the board from left to right while the lights are on.
    cards.current.forEach((card, i) => {
      if (!card) return;
      const target = isOn ? 0.52 : -0.52 + i * 0.12;
      card.position.x = damp(card.position.x, target, isOn ? 2.4 - i * 0.55 : 5, dt);
    });
  });

  return (
    <group>
      <Tappable onTap={onPoke}>
        <Tower position={[0.35, 0, -1.55]} size={[1.7, 3.5, 1.4]} cols={4} rows={8} color="#ffffff" sinceOn={since} delay={0} />
        <Tower position={[2.05, 0, -0.75]} size={[1.35, 2.3, 1.25]} cols={3} rows={5} color="#f6d9a8" sinceOn={since} delay={0.35} />
      </Tappable>

      {/* Sprint board */}
      <group position={[-1.75, 0, -1.05]} rotation={[0, 0.32, 0]}>
        {[-0.72, 0.72].map((x) => (
          <Box key={x} size={[0.08, 1.7, 0.08]} color="#8a6a55" position={[x, 0.85, -0.05]} />
        ))}
        <Box size={[1.9, 1.15, 0.09]} color="#ffffff" position={[0, 1.2, 0]} />
        {[-0.26, 0.26].map((x) => (
          <Box key={x} size={[0.025, 0.95, 0.02]} color="#cdd6dd" radius={0.005} position={[x, 1.2, 0.05]} />
        ))}
        {CARD_COLORS.map((color, i) => (
          <group
            key={color}
            ref={(el) => {
              cards.current[i] = el;
            }}
            position={[-0.52 + i * 0.12, 1.5 - i * 0.3, 0.07]}
          >
            <Box size={[0.4, 0.22, 0.04]} color={color} radius={0.02} />
          </group>
        ))}
      </group>

      <Tree position={[-0.75, 0, -2.6]} />
      <Tree position={[2.95, 0, 0.55]} scale={0.7} />
      <Tree position={[-3, 0, 0.35]} scale={0.6} />
    </group>
  );
};

/* ── 03 · Trophy, podium and the Angkutkita minibus on its loop ──────────── */

const trophyProfile = [
  [0, 0],
  [0.42, 0],
  [0.42, 0.1],
  [0.16, 0.2],
  [0.09, 0.36],
  [0.09, 0.52],
  [0.24, 0.62],
  [0.42, 0.85],
  [0.5, 1.2],
  [0.52, 1.42],
  [0.46, 1.42],
  [0.42, 1.18],
  [0.3, 0.86],
  [0, 0.74],
].map(([x, y]) => new THREE.Vector2(x, y));

const Minibus: React.FC = () => {
  const bus = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!bus.current) return;
    const a = -clock.elapsedTime * 0.42;
    bus.current.position.set(Math.cos(a) * 3.02, 0.03 + Math.abs(Math.sin(clock.elapsedTime * 9)) * 0.012, Math.sin(a) * 3.02);
    bus.current.rotation.y = -a + Math.PI / 2;
  });
  return (
    <group ref={bus}>
      <Box size={[1, 0.42, 0.5]} color={BRAND} radius={0.1} position={[0, 0.36, 0]} />
      <Box size={[0.94, 0.26, 0.46]} color="#dff0ff" radius={0.08} position={[0, 0.58, 0]} />
      <Box size={[1, 0.08, 0.5]} color="#ffffff" radius={0.04} position={[0, 0.74, 0]} />
      {[-0.3, 0.3].flatMap((x) =>
        [-0.23, 0.23].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.13, z]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.12, 0.12, 0.08, 18]} />
            <Clay color={INK} />
          </mesh>
        ))
      )}
    </group>
  );
};

export const CompeteIsland: React.FC<IslandProps> = ({ pokes, onPoke }) => {
  const trophy = useRef<THREE.Group>(null);
  const sincePoke = usePokeClock(pokes);

  useFrame(({ clock }) => {
    if (!trophy.current) return;
    const t = clock.elapsedTime;
    const since = sincePoke(t);
    const jump = since < 1.1 ? Math.sin((since / 1.1) * Math.PI) : 0;
    trophy.current.position.y = 1.08 + jump * 1.25;
    trophy.current.rotation.y = t * 0.5 + (since < 1.1 ? smooth(since / 1.1) * Math.PI * 4 : 0);
  });

  return (
    <group>
      {/* Ring road */}
      <mesh position={[0, 0.022, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[2.68, 3.36, 72]} />
        <Clay color="#4a5162" />
      </mesh>
      {Array.from({ length: 20 }, (_, i) => {
        const a = (i / 20) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 3.02, 0.03, Math.sin(a) * 3.02]}
            rotation={[-Math.PI / 2, 0, -a + Math.PI / 2]}
          >
            <planeGeometry args={[0.3, 0.05]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        );
      })}
      <Minibus />

      <group position={[0.55, 0, -0.7]}>
        <Box size={[1.15, 1.06, 1.1]} color="#ffffff" radius={0.07} position={[0, 0.53, 0]} />
        <Box size={[1.05, 0.7, 1.05]} color="#f4cbca" radius={0.07} position={[-1.1, 0.35, 0]} />
        <Box size={[1.05, 0.48, 1.05]} color="#dbe8f5" radius={0.07} position={[1.1, 0.24, 0]} />
        <Tappable onTap={onPoke}>
          <group ref={trophy} position={[0, 1.08, 0]}>
            <mesh castShadow>
              <latheGeometry args={[trophyProfile, 40]} />
              <meshStandardMaterial color="#ffc23d" roughness={0.32} metalness={0.25} side={THREE.DoubleSide} />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.5, 1.08, 0]} rotation={[0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2]}>
                <torusGeometry args={[0.21, 0.045, 10, 22, Math.PI]} />
                <meshStandardMaterial color="#ffc23d" roughness={0.32} metalness={0.25} />
              </mesh>
            ))}
          </group>
        </Tappable>
      </group>

      {/* Bunting poles */}
      {[
        [-1.75, -1.75, BRAND],
        [2.1, -1.55, '#e2574c'],
      ].map(([x, z, color]) => (
        <group key={String(color)} position={[x as number, 0, z as number]}>
          <Box size={[0.07, 2.5, 0.07]} color="#ffffff" radius={0.03} position={[0, 1.25, 0]} />
          <Box size={[0.75, 0.45, 0.04]} color={color as string} radius={0.02} position={[0.4, 2.22, 0]} />
        </group>
      ))}
    </group>
  );
};

/* ── 04 · A class that stands up when you call on it ─────────────────────── */

const SHIRTS = ['#1768e5', '#ffb743', '#3fa58a', '#ffffff', '#e2574c', '#8d79c9'];
const SKINS = ['#c98f68', '#e0ad86', '#a8704c', '#d79f78'];

function boardTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 288;
  const g = c.getContext('2d')!;
  g.fillStyle = '#24513f';
  g.fillRect(0, 0, 512, 288);
  g.strokeStyle = '#eef7f1';
  g.fillStyle = '#eef7f1';
  g.lineWidth = 5;
  // A small neural network, chalked by hand.
  const layers = [
    [90, [80, 144, 208]],
    [200, [60, 116, 172, 228]],
    [310, [112, 176]],
  ] as const;
  g.globalAlpha = 0.45;
  g.lineWidth = 2;
  for (let l = 0; l < 2; l++) {
    for (const y1 of layers[l][1]) {
      for (const y2 of layers[l + 1][1]) {
        g.beginPath();
        g.moveTo(layers[l][0], y1);
        g.lineTo(layers[l + 1][0], y2);
        g.stroke();
      }
    }
  }
  g.globalAlpha = 1;
  g.lineWidth = 5;
  for (const [x, ys] of layers) {
    for (const y of ys) {
      g.beginPath();
      g.arc(x, y, 15, 0, Math.PI * 2);
      g.fillStyle = '#24513f';
      g.fill();
      g.stroke();
    }
  }
  g.fillStyle = '#ffd57a';
  g.font = '700 92px Geist, Inter, sans-serif';
  g.fillText('AI', 372, 176);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export const TeachIsland: React.FC<IslandProps> = ({ pokes, onPoke }) => {
  const bodies = useRef<THREE.InstancedMesh>(null);
  const heads = useRef<THREE.InstancedMesh>(null);
  const sincePoke = usePokeClock(pokes);
  const board = useMemo(() => boardTexture(), []);

  const seats = useMemo(() => {
    const list: { x: number; z: number; wave: number }[] = [];
    [3, 4, 5, 6].forEach((count, row) => {
      for (let i = 0; i < count; i++) {
        const a = ((i - (count - 1) / 2) / count) * 1.9;
        const r = 1.35 + row * 0.62;
        // Seats fan out around the board, facing it.
        list.push({ x: Math.sin(a) * r + 0.75, z: Math.cos(a) * r - 2.05, wave: row * 0.12 + i * 0.05 });
      }
    });
    return list;
  }, []);

  useLayoutEffect(() => {
    seats.forEach((_, i) => {
      bodies.current?.setColorAt(i, tmpColor.set(SHIRTS[(i * 5) % SHIRTS.length]));
      heads.current?.setColorAt(i, tmpColor.set(i % 3 === 0 ? '#2b2530' : SKINS[i % SKINS.length]));
    });
  }, [seats]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const since = sincePoke(t);
    seats.forEach((s, i) => {
      const local = since - s.wave;
      const hop =
        local > 0 && local < 1.5 ? Math.abs(Math.sin((local / 0.5) * Math.PI)) * 0.42 * (1 - local / 1.6) : 0;
      const y = hop + Math.sin(t * 1.6 + i) * 0.012;
      tmp.position.set(s.x, 0.24 + y, s.z);
      tmp.rotation.set(0, 0, 0);
      tmp.updateMatrix();
      bodies.current?.setMatrixAt(i, tmp.matrix);
      tmp.position.y = 0.59 + y;
      tmp.updateMatrix();
      heads.current?.setMatrixAt(i, tmp.matrix);
    });
    if (bodies.current) bodies.current.instanceMatrix.needsUpdate = true;
    if (heads.current) heads.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <Tappable onTap={onPoke}>
        <group position={[0.75, 0, -2.35]}>
          {[-1, 1].map((s) => (
            <Box key={s} size={[0.09, 2.5, 0.09]} color="#8a6a55" position={[s * 1.2, 1.25, -0.06]} />
          ))}
          <Box size={[2.75, 1.6, 0.1]} color="#c79a6b" radius={0.04} position={[0, 1.75, 0]} />
          <mesh position={[0, 1.75, 0.056]}>
            <planeGeometry args={[2.55, 1.42]} />
            <meshBasicMaterial map={board} />
          </mesh>
        </group>
        <instancedMesh ref={bodies} args={[undefined, undefined, seats.length]} castShadow frustumCulled={false}>
          <capsuleGeometry args={[0.15, 0.2, 6, 14]} />
          <Clay color="#ffffff" />
        </instancedMesh>
        <instancedMesh ref={heads} args={[undefined, undefined, seats.length]} castShadow frustumCulled={false}>
          <sphereGeometry args={[0.155, 18, 14]} />
          <Clay color="#ffffff" />
        </instancedMesh>
      </Tappable>
      <Tree position={[-2.3, 0, -1.55]} color="#e58f8c" scale={1.1} />
      <Tree position={[-2.95, 0, 0.1]} color="#e58f8c" scale={0.65} />
    </group>
  );
};

/* ── 05 · Five phones running the five shipped apps ──────────────────────── */

const PHONE_SPOTS = storeReleases.map((app, i) => {
  const a = (i - (storeReleases.length - 1) / 2) * 0.42;
  return {
    app,
    x: Math.sin(a) * 3.1 + 0.3,
    z: -Math.cos(a) * 2.6 + 1.55,
    turn: -a * 0.62,
    scale: 1.02 + (i % 2) * 0.2,
  };
});

const AppPhone: React.FC<{ spot: (typeof PHONE_SPOTS)[number]; order: number; pokes: number }> = ({
  spot,
  order,
  pokes,
}) => {
  const ref = useRef<THREE.Group>(null);
  const sincePoke = usePokeClock(pokes);
  const [shot, setShot] = React.useState(0);
  const pending = useRef(false);
  const lastPokes = useRef(pokes);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    const local = (sincePoke(t) - order * 0.11) / 0.85;
    if (lastPokes.current !== pokes) {
      lastPokes.current = pokes;
      pending.current = true;
    }
    // Swap the screen while the phone's back faces the camera.
    if (pending.current && local > 0.5) {
      pending.current = false;
      setShot((s) => (s + 1) % spot.app.shots.length);
    }
    const spin = local > 0 && local < 1 ? smooth(local) * Math.PI * 2 : 0;
    const hop = local > 0 && local < 1 ? Math.sin(local * Math.PI) * 0.35 : 0;
    ref.current.rotation.y = spot.turn + spin;
    ref.current.position.y = 1.12 * spot.scale + hop + Math.sin(t * 1.3 + order) * 0.03;
  });

  return (
    <group ref={ref} position={[spot.x, 1.12 * spot.scale, spot.z]} rotation={[0, spot.turn, 0]} scale={spot.scale}>
      <Suspense fallback={null}>
        <PhoneModel shot={spot.app.shots[shot]} color={spot.app.surface} />
      </Suspense>
    </group>
  );
};

export const ShipIsland: React.FC<IslandProps> = ({ pokes, onPoke }) => (
  <group>
    <Tappable onTap={onPoke}>
      {PHONE_SPOTS.map((spot, i) => (
        <AppPhone key={spot.app.id} spot={spot} order={i} pokes={pokes} />
      ))}
    </Tappable>
    {PHONE_SPOTS.map((spot) => (
      <mesh key={spot.app.id} position={[spot.x, 0.04, spot.z]} receiveShadow>
        <cylinderGeometry args={[0.62 * spot.scale, 0.66 * spot.scale, 0.08, 32]} />
        <Clay color={spot.app.surface} />
      </mesh>
    ))}
    <Tree position={[-0.6, 0, -2.75]} color="#58b196" scale={1.2} />
    <Tree position={[2.6, 0, -2]} color="#58b196" scale={0.8} />
  </group>
);
