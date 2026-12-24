import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { smooth } from '../three/kit';
import { Bus } from './Bus';
import { LINE, STOPS, fromPlace, phiAt, polar, rad, stopById, turn, type Caption } from './layout';
import type { CityRoute } from './routes';
import { Life } from './Life';
import { clock } from './materials';
import { Glide } from './motion';
import { signals } from './signals';
import { shotFor } from './spots';
import { Boats, Clouds, Ground, Sky } from './Town';
import { Walker } from './Walker';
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

const { clamp } = THREE.MathUtils;

/* ── Camera ──────────────────────────────────────────────────────────────── */

const Rig: React.FC<Pick<CitySceneProps, 'progress' | 'route' | 'labels' | 'onReady'>> = ({ progress, route, labels, onReady }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const getState = useThree((s) => s.get);
  const orbit = useRef({ target: 0, dragging: false, lastX: 0 });
  const cam = useRef<Record<'az' | 'r' | 'y' | 'x' | 'h' | 'lookA' | 'lookR' | 'lookY' | 'phi' | 'yaw' | 'rush', Glide> | null>(null);
  const v = useRef({ want: new THREE.Vector3(), eye: new THREE.Vector3(), label: new THREE.Vector3() });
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
    const { width: w, height: h } = size;
    const { want, eye, label } = v.current;

    // Behind the loading screen, look at the whole town once: everything is compiled and
    // uploaded up front instead of stuttering into view along the way.
    if (frames.current < 2) {
      frames.current++;
      camera.clearViewOffset();
      camera.position.set(0, 190 * Math.max(1, 1.2 / (w / h)), 0.1);
      camera.lookAt(0, 0, 0);
      return;
    }

    signals.dt = rawDt > 0.12 ? 0.05 : THREE.MathUtils.lerp(signals.dt, rawDt, 0.3);
    const dt = signals.dt;
    clock.value += dt;
    const o = orbit.current;
    const aspect = w / h;
    const wide = w >= 768;
    signals.map = view === 'map';
    const phiWant = phiAt(progress.current);
    const started = cam.current !== null;
    const glide = () => new Glide();
    cam.current ??= {
      az: glide(), r: glide(), y: glide(), x: glide(), h: glide(), lookA: glide(), lookR: glide(), lookY: glide(),
      phi: new Glide(phiWant), yaw: glide(), rush: glide(),
    };
    const c = cam.current;

    // Scrolling sets the destination; the ride itself has inertia.
    signals.phi = c.phi.toAngle(phiWant, 0.42, dt, 1.5);

    if (!o.dragging && view !== 'map') o.target = THREE.MathUtils.damp(o.target, 0, 1.4, dt);
    const yaw = c.yaw.to(o.target + (o.dragging || !wide ? 0 : state.pointer.x * 0.045), o.dragging ? 0.12 : 0.5, dt);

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
      const heading = shot.phi + shot.yaw + yaw;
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
      az = signals.phi + 0.35 + yaw;
      r = 92 * reach;
      y = 92 * reach;
      want.set(0, 0, 0);
      offsetX = wide ? panel / 2 : 0;
      offsetY = wide ? 0 : h * 0.265;
    } else {
      const reach = wide ? Math.max(1, 1.5 / aspect) : Math.max(1.25, 0.8 / aspect);
      want.set(...polar(signals.phi, LINE + 1, 3.1));
      az = signals.phi + yaw;
      r = LINE + 1 + 20.5 * reach;
      y = 3.4 + 3.2 * reach;
      offsetX = wide ? -Math.min(w * 0.14, 200) : 0;
      // The first stop leaves open sky for the headline; later ones make room for the card.
      const start = smooth(1 - Math.abs(turn(signals.phi)) / 0.35);
      offsetX -= wide ? w * 0.03 * start : 0;
      offsetY = wide ? h * 0.03 : h * (0.1 - 0.16 * start);
    }

    // Long trips lift off and fly over the roofs instead of cutting through them.
    const far = started ? turn(az - c.az.value) : 0;
    const flight = view === 'map' ? 0 : smooth((Math.abs(far) - 0.18) / 0.9);
    y += flight * 15;
    r += flight * 10;

    const lookA = Math.hypot(want.x, want.z) > 0.01 ? Math.atan2(want.x, want.z) : c.lookA.value;
    const lookR = Math.hypot(want.x, want.z);
    if (!started) {
      // Opening move: come down out of the sky.
      c.az.set(az - 0.12);
      c.r.set(r + 15);
      c.y.set(y + 9);
      c.x.set(offsetX);
      c.h.set(offsetY);
      c.lookA.set(lookA);
      c.lookR.set(lookR);
      c.lookY.set(want.y + 2);
    }
    const riding = view === 'ride' && Math.abs(far) < 0.6;
    const settle = riding ? 0.24 : 0.62;
    const slow = started && frames.current < 160 ? 1.1 : 0.7;
    c.az.toAngle(az, settle, dt, 1.75);
    c.lookA.toAngle(lookA, settle, dt, 1.75);
    c.r.to(r, slow, dt);
    c.y.to(y, slow, dt);
    c.lookR.to(lookR, 0.62, dt);
    c.lookY.to(want.y, 0.62, dt);
    c.x.to(offsetX, 0.6, dt);
    c.h.to(offsetY, 0.6, dt);
    // Leans back a little at speed, and breathes when still.
    const rush = c.rush.to(view === 'map' ? 0 : Math.min(1, Math.abs(c.phi.velocity) / 0.7), 0.7, dt);
    const t = state.clock.elapsedTime;
    const breath = view === 'map' ? 0 : 1 - rush;
    signals.camera = c.az.value;

    camera.position.set(
      ...polar(c.az.value + Math.sin(t * 0.31) * 0.0016 * breath, c.r.value + rush * 1.6, c.y.value + rush * 0.35 + Math.sin(t * 0.47) * 0.035 * breath)
    );
    camera.setViewOffset(w, h, c.x.value, c.h.value, w, h);
    camera.lookAt(...polar(c.lookA.value, c.lookR.value, c.lookY.value));

    if (view === 'map') {
      camera.updateMatrixWorld();
      labels.current.forEach((el, i) => {
        if (!el) return;
        label.set(...polar(rad(STOPS[i].id === 'street' ? 231 : STOPS[i].at), LINE + 1, 7)).project(camera);
        el.style.transform = `translate(-50%, -100%) translate(${((label.x + 1) / 2) * w}px, ${((1 - label.y) / 2) * h}px)`;
      });
    }
    if (++frames.current === 5) onReady();
  });

  return null;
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
      <Life />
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
