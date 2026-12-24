import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Guide, type GuideDrive } from '../three/Guide';
import { smooth } from '../three/kit';
import { Bus } from './Bus';
import { LINE, STOPS, fromPlace, phiAt, polar, rad, stopById, turn, type Caption } from './layout';
import type { CityRoute } from './routes';
import { signals } from './signals';
import { GUIDE, shotFor } from './spots';
import { Boats, Clouds, Ground, Sky } from './Town';
import { Arena } from './places/Arena';
import { Campus } from './places/Campus';
import { Classroom } from './places/Classroom';
import { Harbour } from './places/Harbour';
import { Home } from './places/Home';
import { Office } from './places/Office';
import { Street } from './places/Street';

export interface CitySceneProps {
  /** 0 … 1 along the ride; written on scroll. */
  progress: React.RefObject<number>;
  route: CityRoute;
  caption: Caption | null;
  labels: React.RefObject<(HTMLElement | null)[]>;
  wiped: number;
  go: (hash: string) => void;
  onHonk: () => void;
  onTerminal: () => void;
  onReady: () => void;
}

const { damp, clamp } = THREE.MathUtils;

/* ── Camera ──────────────────────────────────────────────────────────────── */

const Rig: React.FC<Pick<CitySceneProps, 'progress' | 'route' | 'labels' | 'onReady'>> = ({ progress, route, labels, onReady }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const getState = useThree((s) => s.get);
  const orbit = useRef({ target: 0, yaw: 0, dragging: false, lastX: 0 });
  const cam = useRef({ az: 0, r: 60, y: 12, x: 0, h: 0, started: false });
  const v = useRef({ look: new THREE.Vector3(), want: new THREE.Vector3(), eye: new THREE.Vector3(), label: new THREE.Vector3() });
  const frames = useRef(0);
  const view = route.view;

  // Horizontal drag looks around. On the ride, vertical gestures stay with the page.
  useEffect(() => {
    const canvas = getState().gl.domElement;
    const o = orbit.current;
    const limit = view === 'map' ? Infinity : 0.6;
    canvas.style.touchAction = view === 'ride' ? 'pan-y' : 'none';
    const down = (e: PointerEvent) => {
      o.dragging = true;
      o.lastX = e.clientX;
    };
    const move = (e: PointerEvent) => {
      if (!o.dragging || signals.drawing) return;
      o.target = clamp(o.target - (e.clientX - o.lastX) * 0.005, -limit, limit);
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
      o.target = 0;
      canvas.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [getState, view]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const c = cam.current;
    const o = orbit.current;
    const { look, want, eye, label } = v.current;
    const { width: w, height: h } = size;
    const aspect = w / h;
    const wide = w >= 768;
    signals.map = view === 'map';

    // The bus follows the scroll, at a speed a bus could just about manage.
    const phiWant = phiAt(progress.current);
    if (!c.started) signals.phi = phiWant;
    const gap = turn(phiWant - signals.phi);
    signals.phi += clamp(gap * (1 - Math.exp(-4.5 * dt)), -1.5 * dt, 1.5 * dt);

    if (!o.dragging && view !== 'map') o.target = damp(o.target, 0, 1.4, dt);
    o.yaw = damp(o.yaw, o.target + (o.dragging || !wide ? 0 : state.pointer.x * 0.04), 7, dt);

    let az: number;
    let r: number;
    let y: number;
    let offsetX = 0;
    let offsetY = 0;
    const panel = Math.min(560, w * 0.46);
    if (route.view === 'focus') {
      const shot = shotFor(route.focus);
      const dist = shot.dist * (wide ? Math.max(1, 1.5 / aspect) : Math.max(1.45, 0.72 / aspect));
      want.set(...fromPlace(shot.phi, shot.look));
      const heading = shot.phi + shot.yaw + o.yaw;
      eye.set(
        want.x + Math.sin(heading) * Math.cos(shot.pitch) * dist,
        want.y + Math.sin(shot.pitch) * dist,
        want.z + Math.cos(heading) * Math.cos(shot.pitch) * dist
      );
      az = Math.atan2(eye.x, eye.z);
      r = Math.hypot(eye.x, eye.z);
      y = Math.max(eye.y, 1.2);
      offsetX = wide ? panel / 2 : 0;
      offsetY = wide ? -h * 0.035 : h * 0.26;
    } else if (view === 'map') {
      // The whole island has to fit in whatever the panel leaves free.
      const reach = Math.max(1, 1.24 / (wide ? (w - panel) / h : aspect));
      az = signals.phi + 0.35 + o.yaw;
      r = 92 * reach;
      y = 92 * reach;
      want.set(0, 0, 0);
      offsetX = wide ? panel / 2 : 0;
      offsetY = wide ? 0 : h * 0.265;
    } else {
      const reach = wide ? Math.max(1, 1.5 / aspect) : Math.max(1.25, 0.8 / aspect);
      want.set(...polar(signals.phi, LINE + 1, 3.1));
      az = signals.phi + o.yaw;
      r = LINE + 1 + 20.5 * reach;
      y = 3.4 + 3.2 * reach;
      offsetX = wide ? -Math.min(w * 0.14, 200) : 0;
      // The first stop leaves open sky for the headline; later ones make room for the card.
      const start = smooth(1 - Math.abs(turn(signals.phi)) / 0.35);
      offsetX -= wide ? w * 0.03 * start : 0;
      offsetY = wide ? h * 0.03 : h * (0.1 - 0.16 * start);
    }

    // Long trips lift off and fly over the roofs instead of cutting through them.
    const far = c.started ? turn(az - c.az) : 0;
    const flight = view === 'map' ? 0 : smooth((Math.abs(far) - 0.18) / 0.9);
    y += flight * 15;
    r += flight * 10;

    if (!c.started) {
      c.started = true;
      c.az = az;
      c.r = r + 14;
      c.y = y + 7;
      c.x = offsetX;
      c.h = offsetY;
      look.copy(want);
    }
    c.az += clamp(far * (1 - Math.exp(-4 * dt)), -1.7 * dt, 1.7 * dt);
    c.r = damp(c.r, r, 3.4, dt);
    c.y = damp(c.y, y, 3.4, dt);
    look.x = damp(look.x, want.x, 4.4, dt);
    look.y = damp(look.y, want.y, 4.4, dt);
    look.z = damp(look.z, want.z, 4.4, dt);
    c.x = damp(c.x, offsetX, 4, dt);
    c.h = damp(c.h, offsetY, 4, dt);
    signals.camera = c.az;

    camera.position.set(...polar(c.az, c.r, c.y));
    camera.setViewOffset(w, h, c.x, c.h, w, h);
    camera.lookAt(look);

    if (view === 'map') {
      camera.updateMatrixWorld();
      labels.current.forEach((el, i) => {
        if (!el) return;
        label.set(...polar(rad(STOPS[i].id === 'street' ? 234 : STOPS[i].at), LINE + 1, 7)).project(camera);
        el.style.transform = `translate(-50%, -100%) translate(${((label.x + 1) / 2) * w}px, ${((1 - label.y) / 2) * h}px)`;
      });
    }
    if (++frames.current === 3) onReady();
  });

  return null;
};

/* ── Ridho, who gets off at every stop ───────────────────────────────────── */

const Walker: React.FC<Pick<CitySceneProps, 'route' | 'caption'>> = ({ route, caption }) => {
  const ref = useRef<THREE.Group>(null);
  const drive = useRef<GuideDrive>({ phase: 0, stride: 0, wave: 0, lookX: 0, lookY: 0 });
  const shown = useRef({ key: '', scale: 0, since: 0 });
  const [outfit, setOutfit] = useState(2);

  const spot = useMemo(() => {
    if (route.view === 'map') return null;
    if (route.view === 'focus') {
      const shot = shotFor(route.focus);
      if (!shot.guide) return null;
      // Same spot while browsing within one place, so he only moves when you do.
      return { key: `${shot.phi.toFixed(3)}${shot.guide.lift ? 'lift' : shot.guide.at}`, phi: shot.phi, ...shot.guide };
    }
    if (caption?.kind !== 'stop') return null;
    const stop = STOPS[caption.index];
    return { key: stop.id, phi: rad(stop.at), ...GUIDE[stop.id], lift: false };
  }, [route, caption]);

  useFrame(({ clock, pointer }, rawDt) => {
    const g = ref.current;
    if (!g) return;
    const dt = Math.min(rawDt, 0.05);
    const s = shown.current;
    const near = spot && Math.abs(turn(signals.camera - spot.phi)) < 0.5;
    if (spot && near && s.key !== spot.key && s.scale < 0.03) {
      s.key = spot.key;
      s.since = clock.elapsedTime;
      if (outfit !== spot.outfit) setOutfit(spot.outfit);
      g.position.set(...fromPlace(spot.phi, spot.at));
      g.rotation.y = spot.phi;
    }
    const here = near && s.key === spot.key;
    s.scale = damp(s.scale, here ? 1 : 0, here ? 7 : 12, dt);
    const age = clock.elapsedTime - s.since;
    g.visible = s.scale > 0.02;
    g.scale.setScalar(Math.max(0.001, s.scale * 1.02));
    g.position.y = (here ? spot.at[1] + (spot.lift ? signals.lift : 0) : g.position.y) + (age < 0.5 && !spot?.lift ? Math.sin((age / 0.5) * Math.PI) * 0.5 : 0);
    const d = drive.current;
    d.wave = damp(d.wave, here && age > 0.4 && age < 2.8 ? 1 : 0, 7, dt);
    d.lookX = pointer.x;
    d.lookY = -pointer.y;
  });

  return (
    <group ref={ref} visible={false}>
      <Guide drive={drive} outfit={outfit} />
    </group>
  );
};

/* ── Fireworks over the old town once the light is on ────────────────────── */

const SPARKS = 46;
const SHELLS = 5;
const SPARK_COLORS = ['#ffd45e', '#f4a9a6', '#9fd4bf', '#8fb8ea', '#ffffff'];

const Fireworks: React.FC<{ on: boolean }> = ({ on }) => {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const start = useRef(-1);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    const color = new THREE.Color();
    for (let i = 0; i < SPARKS * SHELLS; i++) mesh.current?.setColorAt(i, color.set(SPARK_COLORS[Math.floor(i / SPARKS) % SPARK_COLORS.length]));
    if (mesh.current?.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, []);
  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m) return;
    if (!on) {
      start.current = -1;
      m.visible = false;
      return;
    }
    if (start.current < 0) {
      // Not before the visitor has arrived to see them.
      if (Math.abs(turn(signals.camera - rad(stopById('harbour').at))) > 0.45) return;
      start.current = clock.elapsedTime + 0.8;
    }
    const t = clock.elapsedTime - start.current;
    m.visible = t > 0 && t < 14;
    if (!m.visible) return;
    const phi = rad(stopById('harbour').at);
    for (let s = 0; s < SHELLS; s++) {
      const local = (t - s * 0.55) % 3.2;
      const round = Math.floor((t - s * 0.55) / 3.2);
      const [cx, , cz] = polar(phi + (((s * 37 + round * 23) % 60) - 30) / 60, 8 - ((s * 5) % 9));
      const cy = 14 + ((s * 7 + round * 3) % 6);
      for (let k = 0; k < SPARKS; k++) {
        const a = k * 2.39996;
        const u = 1 - (2 * (k + 0.5)) / SPARKS;
        const q = Math.sqrt(1 - u * u);
        const p = Math.max(0, local);
        const reach = 4.4 * (1 - Math.exp(-2.4 * p));
        dummy.position.set(cx + Math.cos(a) * q * reach, cy + u * reach - p * p * 0.5, cz + Math.sin(a) * q * reach);
        dummy.scale.setScalar(local < 0 ? 0 : Math.max(0, 1 - p / 1.9));
        dummy.updateMatrix();
        m.setMatrixAt(s * SPARKS + k, dummy.matrix);
      }
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, SPARKS * SHELLS]} frustumCulled={false} visible={false}>
      <sphereGeometry args={[0.16, 8, 6]} />
      <meshBasicMaterial fog={false} />
    </instancedMesh>
  );
};

/** Steps quality down once if the device can't keep up. */
const Quality: React.FC<{ onSlow: () => void }> = ({ onSlow }) => {
  const seen = useRef({ frames: 0, slow: 0, done: false });
  useFrame((_, dt) => {
    const s = seen.current;
    // Ignore the first moments (compiling) and gaps from a hidden tab.
    if (s.done || dt > 0.5 || ++s.frames < 90) return;
    s.slow = Math.max(0, s.slow + (dt > 0.042 ? 1 : -0.5));
    if (s.slow > 60) {
      s.done = true;
      onSlow();
    }
  });
  return null;
};

const CityScene: React.FC<CitySceneProps> = (props) => {
  const { route, caption, go, onHonk, onTerminal, wiped } = props;
  const [slow, setSlow] = useState(false);
  const focus = route.view === 'focus' ? route.focus : null;
  const at = (kind: string) => focus?.kind === kind;
  return (
    <Canvas
      flat
      shadows={!slow}
      dpr={slow ? 1 : [1, 1.6]}
      camera={{ fov: 32, near: 0.8, far: 900 }}
      aria-hidden="true"
    >
      <Rig progress={props.progress} route={route} labels={props.labels} onReady={props.onReady} />
      <Quality onSlow={() => setSlow(true)} />
      <Sky festive={at('contact')} shadows={!slow} />
      <Ground />
      <Clouds />
      <Boats />
      <Bus parked={route.view === 'focus'} onHonk={onHonk} />
      <Walker route={route} caption={caption} />
      <Fireworks on={at('contact')} />
      <Home onTerminal={onTerminal} />
      <Campus book={at('writing') ? focus?.id : undefined} go={go} />
      <Office floor={at('experience') ? focus?.id : undefined} open={at('experience')} go={go} />
      <Arena award={at('awards') ? focus?.id : undefined} open={at('awards')} go={go} />
      <Classroom open={at('teaching')} wiped={wiped} go={go} />
      <Street open={at('project') ? focus?.id : undefined} go={go} />
      <Harbour go={go} />
    </Canvas>
  );
};

export default CityScene;
