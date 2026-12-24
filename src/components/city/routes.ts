import { HOUSES, STOPS, progressForHouse, progressForStop, type StopId } from './layout';

/** Something you can step up to: the camera moves in and its panel opens. */
export type Focus =
  | { kind: 'project'; id: string }
  | { kind: 'about' | 'contact' | 'repos'; id?: undefined }
  | { kind: 'writing' | 'awards' | 'experience' | 'teaching'; id?: string };

export type CityRoute =
  | { view: 'ride'; stop?: StopId }
  | { view: 'map' }
  | { view: 'focus'; focus: Focus };

/** Same addresses the old pages used, so existing links still land in the right place. */
export function parseHash(hash: string): CityRoute {
  const [head = '', id] = decodeURIComponent(hash.replace(/^#\/?/, '')).trim().split('/');
  switch (head) {
    case '':
      return { view: 'ride' };
    case 'home':
      return { view: 'ride', stop: 'home' };
    case 'stop':
      return { view: 'ride', stop: STOPS.find((s) => s.id === id)?.id };
    case 'work':
    case 'projects':
      return { view: 'ride', stop: 'street' };
    case 'project':
      return id === 'marbot-app' || HOUSES.some((h) => h.slug === id)
        ? { view: 'focus', focus: { kind: 'project', id } }
        : { view: 'ride', stop: 'street' };
    case 'awards':
    case 'wins':
      return { view: 'focus', focus: { kind: 'awards', id } };
    case 'writing':
    case 'blog':
    case 'notes':
      return { view: 'focus', focus: { kind: 'writing', id } };
    case 'experience':
    case 'teaching':
      return { view: 'focus', focus: { kind: head, id } };
    case 'about':
    case 'contact':
    case 'repos':
      return { view: 'focus', focus: { kind: head } };
    case 'map':
      return { view: 'map' };
    default:
      return { view: 'ride' };
  }
}

const STOP_OF: Record<Exclude<Focus['kind'], 'project'>, StopId> = {
  about: 'campus',
  writing: 'campus',
  experience: 'office',
  awards: 'arena',
  teaching: 'class',
  contact: 'harbour',
  repos: 'harbour',
};

export const stopOf = (focus: Focus): StopId =>
  focus.kind === 'project' ? (focus.id === 'marbot-app' ? 'campus' : 'street') : STOP_OF[focus.kind];

/** Where on the ride a focused place sits, so closing it leaves you beside it. */
export function progressForFocus(focus: Focus) {
  if (focus.kind === 'project') {
    const house = HOUSES.findIndex((h) => h.slug === focus.id);
    if (house >= 0) return progressForHouse(house);
  }
  return progressForStop(stopOf(focus));
}
