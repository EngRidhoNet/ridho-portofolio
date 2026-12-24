import React, { Suspense, lazy, useRef, useState } from 'react';
import { motion, useMotionValueEvent, useScroll } from 'framer-motion';
import type { RouteView } from './PageNav';
import { storyChapters } from '../../data/portfolioData';
import { playPianoNote, playSoftClick } from '../../utils/sound';
import { canUse3D, useSceneVisibility } from '../three/support';
import { SceneBoundary } from '../three/SceneBoundary';
import { StoryChapters } from './StoryChapters';

const StoryWorld = lazy(() => import('../three/StoryWorld'));

interface StoryJourneyProps {
  onNavigate: (route: RouteView) => void;
}

const LAST = storyChapters.length - 1;

const Journey: React.FC<StoryJourneyProps> = ({ onNavigate }) => {
  const track = useRef<HTMLDivElement>(null);
  const { ref: stage, near, visible } = useSceneVisibility<HTMLDivElement>();
  const { scrollYProgress } = useScroll({ target: track, offset: ['start start', 'end end'] });
  const [active, setActive] = useState(0);
  // Between islands the copy steps aside and the walk has the stage to itself.
  const [walking, setWalking] = useState(false);
  const [pokes, setPokes] = useState(() => storyChapters.map(() => 0));

  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    const place = v * LAST;
    const nearest = Math.min(LAST, Math.max(0, Math.round(place)));
    setActive(nearest);
    setWalking(Math.abs(place - nearest) > 0.31);
  });

  const found = pokes.filter((n) => n > 0).length;
  const chapter = storyChapters[active];

  const poke = (index: number) => {
    playPianoNote();
    setPokes((prev) => prev.map((n, i) => (i === index ? n + 1 : n)));
  };

  const scrollToY = (y: number) => window.scrollTo({ top: y, behavior: 'smooth' });

  const goTo = (index: number) => {
    const el = track.current;
    if (!el) return;
    playSoftClick();
    const top = el.getBoundingClientRect().top + window.scrollY;
    scrollToY(top + (index / LAST) * (el.offsetHeight - window.innerHeight));
  };

  const skip = () => {
    const el = track.current;
    if (el) scrollToY(el.getBoundingClientRect().bottom + window.scrollY - 24);
  };

  return (
    <section id="story" aria-labelledby="story-title" className="mt-14 scroll-mt-6 sm:mt-20">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3 px-1">
        <h2
          id="story-title"
          className="max-w-[17ch] text-[clamp(2rem,4.6vw,3.6rem)] font-semibold leading-[0.98] text-ink"
        >
          How a curious student ended up{' '}
          <span className="font-script-hand font-normal text-brand">shipping</span>.
        </h2>
        <p className="max-w-[36ch] text-sm leading-relaxed text-ink-soft">
          Scroll to walk with me through five places. Drag to look around, and try the big object on
          each island. There’s a story behind every one.
        </p>
      </div>

      <div
        ref={track}
        id="story-stage"
        className="relative left-1/2 mt-7 w-[min(1280px,calc(100vw-1.5rem))] -translate-x-1/2"
        style={{ height: `calc(100dvh + ${LAST * 90}vh)` }}
      >
        <div
          ref={stage}
          className="sticky top-3 h-[calc(100dvh-1.5rem)] min-h-[560px] overflow-hidden rounded-[28px] border border-black/5 text-[#1d2330] transition-[background-color] duration-1000"
          style={{ backgroundColor: chapter.surface }}
        >
          <div className="absolute inset-0">
            {near && (
              <Suspense fallback={null}>
                <StoryWorld
                  progress={scrollYProgress}
                  chapter={active}
                  pokes={pokes}
                  onPoke={poke}
                  active={visible}
                />
              </Suspense>
            )}
          </div>

          {/* Chapter copy: every chapter stays in the DOM, only the current one is live */}
          <div className="pointer-events-none absolute inset-x-0 bottom-[84px] px-5 sm:px-8 md:inset-y-0 md:right-auto md:bottom-20 md:grid md:w-[42%] md:max-w-[460px] md:items-center md:px-12">
            <div className="grid items-end md:items-center">
              {storyChapters.map((c, i) => {
                const isActive = i === active && !walking;
                const isFound = pokes[i] > 0;
                return (
                  <article
                    key={c.id}
                    inert={!isActive}
                    className={`col-start-1 row-start-1 transition-[opacity,translate] duration-500 ease-out ${
                      isActive
                        ? 'pointer-events-auto translate-y-0 opacity-100 delay-150'
                        : `opacity-0 ${i < active ? '-translate-y-6' : 'translate-y-6'}`
                    }`}
                  >
                    <p className="text-sm font-semibold opacity-70">{c.year}</p>
                    <h3 className="mt-1.5 text-[clamp(1.55rem,3.3vw,2.75rem)] font-semibold leading-[1.02]">
                      {c.title}
                    </h3>
                    <p className="mt-3 max-w-[46ch] text-[0.84rem] leading-relaxed opacity-85 sm:text-sm">
                      {c.body}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => poke(i)}
                        className="rounded-full bg-[#1d2330] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#1768e5] active:scale-95"
                      >
                        {c.action}
                      </button>
                      {c.route && (
                        <button
                          type="button"
                          onClick={() => {
                            playSoftClick();
                            onNavigate(c.route as RouteView);
                          }}
                          className="rounded-full bg-white/70 px-4 py-2.5 text-xs font-semibold transition hover:bg-white active:scale-95"
                        >
                          {c.routeLabel}
                        </button>
                      )}
                    </div>

                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out ${
                        isFound ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <p className="overflow-hidden" aria-live="polite">
                        {isFound && (
                          <span className="mt-3 block max-w-[46ch] rounded-2xl bg-white/80 px-4 py-3 text-[0.8rem] leading-relaxed font-medium">
                            {c.discovery}
                          </span>
                        )}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          <p
            className={`pointer-events-none absolute top-6 left-5 text-xs font-semibold transition-opacity duration-500 sm:left-8 sm:top-8 md:left-12 ${
              active === 0 && !walking ? 'opacity-70' : 'opacity-0'
            }`}
            aria-hidden="true"
          >
            Keep scrolling to walk
          </p>

          {/* Progress + controls */}
          <div className="absolute top-4 right-4 flex items-center gap-2 sm:top-6 sm:right-6">
            {found === storyChapters.length ? (
              <a
                href="mailto:ridho.aulia7324@gmail.com"
                className="rounded-full bg-[#1768e5] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1d2330]"
              >
                You found all five. Say hello
              </a>
            ) : (
              found > 0 && (
                <span className="rounded-full bg-white/70 px-3.5 py-2 text-xs font-semibold tabular-nums">
                  {found} of {storyChapters.length} stories found
                </span>
              )
            )}
            <button
              type="button"
              onClick={skip}
              className="rounded-full bg-white/70 px-3.5 py-2 text-xs font-semibold transition hover:bg-white"
            >
              Skip the walk
            </button>
          </div>

          <nav aria-label="Story chapters" className="absolute inset-x-5 bottom-4 sm:inset-x-8 md:inset-x-12 md:bottom-6">
            <div className="relative h-[3px] rounded-full bg-[#1d2330]/15">
              <motion.div
                className="absolute inset-0 origin-left rounded-full bg-[#1d2330]"
                style={{ scaleX: scrollYProgress }}
              />
            </div>
            <ol className="flex justify-between">
              {storyChapters.map((c, i) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => goTo(i)}
                    aria-current={i === active ? 'step' : undefined}
                    className={`flex items-center gap-1.5 py-3 text-xs tabular-nums transition-opacity ${
                      i === active ? 'font-semibold' : 'opacity-60 hover:opacity-100'
                    }`}
                  >
                    {c.year.replace('2025 — ', '')}
                    {pokes[i] > 0 && (
                      <span className="size-1.5 rounded-full bg-[#1768e5]" aria-label="story found" />
                    )}
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </div>
    </section>
  );
};

/** 3D walk through the story, or the illustrated card list where 3D isn't suitable. */
export const StoryJourney: React.FC<StoryJourneyProps> = (props) => {
  const [enabled] = useState(canUse3D);
  const cards = <StoryChapters {...props} />;
  if (!enabled) return <div id="story">{cards}</div>;
  return (
    <SceneBoundary fallback={<div id="story">{cards}</div>}>
      <Journey {...props} />
    </SceneBoundary>
  );
};
