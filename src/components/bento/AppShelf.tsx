import React, { Suspense, lazy, useState } from 'react';
import type { RouteView } from './PageNav';
import { storeReleases } from '../../data/portfolioData';
import { playSoftClick } from '../../utils/sound';
import { canUse3D, useSceneVisibility } from '../three/support';
import { SceneBoundary } from '../three/SceneBoundary';
import { StoreBadges } from './StoreBadges';

const PhoneCanvas = lazy(() => import('../three/PhoneCanvas'));

interface AppShelfProps {
  onNavigate: (route: RouteView) => void;
}

/** Pick an app, and the phone turns around with its real App Store screens. */
export const AppShelf: React.FC<AppShelfProps> = ({ onNavigate }) => {
  const [enabled] = useState(canUse3D);
  const [selected, setSelected] = useState(0);
  const [shot, setShot] = useState(0);
  const { ref, near, visible } = useSceneVisibility<HTMLDivElement>();
  const app = storeReleases[selected];

  const nextShot = () => {
    playSoftClick();
    setShot((s) => (s + 1) % app.shots.length);
  };

  const flatPhone = (
    <img
      src={app.shots[shot]}
      alt={`${app.name} screenshot`}
      className="mx-auto h-full rounded-[28px] border-4 border-[#1d2330] object-contain"
    />
  );

  return (
    <section aria-labelledby="app-shelf-title" className="bento-card mt-4 overflow-hidden md:mt-5">
      <div className="grid md:grid-cols-12">
        {/* Phone stage */}
        <div
          ref={ref}
          className="relative h-[430px] transition-[background-color] duration-700 md:col-span-5 md:h-auto md:min-h-[560px]"
          style={{ backgroundColor: app.surface }}
        >
          <div className="absolute inset-x-0 top-0 bottom-14">
            {enabled ? (
              <SceneBoundary fallback={<div className="h-full p-6">{flatPhone}</div>}>
                {near && (
                  <Suspense fallback={null}>
                    <PhoneCanvas
                      shot={app.shots[shot]}
                      preload={app.shots}
                      color={app.surface}
                      active={visible}
                      onTap={nextShot}
                    />
                  </Suspense>
                )}
              </SceneBoundary>
            ) : (
              <div className="h-full p-6">{flatPhone}</div>
            )}
          </div>
          <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-3 text-[#1d2330]">
            <button
              type="button"
              onClick={nextShot}
              className="rounded-full bg-white/80 px-4 py-2 text-xs font-semibold transition hover:bg-white active:scale-95"
            >
              Next screen
            </button>
            <span className="text-xs font-medium tabular-nums opacity-70">
              {shot + 1} of {app.shots.length}
            </span>
          </div>
        </div>

        {/* App list */}
        <div className="flex flex-col justify-between p-5 sm:p-8 md:col-span-7">
          <div>
            <h2
              id="app-shelf-title"
              className="text-[clamp(1.6rem,3vw,2.5rem)] font-semibold leading-[1.02] text-ink"
            >
              Not prototypes. Apps you can{' '}
              <span className="font-script-hand font-normal text-brand">install</span>.
            </h2>
            <p className="mt-3 max-w-[52ch] text-sm leading-relaxed text-ink-soft">
              I designed, built and submitted each of them myself. Pick one to load it on the phone,
              then drag the phone to spin it.
            </p>
          </div>

          <ul className="mt-5 flex flex-col gap-1.5">
            {storeReleases.map((item, i) => {
              const isSelected = i === selected;
              return (
                <li
                  key={item.id}
                  className="rounded-2xl transition-colors duration-500"
                  style={
                    isSelected ? { backgroundColor: item.surface, color: '#1d2330' } : undefined
                  }
                >
                  <button
                    type="button"
                    aria-expanded={isSelected}
                    onClick={() => {
                      playSoftClick();
                      setSelected(i);
                      setShot(0);
                    }}
                    className={`group flex w-full items-center gap-3.5 rounded-2xl p-2.5 text-left ${
                      isSelected ? '' : 'text-ink hover:bg-page'
                    }`}
                  >
                    <img
                      src={item.icon}
                      alt=""
                      loading="lazy"
                      className="size-12 rounded-[22%] border border-black/10 bg-white object-cover transition-transform duration-500 ease-out group-hover:-rotate-6"
                    />
                    <span className="min-w-0 flex-1">
                      <strong className="block text-[0.95rem] font-semibold leading-tight">
                        {item.name}
                      </strong>
                      <span className="block text-xs opacity-70">{item.tagline}</span>
                    </span>
                    <span className="shrink-0 pr-1 text-right text-[0.7rem] leading-tight opacity-70">
                      {item.version}
                      {item.note && <span className="block">{item.note}</span>}
                    </span>
                  </button>
                  <div
                    inert={!isSelected}
                    className={`grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isSelected ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="flex flex-wrap items-center gap-1.5 px-2.5 pb-3 sm:pl-[4.4rem]">
                        <StoreBadges
                          appStoreUrl={item.appStoreUrl}
                          playStoreUrl={item.playStoreUrl}
                          inReview={item.status === 'review'}
                        />
                        {item.caseSlug && (
                          <button
                            type="button"
                            onClick={() => {
                              playSoftClick();
                              onNavigate({ page: 'project-detail', slug: item.caseSlug! });
                            }}
                            className="rounded-full bg-white/70 px-3 py-1.5 text-[0.68rem] font-semibold transition hover:bg-white"
                          >
                            Read the case study
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
};
