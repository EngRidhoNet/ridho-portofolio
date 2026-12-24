import { storyChapters } from '../../data/portfolioData';

/** The town is a ring road on an island. Angles run clockwise from the first stop. */
export const ROAD = 34;
/** Traffic keeps left: the bus runs on the town side, everyone else comes the other way. */
export const BUS_LANE = ROAD - 0.62;
export const CAR_LANE = ROAD + 0.74;
/** Radius of the building line, just inside the road. */
export const LINE = 28;
export const ISLAND = 39.5;

export type V3 = [number, number, number];
export type StopId = 'home' | 'campus' | 'office' | 'arena' | 'class' | 'street' | 'harbour';

export const rad = (deg: number) => (deg * Math.PI) / 180;

/** Signed shortest turn, so the bus never goes the long way round. */
export const turn = (delta: number) => Math.atan2(Math.sin(delta), Math.cos(delta));

export const polar = (phi: number, r: number, y = 0): V3 => [
  Math.sin(phi) * r,
  y,
  Math.cos(phi) * r,
];

/** A point given in a place's own frame (x along the road, z towards the sea). */
export const fromPlace = (phi: number, [x, y, z]: V3): V3 => {
  const s = Math.sin(phi);
  const c = Math.cos(phi);
  const zz = z + LINE;
  return [c * x + s * zz, y, -s * x + c * zz];
};

export interface Stop {
  id: StopId;
  name: string;
  /** Degrees around the ring. */
  at: number;
  year: string;
  title: string;
  body: string;
  ground: string;
  span: [number, number];
  actions: { label: string; hash: string }[];
}

const [curious, industry, compete, teach, ship] = storyChapters;

export const STOPS: Stop[] = [
  {
    id: 'home',
    name: 'Home stop',
    at: 0,
    year: 'Morning',
    title: 'I’m Ridho.',
    body: 'Full Stack AI Engineer and product builder from Malang, Indonesia. I build AI agents, RAG pipelines and the products around them, and take them all the way to release. This is my town: one bus line, seven stops.',
    ground: '#d7e6f4',
    span: [-16, 17],
    actions: [],
  },
  {
    id: 'campus',
    name: 'Campus',
    at: 35,
    year: curious.year,
    title: curious.title,
    body: curious.body,
    ground: '#cfe0f2',
    span: [17, 53],
    actions: [
      { label: 'Take a book', hash: '#writing' },
      { label: 'Go inside', hash: '#about' },
      { label: 'Visit the mosque', hash: '#project/marbot-app' },
    ],
  },
  {
    id: 'office',
    name: 'Offices',
    at: 71,
    year: industry.year,
    title: industry.title,
    body: industry.body,
    ground: '#cfe2d0',
    span: [53, 88],
    actions: [{ label: 'Take the lift', hash: '#experience' }],
  },
  {
    id: 'arena',
    name: 'Arena',
    at: 105.5,
    year: compete.year,
    title: compete.title,
    body: compete.body,
    ground: '#fbd592',
    span: [88, 123],
    actions: [{ label: 'Lift a trophy', hash: '#awards' }],
  },
  {
    id: 'class',
    name: 'Classroom',
    at: 141,
    year: teach.year,
    title: teach.title,
    body: teach.body,
    ground: '#f4cbca',
    span: [123, 156],
    actions: [{ label: 'Join the class', hash: '#teaching' }],
  },
  {
    id: 'street',
    name: 'App street',
    at: 163,
    year: ship.year,
    title: ship.title,
    body: ship.body,
    ground: '#c6e4da',
    span: [156, 298],
    actions: [{ label: 'Start with Flooty', hash: '#project/flooty' }],
  },
  {
    id: 'harbour',
    name: 'Lighthouse',
    at: 318,
    year: 'Tonight',
    title: 'Last stop. The light is yours to switch on.',
    body: 'If you have an interesting problem and good people around it, I’d like to hear about it.',
    ground: '#d9d0ea',
    span: [298, 338],
    actions: [
      { label: 'Light the lighthouse', hash: '#contact' },
      { label: 'Look through the containers', hash: '#repos' },
    ],
  },
];

export const stopById = (id: StopId) => STOPS.find((s) => s.id === id)!;

const FIRST_HOUSE = 171;
export const HOUSE_STEP = 8.6;

/** One building per case study. The odd one out, Marbot, is the campus mosque. */
export const HOUSES = [
  'flooty',
  'clova',
  'macbridge',
  'myhalaqoh',
  'everus',
  'bookmind',
  'doclocum',
  'winsta',
  'noxio-commerce',
  'angkutkita',
  'guardbench',
  'cosmos-motion',
  'f1-race-intelligence',
  'aura-plus',
  'hybrid-densenet-pneumonia',
].map((slug, i) => ({ slug, at: FIRST_HOUSE + i * HOUSE_STEP }));

/* ── The ride: how scrolling (in viewport heights × 100) moves the bus ───── */

export type Caption = { kind: 'stop'; index: number } | { kind: 'house'; index: number };

interface Leg {
  from: number;
  to: number;
  phiFrom: number;
  phiTo: number;
  /** `drive` joins its neighbours without a jump in speed; `houses` slows down at every door. */
  kind: 'steady' | 'drive' | 'houses';
  caption?: (u: number) => Caption | null;
}

const legs: Leg[] = [];
const stopScroll: number[] = [];
let cursor = 0;
let here = 0;
let houseScroll = 0;

const leg = (length: number, phiTo: number, kind: Leg['kind'], caption?: Leg['caption']) => {
  legs.push({ from: cursor, to: cursor + length, phiFrom: here, phiTo, kind, caption });
  cursor += length;
  here = phiTo;
};

STOPS.forEach((stop, index) => {
  const wait = index === 0 ? 40 : 60;
  if (index > 0) leg(95, stop.at - 1.4, 'drive');
  stopScroll.push(index === 0 ? 0 : cursor + wait / 2);
  leg(wait, stop.at + (index === 0 ? 0.6 : 1.4), 'steady', () => ({ kind: 'stop', index }));
  if (stop.id === 'street') {
    leg(28, FIRST_HOUSE, 'drive');
    const start = cursor;
    leg((HOUSES.length - 1) * 36, HOUSES[HOUSES.length - 1].at, 'houses', (u) => ({
      kind: 'house',
      index: Math.min(HOUSES.length - 1, Math.max(0, Math.round((u - start) / 36))),
    }));
    houseScroll = start;
  }
});

export const RIDE_LENGTH = cursor;

const legAt = (u: number) => legs.find((l) => u <= l.to) ?? legs[legs.length - 1];

/** How much slower than average the bus passes a house's front door (1 would stop it). */
const LINGER = 0.55;

/** Degrees per unit of scroll where a leg meets the next one. */
const paceAt = (l: Leg | undefined) => {
  if (!l || l.kind === 'drive') return 0;
  const average = (l.phiTo - l.phiFrom) / (l.to - l.from);
  return l.kind === 'houses' ? average * (1 - LINGER) : average;
};

export function phiAt(progress: number) {
  const u = Math.min(Math.max(progress, 0), 1) * RIDE_LENGTH;
  const l = legAt(u);
  const t = Math.min(Math.max((u - l.from) / (l.to - l.from), 0), 1);
  const gap = l.phiTo - l.phiFrom;
  if (l.kind === 'drive') {
    const i = legs.indexOf(l);
    const length = l.to - l.from;
    const t2 = t * t;
    const t3 = t2 * t;
    return rad(
      l.phiFrom + gap * (3 * t2 - 2 * t3) + length * (paceAt(legs[i - 1]) * (t3 - 2 * t2 + t) + paceAt(legs[i + 1]) * (t3 - t2))
    );
  }
  if (l.kind === 'houses') {
    const doors = (HOUSES.length - 1) * t;
    return rad(l.phiFrom + HOUSE_STEP * (doors - (Math.sin(doors * Math.PI * 2) / (Math.PI * 2)) * LINGER));
  }
  return rad(l.phiFrom + gap * t);
}

/** Which card to show. Stays up a little into the next stretch of road. */
export function captionAt(progress: number): Caption | null {
  const u = Math.min(Math.max(progress, 0), 1) * RIDE_LENGTH;
  const l = legAt(u);
  if (l.caption) return l.caption(u);
  const i = legs.indexOf(l);
  if (u - l.from < 14) return legs[i - 1].caption?.(l.from) ?? null;
  if (l.to - u < 22) return legs[i + 1].caption?.(l.to) ?? null;
  return null;
}

/** Position along the seven stops, 0 … 6, for the route line. */
export function stationAt(progress: number) {
  const u = Math.min(Math.max(progress, 0), 1) * RIDE_LENGTH;
  for (let i = STOPS.length - 1; i >= 0; i--) {
    if (u < stopScroll[i]) continue;
    if (i === STOPS.length - 1) return i;
    return i + (u - stopScroll[i]) / (stopScroll[i + 1] - stopScroll[i]);
  }
  return 0;
}

export const progressForStop = (id: StopId) =>
  stopScroll[STOPS.findIndex((s) => s.id === id)] / RIDE_LENGTH;

export const progressForHouse = (index: number) => (houseScroll + index * 36) / RIDE_LENGTH;
