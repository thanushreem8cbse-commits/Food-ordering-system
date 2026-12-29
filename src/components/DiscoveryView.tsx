import { motion } from 'framer-motion';
import { ArrowUpRight, Search, SlidersHorizontal, Star, X } from 'lucide-react';
import { useState } from 'react';
import type { Cuisine, Restaurant } from '../types';
import { formatCurrency } from '../lib/format';
import { RestaurantVisual } from './RestaurantVisual';

interface DiscoveryViewProps {
  restaurants: Restaurant[];
  cuisines: Cuisine[];
  search: string;
  selectedCuisine: string;
  vegOnly: boolean;
  sortBy: 'rating' | 'delivery_time' | 'name';
  loading: boolean;
  onSearchChange: (val: string) => void;
  onCuisineChange: (slug: string) => void;
  onVegToggle: () => void;
  onSortChange: (sort: 'rating' | 'delivery_time' | 'name') => void;
  onSelectRestaurant: (restaurant: Restaurant) => void;
  onClearFilters: () => void;
}

const HERO_IMAGE = '/src/assets/images/hero_south_indian_feast_1798564928222.jpg';

export function DiscoveryView({
  restaurants,
  cuisines,
  search,
  selectedCuisine,
  vegOnly,
  sortBy,
  loading,
  onSearchChange,
  onCuisineChange,
  onVegToggle,
  onSortChange,
  onSelectRestaurant,
  onClearFilters,
}: DiscoveryViewProps) {
  const [heroFailed, setHeroFailed] = useState(false);
  const activeCuisineObj =
    selectedCuisine !== 'all' ? cuisines.find((c) => c.slug === selectedCuisine) : undefined;

  return (
    <div className="space-y-16">
      {/* Editorial Hero Section */}
      <section className="relative overflow-hidden bg-[#111312]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="relative z-10 flex flex-col justify-center px-4 py-14 sm:px-6 lg:col-span-6 lg:px-8 lg:py-20">
            <p className="text-xs font-medium tracking-[0.18em] text-[#D1B379] uppercase">
              South Indian &amp; Regional Kitchens
            </p>
            <h1 className="mt-4 font-display text-[clamp(2.6rem,4.4vw,4rem)] font-semibold leading-[1.06] tracking-tight text-[#F6F6F3] text-balance">
              Crisp dosas &amp; coastal curries, delivered warm.
            </h1>
            <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-[#F2F1EC]/72">
              Order from eleven curated Indian kitchens featuring South Indian banana-leaf meals, crisp Udupi dosas, artisanal ice creams, traditional ghee sweets, Chettinad curries, and degree filter coffee.
            </p>

            {/* Primary Search Input */}
            <div className="mt-8 max-w-md">
              <label htmlFor="hero-search" className="sr-only">
                Search restaurants, dishes, or cuisines
              </label>
              <div className="flex items-center gap-3 rounded-sm bg-[#F6F6F3] px-4 py-3 text-[#141615] shadow-lg">
                <Search className="h-4 w-4 text-[#141615]/45 shrink-0" aria-hidden="true" />
                <input
                  id="hero-search"
                  type="text"
                  value={search}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search dishes, kitchens, or neighborhoods..."
                  className="w-full bg-transparent text-sm text-[#141615] placeholder:text-[#141615]/45 focus:outline-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Clear search"
                    className="text-[#141615]/45 hover:text-[#141615] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="relative min-h-[280px] lg:col-span-6 lg:min-h-[440px]">
            {!heroFailed ? (
              <img
                src={HERO_IMAGE}
                alt="Traditional South Indian dining spread with crisp ghee roast masala dosa, idli, medu vada, chutneys, sambar, and brass filter coffee"
                referrerPolicy="no-referrer"
                onError={() => setHeroFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-[#1B4332] to-[#0D0F0E]" />
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#111312] via-[#111312]/25 to-transparent lg:block hidden"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111312]/50 to-transparent lg:hidden"
            />
          </div>
        </div>
      </section>

      {/* Filter Toolbar & Featured Kitchens */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 border-b border-[#141615]/10 dark:border-white/10 pb-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#141615] dark:text-[#F2F1EC]">
                {activeCuisineObj ? activeCuisineObj.name : 'Curated Kitchens'}
              </h2>
              <p className="mt-1 text-sm text-[#141615]/60 dark:text-[#F2F1EC]/60 tabular-nums">
                {activeCuisineObj
                  ? `${activeCuisineObj.description} · ${restaurants.length} ${restaurants.length === 1 ? 'house' : 'houses'}`
                  : `${restaurants.length} ${restaurants.length === 1 ? 'house' : 'houses'} accepting orders now`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Interactive Vegetarian Filter */}
              <button
                type="button"
                onClick={onVegToggle}
                aria-pressed={vegOnly}
                className={`inline-flex items-center gap-2 rounded-sm border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  vegOnly
                    ? 'border-[#1B4332] bg-[#1B4332] text-[#F6F6F3] dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-[#0D0F0E]'
                    : 'border-[#141615]/15 dark:border-white/15 text-[#141615] dark:text-[#F2F1EC] hover:border-[#141615]/35 dark:hover:border-white/35'
                }`}
              >
                <span>Vegetarian Only</span>
              </button>

              {/* Sort Segmented Control */}
              <div className="inline-flex items-center gap-1 rounded-sm border border-[#141615]/12 dark:border-white/12 p-1">
                <SlidersHorizontal className="ml-2 mr-1 h-3.5 w-3.5 text-[#141615]/45 dark:text-[#F2F1EC]/45 shrink-0" aria-hidden="true" />
                {(
                  [
                    { id: 'rating', label: 'Top Rated' },
                    { id: 'delivery_time', label: 'Fastest' },
                    { id: 'name', label: 'A–Z' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSortChange(opt.id)}
                    className={`rounded-sm px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      sortBy === opt.id
                        ? 'bg-[#141615] text-[#F6F6F3] dark:bg-[#F2F1EC] dark:text-[#0D0F0E]'
                        : 'text-[#141615]/65 hover:text-[#141615] dark:text-[#F2F1EC]/65 dark:hover:text-[#F2F1EC]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive Cuisine Filter Bar */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter by cuisine">
            <button
              type="button"
              role="tab"
              aria-selected={selectedCuisine === 'all'}
              onClick={() => onCuisineChange('all')}
              className={`rounded-sm px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCuisine === 'all'
                  ? 'bg-[#1B4332] text-[#F6F6F3] dark:bg-[#F2F1EC] dark:text-[#0D0F0E]'
                  : 'bg-[#141615]/[0.05] text-[#141615]/75 hover:bg-[#141615]/[0.1] dark:bg-white/[0.06] dark:text-[#F2F1EC]/75 dark:hover:bg-white/[0.12]'
              }`}
            >
              All Cuisines
            </button>
            {cuisines.map((c) => {
              const active = selectedCuisine === c.slug;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onCuisineChange(c.slug)}
                  className={`rounded-sm px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#1B4332] text-[#F6F6F3] dark:bg-[#F2F1EC] dark:text-[#0D0F0E]'
                      : 'bg-[#141615]/[0.05] text-[#141615]/75 hover:bg-[#141615]/[0.1] dark:bg-white/[0.06] dark:text-[#F2F1EC]/75 dark:hover:bg-white/[0.12]'
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Restaurant Grid */}
        {loading ? (
          <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-4">
                <div className="aspect-[4/3] animate-pulse bg-[#141615]/10 dark:bg-white/10" />
                <div className="h-5 w-2/3 animate-pulse bg-[#141615]/10 dark:bg-white/10" />
                <div className="h-4 w-full animate-pulse bg-[#141615]/8 dark:bg-white/8" />
              </div>
            ))}
          </div>
        ) : restaurants.length === 0 ? (
          <div className="py-24 text-center">
            <p className="font-display text-3xl text-[#141615] dark:text-[#F2F1EC]">
              No matching kitchens
            </p>
            <p className="mt-2 text-sm text-[#141615]/60 dark:text-[#F2F1EC]/60">
              Try clearing your search term or switching to another cuisine.
            </p>
            <button
              type="button"
              onClick={onClearFilters}
              className="mt-6 rounded-sm bg-[#1B4332] dark:bg-[#F2F1EC] px-5 py-2.5 text-xs font-semibold text-[#F6F6F3] dark:text-[#0D0F0E] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {restaurants.map((r, index) => (
              <motion.article
                key={r.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: Math.min(index * 0.04, 0.24), ease: [0.16, 1, 0.3, 1] }}
                className="group cursor-pointer flex flex-col"
                onClick={() => onSelectRestaurant(r)}
              >
                <div className="overflow-hidden border border-[#141615]/8 dark:border-white/8">
                  <RestaurantVisual restaurant={r} />
                </div>

                <div className="mt-4 flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-2xl font-semibold leading-tight text-[#141615] dark:text-[#F2F1EC] group-hover:text-[#1B4332] dark:group-hover:text-[#D1B379] transition-colors">
                      {r.name}
                    </h3>
                    <span className="inline-flex items-center gap-1 pt-1 text-sm font-semibold text-[#141615] dark:text-[#F2F1EC] tabular-nums shrink-0">
                      <Star className="h-3.5 w-3.5 fill-[#B89352] text-[#B89352]" aria-hidden="true" />
                      {r.rating.toFixed(2)}
                    </span>
                  </div>

                  {/* Clean unboxed metadata (Zero-Pill discipline) */}
                  <p className="mt-1 text-xs text-[#141615]/60 dark:text-[#F2F1EC]/60">
                    {r.cuisines.slice(0, 3).map((c) => c.name).join(' · ')}
                  </p>

                  <p className="mt-2.5 text-sm leading-relaxed text-[#141615]/75 dark:text-[#F2F1EC]/75 line-clamp-2">
                    {r.tagline}
                  </p>

                  {r.previewItems && r.previewItems.length > 0 && (
                    <div className="mt-3.5 space-y-1 border-t border-[#141615]/8 dark:border-white/8 pt-3">
                      {r.previewItems.slice(0, 3).map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 text-xs text-[#141615]/72 dark:text-[#F2F1EC]/72"
                        >
                          <span className="truncate">{item.name}</span>
                          <span className="font-mono text-[11px] tabular-nums text-[#141615]/85 dark:text-[#F2F1EC]/85 shrink-0">
                            {formatCurrency(item.price)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-auto pt-3 flex items-center justify-between border-t border-[#141615]/8 dark:border-white/8 mt-4 text-xs text-[#141615]/60 dark:text-[#F2F1EC]/60 tabular-nums">
                    <span>
                      {r.location} · {r.deliveryTimeMin} min · {formatCurrency(r.deliveryFee)} fee
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </section>

      {/* Quiet Editorial Hospitality Guarantee Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 border-t border-[#141615]/10 dark:border-white/10 pt-12 md:grid-cols-3">
          <div>
            <p className="font-mono text-xs text-[#1B4332] dark:text-[#D1B379]">01</p>
            <h3 className="mt-2 font-display text-2xl font-semibold text-[#141615] dark:text-[#F2F1EC]">
              Exact price snapshots
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#141615]/68 dark:text-[#F2F1EC]/68">
              Every order locks in the dish title and unit price atomically inside the order ledger, keeping historical receipts immutable.
            </p>
          </div>
          <div>
            <p className="font-mono text-xs text-[#1B4332] dark:text-[#D1B379]">02</p>
            <h3 className="mt-2 font-display text-2xl font-semibold text-[#141615] dark:text-[#F2F1EC]">
              Direct kitchen dispatch
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#141615]/68 dark:text-[#F2F1EC]/68">
              Orders move straight to our kitchen queue board so staff update preparation and delivery progress in real time.
            </p>
          </div>
          <div>
            <p className="font-mono text-xs text-[#1B4332] dark:text-[#D1B379]">03</p>
            <h3 className="mt-2 font-display text-2xl font-semibold text-[#141615] dark:text-[#F2F1EC]">
              Verified diner ratings
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#141615]/68 dark:text-[#F2F1EC]/68">
              Only delivered orders may submit a review, automatically recalculating each kitchen’s live rating score.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
