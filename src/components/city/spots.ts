import { awardItems, writingPosts } from '../../data/portfolioData';
import { FLOORS, FLOOR_H } from './career';
import { HOUSES, rad, stopById, type StopId, type V3 } from './layout';
import { stopOf, type Focus } from './routes';

/* Positions shared by the buildings and the camera, in each place's own frame. */

export const SHELF_X = -4.7;
export const bookX = (i: number) => SHELF_X - 1.55 + i * 0.62;

const PODIUM = [1.5, 1.15, 0.95, 0.75, 1.1, 1.25, 0.9];
export const podiumHeight = (i: number) => PODIUM[i % PODIUM.length];
export const trophyX = (i: number) => (i - (awardItems.length - 1) / 2) * 1.58;

export const TOWER_X = -3.4;
export const STACK_X = 4.7;

/** Where Ridho waits at each stop, and what he wears there. */
export const GUIDE: Record<StopId, { at: V3; outfit: number }> = {
  home: { at: [-0.9, 0.02, 4.2], outfit: 2 },
  campus: { at: [-0.9, 0.02, 4.2], outfit: 0 },
  office: { at: [0.4, 0.02, 4.2], outfit: 1 },
  arena: { at: [0, 0.02, 4.2], outfit: 2 },
  class: { at: [0.7, 0.02, 4.2], outfit: 3 },
  street: { at: [1.2, 0.02, 4.2], outfit: 4 },
  harbour: { at: [0.9, 0.02, 4.2], outfit: 4 },
};

export interface Shot {
  phi: number;
  look: V3;
  dist: number;
  /** Camera angle above the horizon and around the subject. */
  pitch: number;
  yaw: number;
  guide?: { at: V3; outfit: number; lift?: boolean };
}

/** How the camera frames each thing you can step up to. */
export function shotFor(focus: Focus): Shot {
  const stop = stopOf(focus);
  const phi = rad(stopById(stop).at);
  const outfit = GUIDE[stop].outfit;
  switch (focus.kind) {
    case 'project': {
      const house = HOUSES.find((h) => h.slug === focus.id);
      if (!house) {
        return { phi, look: [6, 1.9, 0], dist: 11, pitch: 0.16, yaw: 0.2, guide: { at: [3.6, 0.02, 2.4], outfit: 0 } };
      }
      return {
        phi: rad(house.at),
        look: [0.35, 1.95, 0.4],
        dist: 11.5,
        pitch: 0.15,
        yaw: 0.16,
        guide: { at: [-0.9, 0.02, 2.9], outfit: 4 },
      };
    }
    case 'about':
      return { phi, look: [0.4, 2.5, 0], dist: 13, pitch: 0.12, yaw: -0.16, guide: { at: [0.6, 0.02, 2.6], outfit } };
    case 'writing': {
      const i = Math.max(0, writingPosts.findIndex((p) => p.id === focus.id));
      return {
        phi,
        look: focus.id ? [bookX(i) * 0.5 + SHELF_X * 0.5, 2, 0.8] : [SHELF_X, 2, 0.5],
        dist: focus.id ? 9 : 12.5,
        pitch: 0.1,
        yaw: focus.id ? -0.22 : -0.1,
        guide: { at: [SHELF_X + 2.9, 0.02, 1.7], outfit },
      };
    }
    case 'experience': {
      const floor = Math.max(0, FLOORS.findIndex((f) => f.id === focus.id));
      return {
        phi,
        look: [1.8, 1.4 + floor * FLOOR_H, 0.6],
        dist: 11.5,
        pitch: 0.1 + floor * 0.035,
        yaw: 0.3,
        guide: { at: [3.1, 0.14, 0.85], outfit, lift: true },
      };
    }
    case 'awards': {
      const i = Math.max(0, awardItems.findIndex((a) => a.id === focus.id));
      return {
        phi,
        look: [trophyX(i) * 0.8, 2.5, 0],
        dist: 11,
        pitch: 0.14,
        yaw: trophyX(i) * 0.03,
        guide: { at: [trophyX(i) + (i > 2 ? -1.3 : 1.3), 0.32, 2.5], outfit },
      };
    }
    case 'teaching':
      return { phi, look: [0, 2.1, -1.4], dist: 11.5, pitch: 0.2, yaw: -0.08, guide: { at: [-3.4, 0.2, -1.6], outfit } };
    case 'repos':
      return { phi, look: [STACK_X, 2.4, -0.4], dist: 12, pitch: 0.14, yaw: 0.2, guide: { at: [STACK_X - 2.9, 0.02, 2.2], outfit } };
    case 'contact':
      // Far enough back to see the whole town light up behind the tower.
      return { phi, look: [TOWER_X + 2.2, 5.4, -3], dist: 23, pitch: 0.13, yaw: -0.34, guide: { at: [0.9, 0.02, 2.6], outfit } };
  }
}
