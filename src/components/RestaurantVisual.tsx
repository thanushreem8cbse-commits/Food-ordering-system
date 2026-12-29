import { useState } from 'react';
import type { Restaurant } from '../types';

interface RestaurantVisualProps {
  restaurant: Pick<Restaurant, 'name' | 'coverImage' | 'emblemCode' | 'accentHex' | 'tagline'>;
  className?: string;
  aspectClass?: string;
}

export function RestaurantVisual({
  restaurant,
  className = '',
  aspectClass = 'aspect-[4/3]',
}: RestaurantVisualProps) {
  const [failed, setFailed] = useState(false);

  if (restaurant.coverImage && !failed) {
    return (
      <div className={`relative overflow-hidden bg-[#1D211F] ${aspectClass} ${className}`}>
        <img
          src={restaurant.coverImage}
          alt={`${restaurant.name} signature dish`}
          referrerPolicy="no-referrer"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  // Bespoke editorial architectural plate for venues beyond the 6-image batch
  return (
    <div
      className={`relative overflow-hidden flex flex-col justify-between p-6 text-[#F2F1EC] ${aspectClass} ${className}`}
      style={{
        background: `linear-gradient(145deg, ${restaurant.accentHex} 0%, #141716 100%)`,
      }}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.14]"
        viewBox="0 0 400 300"
        preserveAspectRatio="xMidYMid slice"
      >
        <circle cx="310" cy="70" r="120" fill="none" stroke="#D1B379" strokeWidth="0.9" />
        <circle cx="310" cy="70" r="82" fill="none" stroke="#D1B379" strokeWidth="0.6" />
        <line x1="24" y1="240" x2="376" y2="240" stroke="#F2F1EC" strokeWidth="0.6" />
        <line x1="24" y1="248" x2="220" y2="248" stroke="#D1B379" strokeWidth="0.8" />
      </svg>

      <div className="relative flex items-center justify-between">
        <span className="font-mono text-[11px] tracking-[0.22em] text-[#D1B379] uppercase">
          House Kitchen
        </span>
        <span className="font-mono text-xs text-white/60">{restaurant.emblemCode}</span>
      </div>

      <div className="relative">
        <p className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F6F5F0]">
          {restaurant.name}
        </p>
        <p className="mt-1 text-xs text-white/70 line-clamp-1">{restaurant.tagline}</p>
      </div>
    </div>
  );
}
