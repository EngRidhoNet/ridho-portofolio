import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Guide, type GuideDrive } from './Guide';
import { damp } from './kit';

interface GuideCanvasProps {
  active: boolean;
  waving: boolean;
}

const Scene: React.FC<{ waving: boolean }> = ({ waving }) => {
  const drive = useRef<GuideDrive>({ phase: 0, stride: 0, wave: 1, lookX: 0, lookY: 0 });
  const pointer = useRef({ x: 0, y: 0 });

  React.useEffect(() => {
    // Follows the cursor across the whole page, not just this small canvas.
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  useFrame(({ clock }, dt) => {
    const d = drive.current;
    const greet = clock.elapsedTime < 2.6 || waving;
    d.wave = damp(d.wave, greet ? 1 : 0, 7, dt);
    d.lookX = pointer.current.x;
    d.lookY = pointer.current.y;
  });

  return <Guide drive={drive} outfit={2} />;
};

const GuideCanvas: React.FC<GuideCanvasProps> = ({ active, waving }) => (
  <Canvas
    flat
    dpr={[1, 2]}
    frameloop={active ? 'always' : 'never'}
    camera={{ position: [0, 1.15, 6], fov: 19 }}
    onCreated={({ camera }) => camera.lookAt(0, 0.86, 0)}
    style={{ pointerEvents: 'none' }}
  >
    <hemisphereLight args={['#ffffff', '#c9b8a8', 2.1]} />
    <directionalLight position={[2.5, 4, 4]} intensity={2.1} />
    <Scene waving={waving} />
  </Canvas>
);

export default GuideCanvas;
