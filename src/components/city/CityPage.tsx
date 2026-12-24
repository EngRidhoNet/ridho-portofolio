import React, { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BusFront, FileDown, LayoutList, Map as MapIcon, Volume2, VolumeX, X } from 'lucide-react';
import { projectCaseStudies, storeReleases } from '../../data/portfolioData';
import { playHorn, startAmbience } from '../../utils/ambience';
import { playPianoNote, playSoftClick } from '../../utils/sound';
import { CommandTerminalModal } from '../bento/CommandTerminalModal';
import { StoreBadges } from '../bento/StoreBadges';
import { HOUSES, RIDE_LENGTH, STOPS, captionAt, progressForStop, stationAt, type Caption } from './layout';
import { Directory, FocusPanel } from './panels';
import { parseHash, progressForFocus, type CityRoute } from './routes';
import { signals } from './signals';

const CityScene = lazy(() => import('./CityScene'));

const LAST = STOPS.length - 1;
const pill =
  'pointer-events-auto inline-flex h-10 items-center gap-2 rounded-full bg-white px-3.5 text-[0.8rem] font-semibold text-[#1d2330] shadow-[0_2px_10px_rgba(20,26,40,0.12)] transition hover:bg-[#1d2330] hover:text-white active:scale-95';

/** How far along the line the page is scrolled, 0 … 1. */
const scrolled = () => window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

const sameCaption = (a: Caption | null, b: Caption | null) => a?.kind === b?.kind && a?.index === b?.index;

const panelName = (route: CityRoute) => {
  if (route.view === 'map') return 'Map';
  if (route.view !== 'focus') return '';
  const { focus } = route;
  if (focus.kind === 'project') return projectCaseStudies.find((p) => p.slug === focus.id)?.title ?? 'Project';
  return { about: 'About', writing: 'Library', awards: 'Arena', experience: 'Offices', teaching: 'Classroom', repos: 'Open source', contact: 'Lighthouse' }[focus.kind];
};

/* ── Text that rides along ───────────────────────────────────────────────── */

const Hero: React.FC<{ go: (hash: string) => void }> = ({ go }) => (
  <motion.div
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -16 }}
    transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
    className="absolute left-4 right-4 top-[84px] max-w-[540px] sm:left-8 sm:top-[13vh] lg:left-14"
  >
    {/* Morning haze: keeps the words clear of the rooftops behind them. */}
    <div aria-hidden="true" className="absolute -inset-x-[45%] -inset-y-[45%] -z-10 bg-[radial-gradient(closest-side,rgba(214,229,244,0.97)_35%,rgba(214,229,244,0.75)_62%,rgba(214,229,244,0))]" />
    <h1 className="text-[clamp(3.1rem,8vw,6.4rem)] font-semibold leading-[0.92] tracking-[-0.035em] text-[#1d2330]">
      I’m <span className="font-script-hand font-normal tracking-normal text-[#1768e5]">Ridho</span>.
    </h1>
    <p className="mt-4 max-w-[42ch] text-[0.98rem] font-medium leading-relaxed text-[#2f3a4c] sm:text-lg">{STOPS[0].body}</p>
    <div className="mt-5 flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => go('#stop/campus')}
        className="pointer-events-auto rounded-full bg-[#1768e5] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#1d2330] active:scale-95"
      >
        Hop on the bus
      </button>
      <button type="button" onClick={() => go('#work')} className={`${pill} h-11 px-5 text-sm`}>
        Straight to the apps
      </button>
    </div>
  </motion.div>
);

const Card: React.FC<{ caption: Caption; go: (hash: string) => void }> = ({ caption, go }) => {
  let body: React.ReactNode;
  if (caption.kind === 'stop') {
    const stop = STOPS[caption.index];
    body = (
      <>
        <p className="text-sm font-medium text-[#5b6473]">{stop.year}</p>
        <h2 className="mt-1 text-balance text-xl font-semibold leading-[1.12] tracking-[-0.015em] sm:text-[1.65rem]">{stop.title}</h2>
        <p className="mt-2 text-[0.84rem] leading-relaxed text-[#444d5c] sm:text-[0.92rem]">{stop.body}</p>
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {stop.actions.map((a, i) => (
            <button
              key={a.hash}
              type="button"
              onClick={() => go(a.hash)}
              className={`rounded-full px-4 py-2 text-[0.8rem] font-semibold transition active:scale-95 ${
                i === 0 ? 'bg-[#1768e5] text-white hover:bg-[#1d2330]' : 'bg-[#eef1f5] hover:bg-[#1d2330] hover:text-white'
              }`}
            >
              {a.label}
            </button>
          ))}
        </div>
      </>
    );
  } else {
    const { slug } = HOUSES[caption.index];
    const project = projectCaseStudies.find((p) => p.slug === slug)!;
    const app = storeReleases.find((r) => r.caseSlug === slug);
    body = (
      <>
        <div className="flex items-center gap-3">
          {app ? (
            <img src={app.icon} alt="" className="size-11 rounded-xl border border-black/10" />
          ) : (
            <span aria-hidden="true" className="size-11 rounded-xl" style={{ backgroundColor: project.surface }} />
          )}
          <div className="min-w-0">
            <h2 className="truncate text-xl font-semibold leading-tight tracking-[-0.015em]">{project.title}</h2>
            <p className="truncate text-[0.82rem] text-[#5b6473]">{project.category}</p>
          </div>
        </div>
        <p className="mt-3 line-clamp-3 text-[0.84rem] leading-relaxed text-[#444d5c]">{project.summary}</p>
        <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => go(`#project/${slug}`)}
            className="rounded-full bg-[#1768e5] px-4 py-2 text-[0.8rem] font-semibold text-white transition hover:bg-[#1d2330] active:scale-95"
          >
            Step inside
          </button>
          {app && <StoreBadges appStoreUrl={app.appStoreUrl} playStoreUrl={app.playStoreUrl} />}
        </div>
      </>
    );
  }
  return (
    <motion.section
      aria-live="polite"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10, transition: { duration: 0.18 } }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="pointer-events-auto absolute inset-x-3 bottom-[78px] rounded-[24px] bg-white p-4 text-[#1d2330] shadow-[0_10px_34px_rgba(20,26,40,0.16)] sm:inset-x-auto sm:left-8 sm:w-[390px] sm:p-6 md:bottom-[104px] lg:left-14"
    >
      {body}
    </motion.section>
  );
};

/** The bus line doubles as the menu. */
const RouteLine: React.FC<{ current: number; go: (hash: string) => void }> = ({ current, go }) => {
  const station = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const place = () => {
      if (station.current) station.current.style.left = `${(stationAt(scrolled()) / LAST) * 100}%`;
    };
    place();
    window.addEventListener('scroll', place, { passive: true });
    return () => window.removeEventListener('scroll', place);
  }, []);
  return (
  <nav aria-label="Stops" className="pointer-events-auto absolute inset-x-3 bottom-3 rounded-full bg-white px-6 pb-2.5 pt-3 text-[#1d2330] shadow-[0_2px_14px_rgba(20,26,40,0.14)] sm:inset-x-8 md:bottom-5 md:px-14 lg:inset-x-14">
    <div className="relative">
      <span aria-hidden="true" className="absolute inset-x-0 top-[9px] h-1 rounded-full bg-[#dfe5ec]" />
      <span ref={station} aria-hidden="true" className="absolute left-0 top-[-4px] z-10 grid size-[30px] -translate-x-1/2 place-items-center rounded-full bg-[#1768e5] text-white">
        <BusFront className="size-4" />
      </span>
      <ol className="relative flex h-[22px] justify-between md:h-[42px]">
        {STOPS.map((stop, i) => (
          <li key={stop.id} className="relative w-0">
            <button
              type="button"
              aria-current={i === current || undefined}
              aria-label={stop.name}
              onClick={() => go(i === 0 ? '#home' : `#stop/${stop.id}`)}
              className="group absolute left-0 top-0 flex -translate-x-1/2 flex-col items-center whitespace-nowrap px-2.5"
            >
              <span className="my-1 size-3.5 rounded-full border-[3px] border-[#1d2330] bg-white transition group-hover:bg-[#1768e5]" />
              <span aria-hidden="true" className={`hidden text-xs md:block ${i === current ? 'font-semibold text-[#1768e5]' : 'font-medium text-[#5b6473] group-hover:text-[#1d2330]'}`}>
                {stop.name}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  </nav>
  );
};

/* ── The page ────────────────────────────────────────────────────────────── */

const CityPage: React.FC<{ onSimple: () => void }> = ({ onSimple }) => {
  const [route, setRoute] = useState<CityRoute>(() => parseHash(window.location.hash));
  const [caption, setCaption] = useState<Caption | null>({ kind: 'stop', index: 0 });
  const [current, setCurrent] = useState(0);
  const [ready, setReady] = useState(false);
  const [sound, setSound] = useState(false);
  const [terminal, setTerminal] = useState(false);
  const [wiped, setWiped] = useState(0);
  const progress = useRef(0);
  const labels = useRef<(HTMLElement | null)[]>([]);
  const panel = useRef<HTMLElement>(null);
  const main = useRef<HTMLElement>(null);
  const opened = useRef(false);

  const go = useCallback((hash: string) => {
    playSoftClick();
    if (window.location.hash === hash) window.dispatchEvent(new HashChangeEvent('hashchange'));
    else window.location.hash = hash;
  }, []);
  const close = useCallback(() => go('#town'), [go]);

  // Scrolling is the ride.
  useEffect(() => {
    const read = () => {
      const p = scrolled();
      progress.current = p;
      const next = captionAt(p);
      setCaption((prev) => (sameCaption(prev, next) ? prev : next));
      const at = stationAt(p);
      setCurrent(next?.kind === 'house' ? 5 : Math.min(LAST, Math.round(at)));
    };
    read();
    window.addEventListener('scroll', read, { passive: true });
    window.addEventListener('resize', read);
    return () => {
      window.removeEventListener('scroll', read);
      window.removeEventListener('resize', read);
    };
  }, []);

  // The address decides where you are; opening something also moves the bus there.
  useEffect(() => {
    const restoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    const apply = () => {
      const next = parseHash(window.location.hash);
      setRoute(next);
      const p = next.view === 'focus' ? progressForFocus(next.focus) : next.view === 'ride' && next.stop ? progressForStop(next.stop) : null;
      if (p !== null) {
        const top = p * (document.documentElement.scrollHeight - window.innerHeight);
        window.scrollTo({ top, behavior: 'instant' });
      }
    };
    apply();
    window.addEventListener('hashchange', apply);
    return () => {
      window.history.scrollRestoration = restoration;
      window.removeEventListener('hashchange', apply);
    };
  }, []);

  const riding = route.view === 'ride';
  useEffect(() => {
    document.documentElement.classList.add('city');
    return () => document.documentElement.classList.remove('city');
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle('city-still', !riding);
    return () => document.documentElement.classList.remove('city-still');
  }, [riding]);

  const panelKey = route.view === 'focus' ? `${route.focus.kind}/${route.focus.id ?? ''}` : route.view;
  useEffect(() => {
    // Keyboard and screen-reader focus follows the panel in and back out.
    if (riding) {
      if (opened.current) main.current?.focus({ preventScroll: true });
      opened.current = false;
      return;
    }
    opened.current = true;
    panel.current?.scrollTo({ top: 0 });
    panel.current?.focus({ preventScroll: true });
  }, [riding, panelKey]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setTerminal((t) => !t);
      } else if (e.key === 'Escape') {
        if (terminal) setTerminal(false);
        else if (!riding) close();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [riding, close, terminal]);

  useEffect(() => (sound ? startAmbience(() => signals.night) : undefined), [sound]);

  // Things opened inside the town get a note; walking up to them feels like touching them.
  const touch = useCallback(
    (hash: string) => {
      playPianoNote();
      if (window.location.hash === hash) window.dispatchEvent(new HashChangeEvent('hashchange'));
      else window.location.hash = hash;
    },
    []
  );

  return (
    <div className="text-[#1d2330]">
      <div aria-hidden="true" className="pointer-events-none" style={{ height: `${RIDE_LENGTH + 100}vh` }} />

      <div className="fixed inset-0 bg-[#cfe3f5]">
        <Suspense fallback={null}>
          <CityScene
            progress={progress}
            route={route}
            caption={caption}
            labels={labels}
            wiped={wiped}
            go={touch}
            onHonk={playHorn}
            onTerminal={() => setTerminal(true)}
            onReady={() => setReady(true)}
          />
        </Suspense>
      </div>

      <AnimatePresence>
        {!ready && (
          <motion.div
            role="status"
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="pointer-events-none fixed inset-0 z-10 grid place-items-center bg-[#cfe3f5]"
          >
            <p className="flex items-center gap-3 text-lg font-semibold">
              <BusFront className="size-6 animate-bounce text-[#1768e5]" aria-hidden="true" />
              The bus is on its way
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
        <main id="main" ref={main} tabIndex={-1} className="outline-none">
          <AnimatePresence mode="wait">
            {riding && caption && (caption.kind === 'stop' && caption.index === 0 ? <Hero key="hero" go={go} /> : <Card key={`${caption.kind}${caption.index}`} caption={caption} go={go} />)}
          </AnimatePresence>
        </main>

        <header className={`absolute inset-x-3 top-3 flex items-center justify-between gap-2 sm:inset-x-8 sm:top-5 lg:left-14 ${riding ? 'lg:right-14' : 'md:right-[calc(min(560px,46vw)+20px)]'}`}>
          <button type="button" onClick={() => go('#home')} aria-label="Ridho, back to the first stop" className={`${pill} px-4`}>
            <span className="font-script-hand text-lg font-normal leading-none">Ridho</span>
          </button>
          <div className="flex gap-1.5">
            <button type="button" onClick={() => go(route.view === 'map' ? '#town' : '#map')} aria-pressed={route.view === 'map'} aria-label="Map" className={pill}>
              <MapIcon className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">Map</span>
            </button>
            <a href="/ridho-cv.pdf" target="_blank" rel="noopener noreferrer" aria-label="CV, PDF" className={pill}>
              <FileDown className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">CV</span>
            </a>
            <button type="button" onClick={() => setSound((s) => !s)} aria-pressed={sound} aria-label={sound ? 'Turn town sounds off' : 'Turn town sounds on'} className={pill}>
              {sound ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
            </button>
            <button type="button" onClick={onSimple} aria-label="Simple version, without 3D" title="Simple version, without 3D" className={pill}>
              <LayoutList className="size-4" aria-hidden="true" />
              {riding && <span className="hidden lg:inline">Simple version</span>}
            </button>
          </div>
        </header>

        {riding && <RouteLine current={current} go={go} />}

        {route.view === 'map' &&
          STOPS.map((stop, i) => (
            <button
              key={stop.id}
              ref={(el) => {
                labels.current[i] = el;
              }}
              type="button"
              tabIndex={-1}
              onClick={() => go(i === 0 ? '#home' : `#stop/${stop.id}`)}
              className="pointer-events-auto absolute left-0 top-0 whitespace-nowrap rounded-full bg-white px-3 py-1.5 text-xs font-semibold shadow-[0_2px_10px_rgba(20,26,40,0.2)] hover:bg-[#1768e5] hover:text-white"
              style={{ transform: 'translate(-200px, -200px)' }}
            >
              {stop.name}
            </button>
          ))}

        <AnimatePresence>
          {!riding && (
            <motion.aside
              key="panel"
              ref={panel}
              tabIndex={-1}
              role="dialog"
              aria-label={panelName(route)}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 40 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto absolute inset-x-0 bottom-0 h-[58%] overflow-y-auto overscroll-contain rounded-t-[26px] bg-white shadow-[0_-8px_40px_rgba(20,26,40,0.2)] outline-none md:inset-y-3 md:left-auto md:right-3 md:h-auto md:w-[min(560px,46vw)] md:rounded-[26px]"
            >
              <div className="sticky top-0 z-10 flex items-center justify-between bg-white/95 px-5 py-3 sm:px-8">
                <span className="text-sm font-medium text-[#5b6473]">{panelName(route)}</span>
                <button type="button" onClick={close} className="inline-flex items-center gap-1.5 rounded-full bg-[#eef1f5] px-3.5 py-2 text-xs font-semibold transition hover:bg-[#1d2330] hover:text-white">
                  Back to the bus
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="px-5 pb-10 pt-2 sm:px-8">
                {route.view === 'map' ? <Directory go={go} /> : route.view === 'focus' && <FocusPanel focus={route.focus} go={go} onWipe={() => setWiped((n) => n + 1)} />}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      <CommandTerminalModal
        isOpen={terminal}
        onClose={() => setTerminal(false)}
        onNavigate={(r) => go(r.page === 'project-detail' ? `#project/${r.slug}` : `#${r.page}`)}
      />
    </div>
  );
};

export default CityPage;
