import React, { Suspense, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { PhoneModel } from './PhoneModel';
import { damp, smooth } from './kit';

interface PhoneCanvasProps {
  shot: string;
  /** All screens of the current app, preloaded so swaps never flash. */
  preload: string[];
  color: string;
  active: boolean;
  onTap: () => void;
}

const Phone: React.FC<Pick<PhoneCanvasProps, 'shot' | 'color' | 'onTap'>> = ({
  shot,
  color,
  onTap,
}) => {
  const group = useRef<THREE.Group>(null);
  const [shown, setShown] = useState({ shot, color });
  const flip = useRef(Infinity);
  const spin = useRef({ yaw: -0.5, pitch: 0, vel: 0, dragging: false, x: 0, y: 0 });
  const canvas = useThree((s) => s.gl.domElement);

  useEffect(() => {
    const s = spin.current;
    const down = (e: PointerEvent) => {
      s.dragging = true;
      s.x = e.clientX;
      s.y = e.clientY;
      s.vel = 0;
    };
    const move = (e: PointerEvent) => {
      if (!s.dragging) return;
      const dx = (e.clientX - s.x) * 0.012;
      s.yaw += dx;
      s.vel = dx * 60;
      s.pitch = THREE.MathUtils.clamp(s.pitch + (e.clientY - s.y) * 0.006, -0.6, 0.6);
      s.x = e.clientX;
      s.y = e.clientY;
    };
    const up = () => {
      s.dragging = false;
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

  useEffect(() => {
    flip.current = 0;
  }, [shot, color]);

  useFrame((state, rawDt) => {
    if (!group.current) return;
    const dt = Math.min(rawDt, 0.05);
    const s = spin.current;
    const t = state.clock.elapsedTime;

    if (!s.dragging) {
      // Coast after a flick, then settle on the nearest front-facing turn.
      s.vel = damp(s.vel, 0, 2.6, dt);
      s.yaw += s.vel * dt;
      if (Math.abs(s.vel) < 1.6) {
        const front = Math.round(s.yaw / (Math.PI * 2)) * Math.PI * 2;
        s.yaw = damp(s.yaw, front - 0.32 + state.pointer.x * 0.3, 2.6, dt);
      }
      s.pitch = damp(s.pitch, 0.04 - state.pointer.y * 0.12, 3, dt);
    }

    flip.current += dt / 0.75;
    const f = flip.current;
    if (f > 0.5 && (shown.shot !== shot || shown.color !== color)) setShown({ shot, color });
    const turn = f < 1 ? smooth(f) * Math.PI * 2 : 0;

    group.current.rotation.set(s.pitch, s.yaw + turn, 0.035);
    group.current.position.y = Math.sin(t * 1.2) * 0.035;
  });

  return (
    <group
      ref={group}
      onClick={(e) => {
        if (e.delta < 6) onTap();
      }}
    >
      <PhoneModel shot={shown.shot} color={shown.color} />
    </group>
  );
};

const PhoneCanvas: React.FC<PhoneCanvasProps> = ({ preload, active, ...phone }) => {
  useEffect(() => {
    preload.forEach((url) => useLoader.preload(THREE.TextureLoader, url));
  }, [preload]);

  return (
    <Canvas
      flat
      dpr={[1, 2]}
      frameloop={active ? 'always' : 'never'}
      camera={{ position: [0, 0, 7], fov: 21 }}
      style={{ touchAction: 'pan-y', cursor: 'grab' }}
      aria-hidden="true"
    >
      <hemisphereLight args={['#ffffff', '#cfc6bd', 2.2]} />
      <directionalLight position={[3, 4, 5]} intensity={2} />
      <directionalLight position={[-4, 1, -4]} intensity={1.4} />
      <Suspense fallback={null}>
        <Phone {...phone} />
      </Suspense>
    </Canvas>
  );
};

export default PhoneCanvas;
