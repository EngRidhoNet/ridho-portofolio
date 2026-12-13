import React from 'react';
import type { RouteView } from './PageNav';
import { storeReleases, type StoreRelease } from '../../data/portfolioData';
import { playSoftClick } from '../../utils/sound';
import { useCountUp, useTilt } from '../../hooks/useMotionFx';
import { StoreBadges } from './StoreBadges';

interface AppShelfProps {
  onNavigate: (route: RouteView) => void;
}

const AppTile: React.FC<{ app: StoreRelease; onNavigate: AppShelfProps['onNavigate'] }> = ({
  app,
  onNavigate,
}) => {
  const tiltRef = useTilt<HTMLDivElement>(10);
  const isLive = app.status === 'live';
  const openCase = () => {
    if (!app.caseSlug) return;
    playSoftClick();
    onNavigate({ page: 'project-detail', slug: app.caseSlug });
  };

  return (
    <div
      ref={tiltRef}
      data-reveal-item
      onClick={openCase}
      className={`tilt-card group relative flex min-h-[208px] flex-col justify-between overflow-hidden rounded-2xl border border-black/10 p-4 text-[#1d2330] ${
        app.caseSlug ? 'cursor-pointer' : ''
      }`}
      style={{ backgroundColor: app.surface }}
    >
      <div className="flex items-start justify-between gap-2">
        {/* App-icon squircle */}
        <img
          src={app.icon}
          alt={`${app.name} app icon`}
          loading="lazy"
          className="size-14 rounded-[16px] border border-black/10 bg-white object-cover shadow-[0_10px_18px_rgba(29,35,48,0.25)] transition-transform duration-500 ease-out group-hover:-translate-y-1 group-hover:rotate-[-6deg] group-hover:scale-105"
        />
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-wider ${
            isLive ? 'bg-white/80' : 'bg-[#1d2330] text-amber-300'
          }`}
        >
          <span
            className={`size-1.5 rounded-full ${isLive ? 'live-dot bg-emerald-500' : 'bg-amber-300'}`}
          />
          {isLive ? 'Live' : 'Review'}
        </span>
      </div>

      <div className="mt-4">
        <strong className="block text-base font-semibold leading-tight">{app.name}</strong>
        <span className="mt-0.5 block text-[11px] font-medium opacity-75">{app.tagline}</span>
        <span className="mt-2 block font-mono text-[10px] opacity-70">
          {app.version}
          {app.note && <span className="ml-1 rounded bg-white/70 px-1 py-px opacity-100">· {app.note}</span>}
        </span>
      </div>

      <div className="mt-3">
        <StoreBadges
          appStoreUrl={app.appStoreUrl}
          playStoreUrl={app.playStoreUrl}
          inReview={!isLive}
          tone="light"
        />
      </div>
    </div>
  );
};

export const AppShelf: React.FC<AppShelfProps> = ({ onNavigate }) => {
  const liveCount = storeReleases.filter((a) => a.status === 'live').length;
  const [countRef, count] = useCountUp<HTMLSpanElement>(liveCount, 1100);

  return (
    <section aria-labelledby="app-shelf-title" className="bento-card mt-4 p-5 sm:p-7 md:mt-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-ink-soft">
            <span className="live-dot size-2 rounded-full bg-emerald-500" />
            05 / Shipped to the stores
          </span>
          <h2
            id="app-shelf-title"
            className="mt-1.5 text-[clamp(1.45rem,2.4vw,2.1rem)] font-semibold leading-tight text-ink"
          >
            Not prototypes. Apps you can{' '}
            <span className="font-script-hand font-normal text-brand">install</span>.
          </h2>
        </div>
        <p className="max-w-[34ch] text-xs leading-relaxed text-ink-soft">
          <span ref={countRef} className="font-mono text-base font-bold text-ink">
            {count}
          </span>{' '}
          apps live on the App Store under my own developer account, Flooty on Google Play too —
          each one designed, built and submitted end-to-end.
        </p>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {storeReleases.map((app) => (
          <AppTile key={app.id} app={app} onNavigate={onNavigate} />
        ))}
      </div>
    </section>
  );
};
