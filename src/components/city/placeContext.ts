import { createContext, useContext, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { turn } from './layout';
import { signals } from './signals';

/** Angle of the plot something stands on. */
export const PlaceContext = createContext(0);

/** Turns true once the camera has come close, and stays true. */
export function useApproached(range = 0.5) {
  const at = useContext(PlaceContext);
  const [near, setNear] = useState(false);
  useFrame(() => {
    if (!near && Math.abs(turn(signals.camera - at)) < range) setNear(true);
  });
  return near;
}
