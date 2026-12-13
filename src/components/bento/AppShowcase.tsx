import React from 'react';

interface AppShowcaseProps {
  name: string;
  icon: string;
  shots: string[];
  /** `card` for listing headers, `hero` for the larger case-study artifact. */
  size?: 'card' | 'hero';
}

/**
 * Real App Store icon + three fanned phone screenshots. Lives inside a
 * `group` parent so hovering the card spreads the fan and lifts the icon.
 */
export const AppShowcase: React.FC<AppShowcaseProps> = ({ name, icon, shots, size = 'card' }) => {
  const [left, center, right] = shots;
  const phone =
    'absolute bottom-0 overflow-hidden rounded-[14px] border-[3px] border-[#1d2330] bg-[#1d2330] shadow-[0_16px_28px_rgba(29,35,48,0.28)] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]';
  const width = size === 'hero' ? 'w-[27%]' : 'w-[25%]';

  return (
    <div className="pointer-events-none relative h-full w-full" aria-hidden="true">
      {left && (
        <img
          src={left}
          alt=""
          loading="lazy"
          className={`${phone} ${width} left-[17%] translate-y-[18%] -rotate-[9deg] group-hover:-translate-x-3 group-hover:translate-y-[12%] group-hover:-rotate-[13deg]`}
        />
      )}
      {right && (
        <img
          src={right}
          alt=""
          loading="lazy"
          className={`${phone} ${width} right-[17%] translate-y-[18%] rotate-[9deg] group-hover:translate-x-3 group-hover:translate-y-[12%] group-hover:rotate-[13deg]`}
        />
      )}
      {center && (
        <img
          src={center}
          alt={`${name} screenshot`}
          loading="lazy"
          className={`${phone} ${width} left-1/2 z-10 -translate-x-1/2 translate-y-[8%] group-hover:translate-y-[2%]`}
        />
      )}
      <img
        src={icon}
        alt={`${name} app icon`}
        loading="lazy"
        className={`absolute top-4 left-4 z-20 rounded-[22%] border border-black/10 bg-white object-cover shadow-[0_12px_20px_rgba(29,35,48,0.25)] transition-transform duration-500 ease-out group-hover:-translate-y-1 group-hover:-rotate-6 ${
          size === 'hero' ? 'size-20' : 'size-14'
        }`}
      />
    </div>
  );
};
