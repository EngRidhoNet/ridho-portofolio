import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { MotionValue } from 'framer-motion';
import { Guide, type GuideDrive } from './Guide';
import {
  CompeteIsland,
  CuriousIsland,
  IndustryIsland,
  IslandBase,
  ShipIsland,
  TeachIsland,
  type IslandProps,
} from './Islands';
import { Clay } from './Clay';
import { damp, smooth } from './kit';

interface StoryWorldProps {
  /** 0 … 1 through the whole story, driven by scroll. */
  progress: MotionValue<number>;
  chapter: number;
  pokes: number[];
  onPoke: (chapter: number) => void;
  active: boolean;
}

// Each stop sits a little higher than the last: the walk is also a climb.
const STOPS: { at: [number, number, number]; top: string; side: string; Island: React.FC<IslandProps> }[] = [
  { at: [0, 0, 0], top: '#f5f9fd', side: '#94b9de', Island: CuriousIsland },
  { at: [11, 0.8, -1.2], top: '#f1f7f1', side: '#8db894', Island: IndustryIsland },
  { at: [22, 1.7, 0.4], top: '#fff3d9', side: '#e08a24', Island: CompeteIsland },
  { at: [33, 2.5, -1.2], top: '#fef1f0', side: '#d98a87', Island: TeachIsland },
  { at: [44, 3.4, 0], top: '#edfaf5', side: '#6fbba1', Island: ShipIsland },
];
const LAST = STOPS.length - 1;

/** Path control points: spot, exit, entry, spot, exit, … so spots are at 3i. */
const path = (() => {
  const points: THREE.Vector3[] = [];
  STOPS.forEach(({ at: [x, y, z] }, i) => {
    if (i > 0) points.push(new THREE.Vector3(x - 3.5, y, z + 0.9));
    points.push(new THREE.Vector3(x - 1.15, y, z + 2.15));
    if (i < LAST) points.push(new THREE.Vector3(x + 3.5, y, z + 0.9));
  });
  return new THREE.CatmullRomCurve3(points, false, 'centripetal');
})();
const segments = path.points.length - 1;

const steppingStones = STOPS.slice(0, -1).flatMap((_, i) =>
  [0.17, 0.39, 0.61, 0.83].map((f) => ({
    point: path.getPoint((3 * i + 1 + f) / segments),
    /** Where the stone sits in chapter units, e.g. 0.5 is halfway to stop 1. */
    at: i + (1 + f) / 3,
  }))
);

/** Scroll position → place on the path: linger on each island, then walk on. */
function placeOnPath(progress: number) {
  const x = Math.min(Math.max(progress, 0), 1) * LAST;
  const i = Math.min(Math.floor(x), LAST - 1);
  return i + smooth((x - i - 0.22) / 0.56);
}

const CONFETTI = 90;
const CONFETTI_COLORS = ['#1768e5', '#ffb743', '#f4a9a6', '#3fa58a', '#ffffff', '#8d79c9'];

const Confetti: React.FC<{ burst: number; chapter: number }> = ({ burst, chapter }) => {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const seen = useRef(burst);
  const age = useRef(Infinity);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const bits = useMemo(
    () =>
      Array.from({ length: CONFETTI }, (_, i) => {
        // Deterministic scatter: golden-angle spray with varied speed.
        const a = i * 2.39996;
        const r = 0.6 + ((i * 37) % 100) / 60;
        return {
          vx: Math.cos(a) * r,
          vz: Math.sin(a) * r * 0.8,
          vy: 3.6 + ((i * 53) % 100) / 32,
          spin: 3 + ((i * 29) % 100) / 16,
        };
      }),
    []
  );

  useLayoutEffect(() => {
    const color = new THREE.Color();
    bits.forEach((_, i) =>
      mesh.current?.setColorAt(i, color.set(CONFETTI_COLORS[i % CONFETTI_COLORS.length]))
    );
  }, [bits]);

  useFrame((_, dt) => {
    if (!mesh.current) return;
    if (seen.current !== burst) {
      seen.current = burst;
      age.current = 0;
      const [x, y, z] = STOPS[chapter].at;
      mesh.current.position.set(x + 0.6, y + 1.5, z - 0.5);
    }
    age.current += dt;
    const t = age.current;
    mesh.current.visible = t < 2.4;
    if (t >= 2.4) return;
    bits.forEach((b, i) => {
      dummy.position.set(b.vx * t * 1.5, b.vy * t - 3.4 * t * t, b.vz * t * 1.5);
      dummy.rotation.set(t * b.spin, t * b.spin * 0.7, i);
      dummy.scale.setScalar(Math.max(0, Math.min(1, (2.4 - t) * 1.6)));
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, CONFETTI]} visible={false} frustumCulled={false}>
      <boxGeometry args={[0.13, 0.08, 0.02]} />
      <meshBasicMaterial />
    </instancedMesh>
  );
};

/** Slow clouds behind the islands; their depth makes the camera moves legible. */
const Clouds: React.FC = () => {
  const group = useRef<THREE.Group>(null);
  const clouds = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        x: -7 + i * 4.1,
        y: 2.6 + ((i * 7) % 5) * 1.05 + i * 0.22,
        z: -7 - ((i * 5) % 4) * 2.6,
        s: 0.75 + ((i * 3) % 4) * 0.22,
      })),
    []
  );
  useFrame(({ clock }) => {
    group.current?.children.forEach((c, i) => {
      c.position.x = clouds[i].x + Math.sin(clock.elapsedTime * 0.12 + i * 1.7) * 0.9;
    });
  });
  return (
    <group ref={group}>
      {clouds.map(({ x, y, z, s }, i) => (
        <group key={i} position={[x, y, z]} scale={s}>
          {[
            [0, 0, 0.62],
            [0.7, -0.1, 0.46],
            [-0.68, -0.14, 0.42],
            [0.28, 0.32, 0.44],
          ].map(([cx, cy, r]) => (
            <mesh key={cx} position={[cx, cy, 0]} scale={[1.15, 0.85, 0.85]}>
              <sphereGeometry args={[r, 20, 16]} />
              <meshStandardMaterial color="#ffffff" roughness={1} transparent opacity={0.92} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

const World: React.FC<Omit<StoryWorldProps, 'active'>> = ({ progress, chapter, pokes, onPoke }) => {
  const walker = useRef<THREE.Group>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const sunTarget = useRef<THREE.Object3D>(null);
  const drive = useRef<GuideDrive>({ phase: 0, stride: 0, wave: 0, lookX: 0, lookY: 0 });
  const at = useRef(placeOnPath(progress.get()));
  const islands = useRef<(THREE.Group | null)[]>([]);
  const stones = useRef<(THREE.Mesh | null)[]>([]);
  const yaw = useRef(0);
  const orbit = useRef({ yaw: 0, dragging: false, lastX: 0 });
  const waveUntil = useRef(0);
  const seenPokes = useRef(pokes);
  const scratch = useRef({ pos: new THREE.Vector3(), ahead: new THREE.Vector3(), focus: new THREE.Vector3() });

  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const canvas = useThree((s) => s.gl.domElement);
  const isWide = size.width >= 768;

  // The copy sits on the left (or below, on phones); shift the scene off it.
  useLayoutEffect(() => {
    const { width: w, height: h } = size;
    camera.setViewOffset(w, h, isWide ? -w * 0.17 : 0, isWide ? h * 0.045 : h * 0.19, w, h);
    return () => camera.clearViewOffset();
  }, [camera, size, isWide]);

  // Horizontal drag looks around the island; vertical gestures stay with the page.
  useEffect(() => {
    const o = orbit.current;
    const down = (e: PointerEvent) => {
      o.dragging = true;
      o.lastX = e.clientX;
    };
    const move = (e: PointerEvent) => {
      if (!o.dragging) return;
      o.yaw = THREE.MathUtils.clamp(o.yaw - (e.clientX - o.lastX) * 0.0065, -1.1, 1.1);
      o.lastX = e.clientX;
    };
    const up = () => {
      o.dragging = false;
    };
    canvas.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      canvas.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [canvas]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const { pos, ahead, focus } = scratch.current;
    const d = drive.current;

    const before = at.current;
    at.current = damp(before, placeOnPath(progress.get()), 5.5, dt);
    const step = at.current - before;
    const speed = Math.abs(step) / dt;

    // Walker
    const u = (at.current * 3) / segments;
    path.getPoint(Math.min(u, 1), pos);
    path.getPoint(Math.min(Math.max(u + (step >= 0 ? 0.004 : -0.004), 0), 1), ahead);
    d.phase += Math.abs(step) * 34;
    d.stride = damp(d.stride, smooth(speed / 0.25), 9, dt);

    const between = at.current - Math.floor(at.current);
    if (walker.current) {
      walker.current.position.copy(pos);
      const heading = Math.atan2(ahead.x - pos.x, ahead.z - pos.z);
      // Walking: face along the path. Resting: turn to the reader.
      const target = d.stride > 0.25 ? heading : 0.25 + yaw.current;
      const diff = Math.atan2(
        Math.sin(target - walker.current.rotation.y),
        Math.cos(target - walker.current.rotation.y)
      );
      walker.current.rotation.y += diff * (1 - Math.exp(-9 * dt));
    }

    if (seenPokes.current !== pokes) {
      seenPokes.current = pokes;
      waveUntil.current = state.clock.elapsedTime + 1.8;
    }
    d.wave = damp(d.wave, state.clock.elapsedTime < waveUntil.current ? 1 : 0, 7, dt);
    d.lookX = d.stride > 0.25 ? 0 : state.pointer.x;
    d.lookY = d.stride > 0.25 ? 0 : -state.pointer.y;

    // Islands surface as the walker nears them and sink once he has left, which
    // also keeps finished chapters out from under the copy.
    islands.current.forEach((island, i) => {
      if (!island) return;
      const k = at.current - i;
      const away = k > 0 ? smooth((k - 0.5) / 0.42) : smooth((-k - 0.62) / 0.38);
      island.visible = away < 0.995;
      island.position.y = STOPS[i].at[1] - away * 13;
      island.rotation.z = away * (k > 0 ? 0.22 : -0.22);
    });
    stones.current.forEach((stone, i) => {
      if (!stone) return;
      const k = at.current - steppingStones[i].at;
      const gone = k > 0 ? smooth((k - 0.12) / 0.16) : smooth((-k - 0.52) / 0.14);
      stone.visible = gone < 0.99;
      stone.scale.setScalar(1 - gone);
    });

    // Camera: glide between island centres, rising back a little mid-walk.
    const i = Math.min(Math.floor(at.current), LAST - 1);
    const f = at.current - i;
    const a = STOPS[i].at;
    const b = STOPS[i + 1].at;
    focus.set(
      THREE.MathUtils.lerp(a[0], b[0], f),
      THREE.MathUtils.lerp(a[1], b[1], f) + 0.8,
      THREE.MathUtils.lerp(a[2], b[2], f)
    );
    const o = orbit.current;
    if (!o.dragging) o.yaw = damp(o.yaw, 0, 1.1, dt);
    yaw.current = damp(yaw.current, o.yaw + state.pointer.x * 0.07, 7, dt);
    const aspect = size.width / size.height;
    const reach = isWide ? Math.max(1, 1.45 / aspect) : Math.max(1, 0.98 / aspect);
    const dist = 16 * reach * (1 + Math.sin(between * Math.PI) * 0.12);
    camera.position.set(
      focus.x + Math.sin(yaw.current) * dist,
      focus.y + dist * 0.36,
      focus.z + Math.cos(yaw.current) * dist
    );
    camera.lookAt(focus);

    if (sun.current && sunTarget.current) {
      sunTarget.current.position.copy(focus);
      sun.current.position.set(focus.x - 5, focus.y + 11, focus.z + 7);
    }
  });

  return (
    <>
      <hemisphereLight args={['#ffffff', '#f1e9e1', 1.95]} />
      <object3D ref={sunTarget} />
      <directionalLight
        ref={(light) => {
          sun.current = light;
          if (light && sunTarget.current) light.target = sunTarget.current;
        }}
        intensity={1.5}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-radius={5}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-camera-far={34}
      />

      {STOPS.map(({ at: position, top, side, Island }, i) => (
        <group
          key={side}
          ref={(el) => {
            islands.current[i] = el;
          }}
          position={position}
        >
          <IslandBase top={top} side={side} />
          <Island pokes={pokes[i]} onPoke={() => onPoke(i)} />
        </group>
      ))}

      {steppingStones.map(({ point: p }, i) => (
        <mesh
          key={i}
          ref={(el) => {
            stones.current[i] = el;
          }}
          position={[p.x, p.y - 0.09, p.z]}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[0.4, 0.3, 0.18, 24]} />
          <Clay color="#ffffff" />
        </mesh>
      ))}

      <group ref={walker}>
        <Guide drive={drive} outfit={chapter} />
      </group>
      <Clouds />
      <Confetti burst={pokes.reduce((a, b) => a + b, 0)} chapter={chapter} />
    </>
  );
};

const StoryWorld: React.FC<StoryWorldProps> = ({ active, ...world }) => (
  <Canvas
    flat
    shadows
    dpr={[1, 1.75]}
    frameloop={active ? 'always' : 'never'}
    camera={{ fov: 30, near: 1, far: 120 }}
    style={{ touchAction: 'pan-y' }}
    aria-hidden="true"
  >
    <World {...world} />
  </Canvas>
);

export default StoryWorld;
