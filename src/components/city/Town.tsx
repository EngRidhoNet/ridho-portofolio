import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ball, box, cyl, gable, place, tree, type Part } from './bake';
import { Baked } from './Kit';
import { HOUSES, HOUSE_STEP, ISLAND, LINE, ROAD, STOPS, polar, rad } from './layout';
import { festiveLight, lampPool, sea, setLights } from './materials';
import { signals } from './signals';

/* ── Sky, light and time of day ──────────────────────────────────────────── */

const SKY: [number, string][] = [
  [0, '#cfe3f5'],
  [40, '#d3e7f6'],
  [78, '#c6e0f4'],
  [108, '#fde0ac'],
  [147, '#f5b9a8'],
  [170, '#a98cc0'],
  [196, '#4f5391'],
  [235, '#28306a'],
  [316, '#1c2456'],
  [338, '#6f74b0'],
  [360, '#cfe3f5'],
];
const NIGHT: [number, number][] = [
  [0, 0],
  [138, 0],
  [170, 0.5],
  [205, 1],
  [322, 1],
  [352, 0],
  [360, 0],
];
const GOLDEN: [number, number][] = [
  [0, 0.15],
  [78, 0],
  [112, 0.8],
  [150, 1],
  [190, 0],
  [360, 0.15],
];

const between = (keys: [number, number][], deg: number) => {
  const i = Math.max(1, keys.findIndex(([d]) => d >= deg));
  const [a, va] = keys[i - 1];
  const [b, vb] = keys[i];
  return va + (vb - va) * ((deg - a) / (b - a));
};
const skyStops = SKY.map(([d, c]) => [d, new THREE.Color(c)] as const);
const skyAt = (deg: number, out: THREE.Color) => {
  const i = Math.max(1, skyStops.findIndex(([d]) => d >= deg));
  const [a, ca] = skyStops[i - 1];
  const [b, cb] = skyStops[i];
  return out.copy(ca).lerp(cb, (deg - a) / (b - a));
};

const WHITE = new THREE.Color('#ffffff');
const HEMI_NIGHT = new THREE.Color('#8f9df0');
const GROUND_DAY = new THREE.Color('#f1e9e1');
const GROUND_NIGHT = new THREE.Color('#5b5a94');
const SUN_GOLD = new THREE.Color('#ffc98a');
const MOON = new THREE.Color('#a9b8ff');

const starGeometry = (() => {
  const points: number[] = [];
  for (let i = 0; i < 420; i++) {
    const a = i * 2.39996;
    const h = 0.04 + ((i * 73) % 100) / 115;
    const r = Math.sqrt(1 - h * h);
    points.push(Math.cos(a) * r * 300, h * 300, Math.sin(a) * r * 300);
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
})();

const fog = new THREE.Fog('#cfe3f5', 24, 92);

export const Sky: React.FC<{ festive: boolean; shadows: boolean }> = ({ festive, shadows }) => {
  const hemi = useRef<THREE.HemisphereLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const sunTarget = useRef<THREE.Object3D>(null);
  const stars = useRef<THREE.PointsMaterial>(null);
  const moon = useRef<THREE.Mesh>(null);
  const colors = useRef({ sky: new THREE.Color(), background: new THREE.Color() });

  useFrame(({ scene }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const { sky, background } = colors.current;
    const deg = ((((signals.phi * 180) / Math.PI) % 360) + 360) % 360;
    skyAt(deg, sky);
    const night = between(NIGHT, deg);
    const golden = between(GOLDEN, deg);
    signals.night = night;
    signals.festive = THREE.MathUtils.damp(signals.festive, festive ? 1 : 0, festive ? 1.6 : 4, dt);
    setLights(night, signals.festive);

    background.copy(sky);
    scene.background = background;
    fog.color.copy(sky);
    scene.fog = fog;
    fog.near = THREE.MathUtils.damp(fog.near, signals.map ? 380 : 24, 3, dt);
    fog.far = THREE.MathUtils.damp(fog.far, signals.map ? 900 : 92, 3, dt);

    if (hemi.current) {
      hemi.current.intensity = THREE.MathUtils.lerp(2.05, 1.5, night);
      hemi.current.color.copy(WHITE).lerp(HEMI_NIGHT, night);
      hemi.current.groundColor.copy(GROUND_DAY).lerp(GROUND_NIGHT, night);
    }
    if (sun.current && sunTarget.current) {
      const [x, , z] = polar(signals.camera, LINE + 2);
      sunTarget.current.position.set(x, 0, z);
      // Over the visitor's left shoulder, dropping towards evening.
      const [sx, , sz] = polar(signals.camera - 0.34, LINE + 13);
      sun.current.position.set(sx, 15 - golden * 6, sz);
      sun.current.intensity = THREE.MathUtils.lerp(1.55, 0.9, night);
      sun.current.color.copy(WHITE).lerp(SUN_GOLD, golden).lerp(MOON, night);
    }
    if (stars.current) stars.current.opacity = Math.max(0, night - 0.35) * 1.4;
    if (moon.current) {
      const [x, , z] = polar(signals.camera + Math.PI + 0.3, 150);
      moon.current.position.set(x, 34 + night * 16, z);
      moon.current.visible = night > 0.25 && !signals.map;
      (moon.current.material as THREE.MeshBasicMaterial).opacity = night;
    }
    sea.color.set('#9cc4e4').lerp(sky, 0.35 + night * 0.35);
  });

  return (
    <>
      <hemisphereLight ref={hemi} />
      <object3D ref={sunTarget} />
      <directionalLight
        ref={(light) => {
          sun.current = light;
          if (light && sunTarget.current) light.target = sunTarget.current;
        }}
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-radius={4}
        shadow-bias={-0.0006}
        shadow-normalBias={0.05}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={13}
        shadow-camera-bottom={-11}
        shadow-camera-far={46}
      />
      <points geometry={starGeometry}>
        <pointsMaterial ref={stars} color="#ffffff" size={1.7} sizeAttenuation={false} transparent opacity={0} fog={false} depthWrite={false} />
      </points>
      <mesh ref={moon}>
        <sphereGeometry args={[6, 32, 24]} />
        <meshBasicMaterial color="#fdf3d6" transparent fog={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.25, 0]} material={sea}>
        <circleGeometry args={[500, 64]} />
      </mesh>
    </>
  );
};

/* ── Ground ──────────────────────────────────────────────────────────────── */

const islandProfile = [
  [0, 0],
  [ISLAND - 0.6, 0],
  [ISLAND - 0.2, -0.06],
  [ISLAND, -0.25],
  [ISLAND + 0.1, -0.7],
  [ISLAND + 0.6, -1.3],
  [ISLAND + 1.2, -2.2],
].map(([x, y]) => new THREE.Vector2(x, y));

/** Flat band between two radii, over an arc of the ring road (degrees). */
const band = (inner: number, outer: number, from = 0, to = 360, segments = 48) =>
  new THREE.RingGeometry(inner, outer, segments, 1, rad(from - 90), rad(to - from)).rotateX(-Math.PI / 2);

const dashes = (() => {
  const count = 108;
  return mergeGeometries(
    Array.from({ length: count }, (_, i) =>
      new THREE.PlaneGeometry(0.9, 0.1)
        .rotateX(-Math.PI / 2)
        .translate(0, 0, ROAD)
        .rotateY((i / count) * Math.PI * 2)
    )
  );
})();

/** Lamps stand between the plots, never in front of a door. */
const LAMPS = [
  ...STOPS.filter((s) => s.id !== 'street').flatMap((s) => [s.at - 14.5, s.at + 14.5]),
  ...Array.from({ length: HOUSES.length + 1 }, (_, i) => HOUSES[0].at + (i - 0.5) * HOUSE_STEP),
]
  .map((d) => (d + 360) % 360)
  .sort((a, b) => a - b)
  .filter((d, i, all) => i === 0 || d - all[i - 1] > 4);
/** On App street they stand back between the shops, clear of the phones out front. */
const lampR = (deg: number) => (deg > HOUSES[0].at - 6 && deg < HOUSES[HOUSES.length - 1].at + 6 ? LINE + 0.5 : ROAD - 2.15);
const lampPools = mergeGeometries(
  LAMPS.map((deg) =>
    new THREE.PlaneGeometry(6.4, 6.4)
      .rotateX(-Math.PI / 2)
      .translate(...polar(rad(deg), lampR(deg) + 0.15, 0.05))
  )
);
const lampParts: Part[] = LAMPS.flatMap((deg) =>
  place(
    [
      cyl(0.045, 0.07, 2.5, '#5a6377', [0, 0, 0]),
      ball(0.19, '#ffffff', [0, 2.62, 0], { glow: true }),
      cyl(0.02, 0.2, 0.1, '#5a6377', [0, 2.76, 0]),
    ],
    polar(rad(deg), lampR(deg)),
    0,
    0.9
  )
);

/** Strings of bulbs over the pavement; dark until the lighthouse is lit. */
const bulbParts: Part[] = LAMPS.flatMap((deg, i) => {
  const next = LAMPS[(i + 1) % LAMPS.length];
  const gap = (next - deg + 360) % 360;
  const count = Math.round(gap * 0.7);
  return Array.from({ length: count }, (_, k) => {
    const t = (k + 1) / (count + 1);
    return ball(0.085, '#ffffff', polar(rad(deg + t * gap), THREE.MathUtils.lerp(lampR(deg), lampR(next), t), 2.4 - Math.sin(t * Math.PI) * 0.055 * gap * 0.6), {
      glow: true,
    });
  });
});

/** Only hung out once the lighthouse is on: by day they'd just be loose dots. */
const Bulbs: React.FC = () => {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    if (ref.current) ref.current.visible = signals.festive > 0.04;
  });
  return (
    <group ref={ref} visible={false}>
      <Baked parts={bulbParts} light={festiveLight} />
    </group>
  );
};

/* ── The old town in the middle: 90-odd windows, one for each repository ─── */

const WALLS = ['#f4efe8', '#e7dcef', '#dbe8f5', '#f6e2c6', '#f3d5d2', '#d8e8dc'];
const downtown: Part[] = (() => {
  const parts: Part[] = [];
  let windowsLeft = 92;
  for (let i = 0; i < 15; i++) {
    const a = i * 2.39996;
    const r = 2.2 + Math.sqrt(i) * 3.1;
    const h = 8.6 - r * 0.42 + ((i * 7) % 5) * 0.55;
    const w = 2 + ((i * 3) % 3) * 0.4;
    const [x, , z] = polar(a, r);
    parts.push(box(w, h, w, WALLS[i % WALLS.length], [x, 0, z], { rot: [0, a, 0], r: 0.12 }));
    parts.push(
      i % 3 === 0
        ? cyl(0.05, w * 0.62, 1.3, '#d98a87', [x, h, z])
        : box(w * 0.6, 0.3, w * 0.6, '#ffffff', [x, h, z], { rot: [0, a, 0] })
    );
    // Windows on all four faces, so the skyline reads from anywhere on the ring.
    for (let f = 0; f < 4 && windowsLeft > 0; f++) {
      for (let k = 0; k < 2 && windowsLeft > 0; k++) {
        const face = place(
          [box(0.52, 0.72, 0.08, '#ffffff', [k ? 0.42 : -0.42, h * (0.4 + k * 0.24), w / 2], { glow: true, r: 0 })],
          [x, 0, z],
          a + (f * Math.PI) / 2
        );
        parts.push(...face);
        windowsLeft--;
      }
    }
  }
  return parts;
})();

/* ── Small houses and trees filling the space behind the stops ───────────── */

const cottage = (wall: string, roof: string): Part[] => [
  box(2.2, 1.7, 1.9, wall, [0, 0, 0]),
  gable(2.6, 1.15, 2.2, roof, [0, 1.7, 0]),
  box(0.4, 0.5, 0.05, '#ffffff', [-0.5, 0.75, 0.96], { glow: true, r: 0 }),
  box(0.4, 0.5, 0.05, '#ffffff', [0.5, 0.75, 0.96], { glow: true, r: 0 }),
];
const ROOFS = ['#d98a87', '#7fa6db', '#e0a648', '#8db894', '#a08cc4'];
/** Cut into sectors so whatever is behind the camera isn't drawn. */
const SECTORS = 9;
const greenery: Part[][] = (() => {
  const parts: Part[] = [];
  for (let i = 0; i < 26; i++) {
    const deg = i * (360 / 26) + ((i * 5) % 7) - 3;
    const phi = rad(deg);
    parts.push(...place(cottage(WALLS[(i * 5) % WALLS.length], ROOFS[i % ROOFS.length]), polar(phi, 20.2 - ((i * 3) % 4) * 0.8), phi, 0.95));
  }
  for (let i = 0; i < 74; i++) {
    const phi = rad(i * (360 / 74) + ((i * 11) % 5));
    const r = 14.5 + ((i * 7) % 9) * 1.0;
    parts.push(...place(tree([0, 0, 0], ['#8dbf98', '#7bb28c', '#a5cda4'][i % 3], 0.8 + ((i * 3) % 5) * 0.14), polar(phi, r)));
  }
  // Low bushes on the shore, below the camera's line of sight.
  for (let i = 0; i < 60; i++) {
    parts.push(ball(0.4, ['#8dbf98', '#a5cda4'][i % 2], polar(rad(i * 6 + ((i * 7) % 4)), ROAD + 3.1 + ((i * 5) % 3) * 0.5, 0.12), { scale: [1.2, 0.75, 1] }));
  }
  const sectors: Part[][] = Array.from({ length: SECTORS }, () => []);
  parts.forEach((p) => {
    const [x, z] = [p.matrix.elements[12], p.matrix.elements[14]];
    sectors[Math.floor((Math.atan2(x, z) / (Math.PI * 2) + 0.5) * SECTORS) % SECTORS].push(p);
  });
  return sectors;
})();

export const Ground: React.FC = () => {
  const districts = useMemo(
    () => STOPS.map((s) => ({ id: s.id, color: s.ground, geometry: band(LINE - 9, ROAD - 1.55, s.span[0], s.span[1]) })),
    []
  );
  const [island, road, kerb, path] = useMemo(
    () => [
      new THREE.LatheGeometry(islandProfile, 120),
      band(ROAD - 1.4, ROAD + 1.4, 0, 360, 160),
      band(ROAD - 1.58, ROAD + 1.58, 0, 360, 160),
      band(ROAD - 3, ROAD - 1.55, 0, 360, 160),
    ],
    []
  );
  return (
    <>
      <mesh geometry={island} receiveShadow>
        <meshLambertMaterial color="#cfe0c4" side={THREE.DoubleSide} />
      </mesh>
      {districts.map((d) => (
        <mesh key={d.id} geometry={d.geometry} position={[0, 0.012, 0]} receiveShadow>
          <meshLambertMaterial color={d.color} />
        </mesh>
      ))}
      <mesh geometry={path} position={[0, 0.02, 0]} receiveShadow>
        <meshLambertMaterial color="#f6f1ea" />
      </mesh>
      <mesh geometry={kerb} position={[0, 0.024, 0]}>
        <meshLambertMaterial color="#ffffff" />
      </mesh>
      <mesh geometry={road} position={[0, 0.032, 0]} receiveShadow>
        <meshLambertMaterial color="#565e72" />
      </mesh>
      <mesh geometry={dashes} position={[0, 0.042, 0]}>
        <meshBasicMaterial color="#eef1f6" />
      </mesh>
      <mesh geometry={lampPools} material={lampPool} />
      <Baked parts={lampParts} shadow={false} />
      <Bulbs />
      <Baked parts={downtown} light={festiveLight} shadow={false} />
      {greenery.map((parts, i) => (
        <Baked key={i} parts={parts} />
      ))}
    </>
  );
};

/* ── Clouds and a few boats, so the background is never still ────────────── */

const CLOUD = [
  [0, 0, 1.5],
  [1.6, -0.25, 1.1],
  [-1.6, -0.3, 1],
  [0.6, 0.75, 1.05],
];
export const Clouds: React.FC = () => {
  const group = useRef<THREE.Group>(null);
  const material = useMemo(() => new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.94 }), []);
  const list = useMemo(
    () =>
      Array.from({ length: 13 }, (_, i) => ({
        a: i * 2.39996,
        r: 9 + ((i * 7) % 6) * 2.6,
        y: 11.5 + ((i * 5) % 4) * 1.7,
        s: 0.75 + ((i * 3) % 4) * 0.2,
      })),
    []
  );
  useFrame(({ clock }) => {
    group.current?.children.forEach((c, i) => {
      const [x, , z] = polar(list[i].a + clock.elapsedTime * 0.008, list[i].r);
      c.position.set(x, list[i].y + Math.sin(clock.elapsedTime * 0.2 + i * 1.7) * 0.18, z);
      // Clouds face the visitor so their puffs always spread sideways.
      c.rotation.y = signals.camera;
    });
    if (group.current) group.current.visible = !signals.map;
  });
  return (
    <group ref={group}>
      {list.map((c, i) => (
        <group key={i} scale={c.s}>
          {CLOUD.map(([x, y, r]) => (
            <mesh key={x} position={[x, y, 0]} scale={[1.2, 0.85, 0.85]} material={material}>
              <sphereGeometry args={[r, 18, 14]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

const boat: Part[] = [
  box(2.4, 0.5, 0.95, '#ffffff', [0, 0, 0], { r: 0.2 }),
  box(2.42, 0.14, 0.97, '#e2574c', [0, 0.28, 0], { r: 0.06 }),
  cyl(0.05, 0.05, 2.3, '#8a6a55', [0.1, 0.4, 0]),
  gable(1.7, 1.8, 0.05, '#fdf6e8', [0.55, 0.75, 0], { rot: [0, 0, 0.12] }),
];
export const Boats: React.FC = () => {
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    refs.current.forEach((g, i) => {
      if (!g) return;
      const a = i * 1.26 + t * 0.012;
      const [x, , z] = polar(a, 58 + (i % 2) * 9);
      // Two swells of different length, so no two rises are quite alike; the bow lifts first.
      const p = t * 0.9 + i * 2.1;
      const q = t * 1.43 + i;
      g.position.set(x, -1.25 + Math.sin(p) * 0.09 + Math.sin(q) * 0.04, z);
      g.rotation.set(Math.sin(p * 0.8 + 1) * 0.06 - 0.03, a, Math.cos(p) * 0.045 + Math.cos(q) * 0.02);
    });
  });
  return (
    <>
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} ref={(el) => { refs.current[i] = el; }}>
          <Baked parts={boat} shadow={false} />
        </group>
      ))}
    </>
  );
};

