import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Guide, type GuideDrive } from '../three/Guide';
import { BUS_LANE, STOPS, fromPlace, polar, rad, turn, type Caption, type V3 } from './layout';
import { Glide } from './motion';
import type { CityRoute } from './routes';
import { signals } from './signals';
import { GUIDE, shotFor } from './spots';

interface Spot {
  key: string;
  phi: number;
  at: V3;
  outfit: number;
  lift?: boolean;
}

const WALK = 2.3;
const DOOR_R = BUS_LANE - 1.15;

/** Ridho. Steps off the bus, walks over, turns round and waves; walks on when you move on. */
export const Walker: React.FC<{ route: CityRoute; caption: Caption | null }> = ({ route, caption }) => {
  const ref = useRef<THREE.Group>(null);
  const drive = useRef<GuideDrive>({ phase: 0, stride: 0, wave: 0, lookX: 0, lookY: 0, lean: 0 });
  const [outfit, setOutfit] = useState(2);

  const spot = useMemo<Spot | null>(() => {
    if (route.view === 'map') return null;
    if (route.view === 'focus') {
      const shot = shotFor(route.focus);
      return shot.guide ? { key: `${shot.phi.toFixed(3)}:${shot.guide.at}`, phi: shot.phi, ...shot.guide } : null;
    }
    if (caption?.kind !== 'stop') return null;
    const stop = STOPS[caption.index];
    return { key: stop.id, phi: rad(stop.at), ...GUIDE[stop.id] };
  }, [route, caption]);

  const body = useRef<{
    mode: 'away' | 'here' | 'leaving';
    /** Polar position: angle around the ring, and distance from its centre. */
    a: number;
    r: number;
    y: number;
    pace: Glide;
    heading: Glide;
    size: Glide;
    stride: Glide;
    wave: Glide;
    lean: Glide;
    waited: number;
    arrived: number;
    riding: boolean;
  } | null>(null);

  useFrame(({ clock, pointer }) => {
    const g = ref.current;
    if (!g) return;
    body.current ??= {
      mode: 'away', a: 0, r: 0, y: 0, waited: 0, arrived: -1, riding: false,
      pace: new Glide(), heading: new Glide(), size: new Glide(), stride: new Glide(), wave: new Glide(), lean: new Glide(),
    };
    const b = body.current;
    const dt = signals.dt;
    const t = clock.elapsedTime;
    const d = drive.current;

    let goalA = 0;
    let goalR = 0;
    let gapX = 0;
    let gapZ = 0;
    let far = Infinity;
    if (spot) {
      const [x, , z] = fromPlace(spot.phi, spot.at);
      goalA = Math.atan2(x, z);
      goalR = Math.hypot(x, z);
      gapX = turn(goalA - b.a) * goalR;
      gapZ = goalR - b.r;
      far = Math.hypot(gapX, gapZ);
    }
    const inView = spot !== null && Math.abs(turn(signals.camera - spot.phi)) < 0.42;

    if (b.mode === 'here' && (!spot || far > 9 || (spot.outfit !== outfit && far > 0.1))) b.mode = 'leaving';
    if (b.mode === 'leaving' && b.size.value < 0.04) {
      b.mode = 'away';
      b.waited = 0;
      b.riding = false;
    }
    if (b.mode === 'away' && spot && inView) {
      b.waited += dt;
      const door = signals.bus + 1.1 / BUS_LANE;
      const byBus = route.view === 'ride' && Math.abs(turn(spot.phi - door)) * BUS_LANE < 8;
      // Wait for the bus to all but stop; if it never does, just walk in.
      if (byBus ? signals.busSpeed < 2.4 || b.waited > 1.6 : b.waited > 0.25) {
        b.mode = 'here';
        b.a = byBus ? door : goalA - 2.6 / goalR;
        b.r = byBus ? DOOR_R : Math.max(goalR, goalR + (spot.lift ? 1.4 : 0.3));
        b.y = 0.02;
        b.arrived = -1;
        b.pace.set(0);
        b.size.set(0);
        b.heading.set(b.a);
        if (outfit !== spot.outfit) setOutfit(spot.outfit);
      }
    }

    // Walk: up to speed, then slowing so the last step lands on the mark.
    let vx = 0;
    let vz = 0;
    let wanted = 0;
    const held = b.riding && !spot?.lift && signals.lift > 0.25;
    if (b.mode === 'here' && spot && !held) {
      const boarding = spot.lift && signals.lift > 0.25 && !b.riding;
      if (far > 0.03 && !boarding) {
        wanted = Math.min(Math.max(WALK, far / 1.7), Math.sqrt(7 * far));
        vx = gapX / far;
        vz = gapZ / far;
      }
    } else if (b.mode === 'leaving') {
      wanted = 3;
      vx = Math.sign(turn(signals.bus - b.a)) * 0.8;
      vz = 0.6;
    }
    const speed = b.pace.to(wanted, wanted > b.pace.value ? 0.3 : 0.1, dt);
    const step = Math.min(speed * dt, far);
    if (wanted > 0) {
      b.a += (vx * step) / Math.max(b.r, 1);
      b.r += vz * step;
    }
    const walking = wanted > 0 && speed > 0.25;
    if (b.mode === 'here' && !walking && far < 0.06 && b.arrived < 0) {
      b.arrived = t;
      b.riding = Boolean(spot?.lift);
    }
    if (walking) b.arrived = -1;
    signals.boarding = Boolean(spot?.lift) && b.mode === 'here' && !b.riding;

    const floor = b.riding ? 0.14 + signals.lift : spot && far < 0.7 ? spot.at[1] : 0.02;
    b.y = b.riding ? floor : THREE.MathUtils.damp(b.y, floor, 12, dt);

    // Faces where he walks; turns back to the visitor when he stops.
    b.heading.toAngle(walking ? b.a + Math.atan2(vx, vz) : signals.camera, walking ? 0.22 : 0.4, dt);
    const size = b.size.to(b.mode === 'here' ? 1 : 0, b.mode === 'here' ? 0.28 : 0.4, dt);
    g.visible = b.mode !== 'away' && size > 0.02;
    g.scale.setScalar(Math.max(0.001, size * 1.02));
    g.position.set(...polar(b.a, b.r, b.y));
    g.rotation.y = b.heading.value;

    d.phase += step * 5.4;
    d.stride = b.stride.to(walking ? Math.min(1.15, 0.45 + speed * 0.28) : 0, 0.2, dt);
    d.lean = b.lean.to(THREE.MathUtils.clamp(b.pace.velocity * 0.035, -0.16, 0.16), 0.18, dt);
    const age = b.arrived < 0 ? -1 : t - b.arrived;
    // Greets you on arrival, and again every so often if you linger.
    d.wave = b.wave.to(age > 0.35 && (age < 2.6 || age % 13 > 11) ? 1 : 0, 0.32, dt);
    d.lookX = walking ? 0 : pointer.x;
    d.lookY = walking ? 0 : -pointer.y;
  });

  return (
    <group ref={ref} visible={false}>
      <Guide drive={drive} outfit={outfit} />
    </group>
  );
};
