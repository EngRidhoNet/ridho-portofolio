import React, { Suspense, lazy, useState } from 'react';
import { playSoftClick } from '../../utils/sound';
import { canUse3D, useSceneVisibility } from '../three/support';
import { SceneBoundary } from '../three/SceneBoundary';

const GuideCanvas = lazy(() => import('../three/GuideCanvas'));

/** The clay guide at the foot of the intro: greets, then leads into the story. */
export const HeroGuide: React.FC = () => {
  const [enabled] = useState(canUse3D);
  const [waving, setWaving] = useState(false);
  const { ref, near, visible } = useSceneVisibility<HTMLButtonElement>('200px 0px');

  if (!enabled) return null;

  return (
    <SceneBoundary fallback={null}>
      <button
        ref={ref}
        type="button"
        onPointerEnter={() => setWaving(true)}
        onPointerLeave={() => setWaving(false)}
        onFocus={() => setWaving(true)}
        onBlur={() => setWaving(false)}
        onClick={(e) => {
          e.stopPropagation();
          playSoftClick();
          document.getElementById('story-stage')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
        className="group/guide absolute bottom-0 left-[45%] z-20 flex h-[122px] items-end rounded-2xl sm:left-[47%] sm:h-[130px]"
      >
        <span className="block h-full w-[82px] sm:w-[88px]">
          {near && (
            <Suspense fallback={null}>
              <GuideCanvas active={visible} waving={waving} />
            </Suspense>
          )}
        </span>
        <span className="mb-5 whitespace-nowrap rounded-full rounded-bl-sm bg-white px-3.5 py-2 text-[0.72rem] font-semibold text-[#1d2330] shadow-[0_8px_20px_rgba(29,35,48,0.25)] transition-colors group-hover/guide:bg-[#1768e5] group-hover/guide:text-white">
          Walk with me
        </span>
      </button>
    </SceneBoundary>
  );
};
