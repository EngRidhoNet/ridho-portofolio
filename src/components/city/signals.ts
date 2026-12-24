/** Per-frame values shared by the scene. Written by the rig, read by everything else. */
export const signals = {
  /** Bus angle around the ring. */
  phi: 0,
  /** Camera angle around the ring. */
  camera: 0,
  /** 0 day … 1 night. */
  night: 0,
  /** 0 … 1 once the lighthouse has been lit. */
  festive: 0,
  /** Seen from above: everything counts as nearby. */
  map: false,
  /** True while someone is drawing on the blackboard. */
  drawing: false,
  /** Height of the office lift. */
  lift: 0,
};
