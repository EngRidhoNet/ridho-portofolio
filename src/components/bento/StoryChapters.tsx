import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring, useTransform } from 'framer-motion';
import type { RouteView } from './PageNav';
import { storyChapters, type StoryChapter } from '../../data/portfolioData';
import { playSoftClick } from '../../utils/sound';

interface StoryChaptersProps {
  onNavigate: (route: RouteView) => void;
}

const ChapterCard: React.FC<{
  chapter: StoryChapter;
  index: number;
  onActive: (idx: number) => void;
  onNavigate: StoryChaptersProps['onNavigate'];
}> = ({ chapter, index, onActive, onNavigate }) => {
  const ref = useRef<HTMLLIElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  // The oversized chapter number drifts slower than the card: classic depth parallax.
  const numberY = useTransform(scrollYProgress, [0, 1], [60, -60]);
  const numberRotate = useTransform(scrollYProgress, [0, 1], [-6, 4]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) onActive(index);
      },
      { rootMargin: '-45% 0px -45% 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [index, onActive]);

  return (
    <li
      ref={ref}
      data-reveal-item
      className="group relative overflow-hidden rounded-2xl border border-black/10 p-5 text-[#1d2330] sm:p-7"
      style={{ backgroundColor: chapter.surface }}
    >
      <motion.span
        aria-hidden="true"
        style={{ y: numberY, rotate: numberRotate }}
        className="pointer-events-none absolute -top-6 right-3 select-none font-serif-editorial text-[8.5rem] leading-none font-semibold text-[#1d2330]/[0.07] sm:text-[10rem]"
      >
        {chapter.index}
      </motion.span>

      <div className="relative z-10">
        <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider opacity-70">
          Chapter {chapter.index} · {chapter.year}
        </span>
        <h3 className="mt-2 max-w-[22ch] text-[clamp(1.3rem,2.1vw,1.75rem)] font-semibold leading-[1.08]">
          {chapter.title}
        </h3>
        <p className="mt-3 max-w-[52ch] text-sm leading-relaxed opacity-85">{chapter.body}</p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <span className="rounded-full bg-white/75 px-3 py-1 font-mono text-[10.5px] font-semibold">
            {chapter.proof}
          </span>
          {chapter.route && (
            <button
              type="button"
              onClick={() => {
                playSoftClick();
                onNavigate(chapter.route as RouteView);
              }}
              className="inline-flex items-center gap-2 text-[0.74rem] font-semibold"
            >
              See the proof
              <b className="grid size-7 place-items-center rounded-full bg-white text-base text-brand transition duration-500 ease-out group-hover:translate-x-1 group-hover:bg-brand group-hover:text-white">
                →
              </b>
            </button>
          )}
        </div>
      </div>
    </li>
  );
};

export const StoryChapters: React.FC<StoryChaptersProps> = ({ onNavigate }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 70%', 'end 60%'],
  });
  const railScale = useSpring(scrollYProgress, { stiffness: 120, damping: 24, mass: 0.4 });
  const current = storyChapters[active];

  return (
    <section
      ref={sectionRef}
      aria-labelledby="story-title"
      className="bento-card mt-4 p-5 sm:p-7 md:mt-5"
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:gap-8">
        {/* Sticky narrator column */}
        <div className="md:col-span-4">
          <div className="md:sticky md:top-8">
            <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-ink-soft">
              04 / The story so far
            </span>
            <h2
              id="story-title"
              className="mt-1.5 text-[clamp(1.6rem,2.6vw,2.3rem)] font-semibold leading-[1.02] text-ink"
            >
              How a curious student ended up{' '}
              <span className="font-script-hand font-normal text-brand">shipping</span>.
            </h2>
            <p className="mt-3 max-w-[34ch] text-xs leading-relaxed text-ink-soft">
              Five chapters, in order. Scroll — each one is backed by something you can click.
            </p>

            {/* Progress rail + live chapter readout */}
            <div className="mt-6 hidden gap-4 md:flex">
              <div className="relative w-[3px] shrink-0 overflow-hidden rounded-full bg-line-bento">
                <motion.div
                  className="absolute inset-x-0 top-0 h-full origin-top rounded-full bg-brand"
                  style={{ scaleY: railScale }}
                />
              </div>
              <ol className="flex flex-col gap-2.5 py-1">
                {storyChapters.map((c, idx) => (
                  <li
                    key={c.id}
                    className={`flex items-baseline gap-2 text-xs transition-all duration-500 ${
                      idx === active ? 'translate-x-1 text-ink' : 'text-ink-soft opacity-60'
                    }`}
                  >
                    <span className="font-mono text-[10px] font-bold text-brand">{c.index}</span>
                    <span className={idx === active ? 'font-semibold' : ''}>{c.year}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-6 hidden h-[88px] overflow-hidden md:block" aria-live="polite">
              <AnimatePresence mode="wait">
                <motion.div
                  key={current.id}
                  initial={{ opacity: 0, y: 18, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -14, filter: 'blur(4px)' }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                >
                  <span className="font-serif-editorial text-6xl leading-none font-semibold text-ink">
                    {current.index}
                  </span>
                  <span className="ml-2 font-mono text-[10.5px] uppercase tracking-wider text-ink-soft">
                    / 05 · {current.year}
                  </span>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Chapters */}
        <ol className="flex flex-col gap-3.5 md:col-span-8">
          {storyChapters.map((chapter, idx) => (
            <ChapterCard
              key={chapter.id}
              chapter={chapter}
              index={idx}
              onActive={setActive}
              onNavigate={onNavigate}
            />
          ))}
        </ol>
      </div>
    </section>
  );
};
