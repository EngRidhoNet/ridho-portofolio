/** Per-frame values shared by the scene. Written by the rig, read by everything else. */
export const signals = {
  /** Frame time, evened out so one late frame doesn't show as a twitch. */
  dt: 0.016,
  /** Where the scroll has taken us, as an angle around the ring. */
  phi: 0,
  /** Where the bus itself is, and how fast it is going (units per second). */
  bus: 0,
  busSpeed: 0,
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
  /** The lift waits on the ground while someone is walking up to it. */
  boarding: false,
};
