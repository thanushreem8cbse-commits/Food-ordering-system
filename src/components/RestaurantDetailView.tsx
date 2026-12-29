import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Minus, Plus, ShoppingBag, Star, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Cart, MenuItem, Restaurant, Review } from '../types';
import { formatCurrency, formatOrderDate } from '../lib/format';
import { RestaurantVisual } from './RestaurantVisual';

interface RestaurantDetailViewProps {
  restaurant: Restaurant;
  menuItems: MenuItem[];
  reviews: Review[];
  cart: Cart | null;
  onBack: () => void;
  onAddItem: (
    item: MenuItem,
    quantity: number,
    customizations: string[],
    specialInstructions: string,
    replaceCart?: boolean
  ) => Promise<void>;
  onOpenCart: () => void;
}

export function RestaurantDetailView({
  restaurant,
  menuItems,
  reviews,
  cart,
  onBack,
  onAddItem,
  onOpenCart,
}: RestaurantDetailViewProps) {
  const [activeCuisine, setActiveCuisine] = useState<string>('all');
  const [vegOnly, setVegOnly] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [qty, setQty] = useState(1);
  const [chosenOptions, setChosenOptions] = useState<string[]>([]);
  const [instructions, setInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [quickAddingId, setQuickAddingId] = useState<number | null>(null);

  const qtyInBagByItemId = useMemo(() => {
    const map = new Map<number, number>();
    cart?.items.forEach((ci) => map.set(ci.menuItemId, (map.get(ci.menuItemId) ?? 0) + ci.quantity));
    return map;
  }, [cart]);

  const availableTabs = useMemo(() => {
    const names = Array.from(new Set(menuItems.map((m) => m.cuisineName ?? 'House')));
    return names;
  }, [menuItems]);

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      if (activeCuisine !== 'all' && (item.cuisineName ?? 'House') !== activeCuisine) return false;
      if (vegOnly && !item.isVeg) return false;
      return true;
    });
  }, [menuItems, activeCuisine, vegOnly]);

  function openCustomizer(item: MenuItem) {
    if (!item.isAvailable) return;
    setSelectedItem(item);
    setQty(1);
    setChosenOptions([]);
    setInstructions('');
  }

  function toggleOption(opt: string) {
    setChosenOptions((prev) =>
      prev.includes(opt) ? prev.filter((x) => x !== opt) : [...prev, opt]
    );
  }

  async function handleQuickAdd(item: MenuItem) {
    if (!item.isAvailable) return;
    setQuickAddingId(item.id);
    try {
      await onAddItem(item, 1, [], '', false);
    } catch {
      // Handled via auth prompt / toast in parent
    } finally {
      setQuickAddingId(null);
    }
  }

  async function confirmAdd() {
    if (!selectedItem) return;
    setSubmitting(true);
    try {
      await onAddItem(selectedItem, qty, chosenOptions, instructions, false);
      setSelectedItem(null);
    } catch {
      // Handled via auth prompt / toast in parent
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="pb-24">
      {/* Immersive Cover Header */}
      <div className="relative h-[300px] sm:h-[360px] w-full overflow-hidden bg-[#121413]">
        <RestaurantVisual
          restaurant={restaurant}
          aspectClass="h-full w-full"
          className="h-full w-full"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15"
        />

        <div className="absolute inset-x-0 top-0 mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-sm bg-black/40 backdrop-blur-md px-3.5 py-2 text-xs font-medium text-white hover:bg-black/60 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>All Kitchens</span>
          </button>
        </div>

        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium tracking-[0.16em] text-[#D1B379] uppercase">
                {restaurant.location}
              </p>
              <h1 className="mt-1 font-display text-4xl sm:text-5xl font-semibold tracking-tight text-white">
                {restaurant.name}
              </h1>
              <p className="mt-2 max-w-xl text-sm text-white/80">{restaurant.tagline}</p>
            </div>

            <div className="flex items-center gap-4 text-xs text-white/85 tabular-nums">
              <span className="inline-flex items-center gap-1 font-semibold">
                <Star className="h-3.5 w-3.5 fill-[#D1B379] text-[#D1B379]" aria-hidden="true" />
                {restaurant.rating.toFixed(2)} ({restaurant.reviewCount} reviews)
              </span>
              <span aria-hidden="true">·</span>
              <span>{restaurant.deliveryTimeMin} min</span>
              <span aria-hidden="true">·</span>
              <span>{formatCurrency(restaurant.deliveryFee)} delivery</span>
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Cuisine Menu Section */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 border-b border-[#141615]/10 dark:border-white/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 overflow-x-auto pb-1" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeCuisine === 'all'}
              onClick={() => setActiveCuisine('all')}
              className={`rounded-sm px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeCuisine === 'all'
                  ? 'bg-[#1B4332] text-[#F6F6F3] dark:bg-[#F2F1EC] dark:text-[#0D0F0E]'
                  : 'bg-[#141615]/[0.05] text-[#141615]/75 hover:bg-[#141615]/[0.1] dark:bg-white/[0.06] dark:text-[#F2F1EC]/75'
              }`}
            >
              All Dishes ({menuItems.length})
            </button>
            {availableTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={activeCuisine === tab}
                onClick={() => setActiveCuisine(tab)}
                className={`rounded-sm px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeCuisine === tab
                    ? 'bg-[#1B4332] text-[#F6F6F3] dark:bg-[#F2F1EC] dark:text-[#0D0F0E]'
                    : 'bg-[#141615]/[0.05] text-[#141615]/75 hover:bg-[#141615]/[0.1] dark:bg-white/[0.06] dark:text-[#F2F1EC]/75'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setVegOnly((v) => !v)}
            aria-pressed={vegOnly}
            className={`rounded-sm border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              vegOnly
                ? 'border-[#1B4332] bg-[#1B4332] text-white dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-[#0D0F0E]'
                : 'border-[#141615]/15 dark:border-white/15 text-[#141615] dark:text-[#F2F1EC]'
            }`}
          >
            Vegetarian Only
          </button>
        </div>

        {/* Dish Rows */}
        <div className="mt-8 grid grid-cols-1 gap-x-10 gap-y-0 md:grid-cols-2">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className={`flex items-start justify-between gap-6 border-b border-[#141615]/10 dark:border-white/10 py-6 ${
                !item.isAvailable ? 'opacity-55' : ''
              }`}
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs text-[#141615]/55 dark:text-[#F2F1EC]/55">
                  {item.cuisineName}
                  {' · '}
                  {item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                  {item.isBestseller ? ' · Bestseller' : ''}
                  {!item.isAvailable ? ' · Sold out' : ''}
                </p>
                <h3 className="mt-1.5 font-display text-2xl font-semibold leading-snug text-[#141615] dark:text-[#F2F1EC]">
                  {item.name}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#141615]/68 dark:text-[#F2F1EC]/68">
                  {item.description}
                </p>
                <p className="mt-3 text-xs text-[#141615]/55 dark:text-[#F2F1EC]/55 tabular-nums">
                  {item.calories} kcal · {item.prepTimeMin} min prep
                </p>
              </div>

              <div className="flex flex-col items-end gap-2 shrink-0">
                <span className="text-base font-semibold text-[#141615] dark:text-[#F2F1EC] tabular-nums">
                  {formatCurrency(item.price)}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!item.isAvailable || quickAddingId === item.id}
                    onClick={() => handleQuickAdd(item)}
                    className={`rounded-sm px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      item.isAvailable
                        ? 'bg-[#141615] text-[#F6F6F3] hover:bg-[#1B4332] dark:bg-[#F2F1EC] dark:text-[#0D0F0E] dark:hover:bg-[#D1B379]'
                        : 'bg-[#141615]/10 text-[#141615]/40 dark:bg-white/10 dark:text-white/40 cursor-not-allowed'
                    }`}
                  >
                    {!item.isAvailable
                      ? 'Sold Out'
                      : quickAddingId === item.id
                        ? 'Adding...'
                        : (qtyInBagByItemId.get(item.id) ?? 0) > 0
                          ? `Add +1 (${qtyInBagByItemId.get(item.id)})`
                          : 'Add'}
                  </button>
                  {item.isAvailable && (
                    <button
                      type="button"
                      onClick={() => openCustomizer(item)}
                      className="rounded-sm border border-[#141615]/15 dark:border-white/15 px-2.5 py-2 text-[11px] font-medium text-[#141615]/75 hover:border-[#141615]/35 dark:text-[#F2F1EC]/75 dark:hover:border-white/35 whitespace-nowrap cursor-pointer"
                    >
                      Customize
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Reviews Section */}
        <div className="mt-16 border-t border-[#141615]/10 dark:border-white/10 pt-12">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="font-display text-3xl font-semibold text-[#141615] dark:text-[#F2F1EC]">
                Diner Notes
              </h2>
              <p className="mt-1 text-sm text-[#141615]/60 dark:text-[#F2F1EC]/60 tabular-nums">
                {restaurant.rating.toFixed(2)} average across {restaurant.reviewCount} verified orders
              </p>
            </div>
          </div>

          {reviews.length === 0 ? (
            <p className="mt-6 text-sm text-[#141615]/60 dark:text-[#F2F1EC]/60">
              No reviews yet. Complete an order to leave the first rating.
            </p>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
              {reviews.slice(0, 6).map((rv) => (
                <div
                  key={rv.id}
                  className="border-t border-[#141615]/10 dark:border-white/10 pt-4"
                >
                  <div className="flex items-center justify-between text-xs text-[#141615]/60 dark:text-[#F2F1EC]/60">
                    <span className="font-medium text-[#141615] dark:text-[#F2F1EC]">
                      {rv.customerName}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Star className="h-3 w-3 fill-[#B89352] text-[#B89352]" aria-hidden="true" />
                      {rv.rating.toFixed(1)}
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#141615]/78 dark:text-[#F2F1EC]/78">
                    {rv.comment || 'Wonderful dining experience.'}
                  </p>
                  <p className="mt-2 text-[11px] text-[#141615]/45 dark:text-[#F2F1EC]/45 tabular-nums">
                    {formatOrderDate(rv.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Floating Glassmorphic Cart Pill */}
      <AnimatePresence>
        {cart && cart.itemCount > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-5 inset-x-0 z-30 flex justify-center px-4 pointer-events-none"
          >
            <button
              type="button"
              onClick={onOpenCart}
              className="pointer-events-auto flex items-center gap-6 rounded-sm border border-white/15 bg-[#141615]/92 dark:bg-[#F2F1EC]/95 backdrop-blur-md px-5 py-3 text-sm font-medium text-[#F6F6F3] dark:text-[#0D0F0E] shadow-2xl hover:scale-[1.01] transition-transform cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 tabular-nums">
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                {cart.itemCount} {cart.itemCount === 1 ? 'dish' : 'dishes'}
              </span>
              <span className="opacity-40" aria-hidden="true">|</span>
              <span className="tabular-nums font-semibold">
                {formatCurrency(cart.subtotal)} · View Bag
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Item Customization Modal */}
      <AnimatePresence>
        {selectedItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedItem(null)}
              className="absolute inset-0 bg-black/55 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-lg rounded-sm border border-[#141615]/12 dark:border-white/12 bg-[#F6F6F3] dark:bg-[#151816] p-6 sm:p-8 shadow-2xl"
              role="dialog"
              aria-modal="true"
              aria-labelledby="customizer-title"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-[#141615]/55 dark:text-[#F2F1EC]/55">
                    {selectedItem.cuisineName} · {selectedItem.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                  </p>
                  <h2 id="customizer-title" className="mt-1 font-display text-3xl font-semibold text-[#141615] dark:text-[#F2F1EC]">
                    {selectedItem.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  aria-label="Close customization dialog"
                  className="p-1.5 text-[#141615]/55 hover:text-[#141615] dark:text-[#F2F1EC]/55 dark:hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#141615]/75 dark:text-[#F2F1EC]/75">
                {selectedItem.description}
              </p>

              {selectedItem.customizationOptions.length > 0 && (
                <div className="mt-6">
                  <p className="text-xs font-semibold text-[#141615] dark:text-[#F2F1EC]">
                    Preferences
                  </p>
                  <div className="mt-3 space-y-2">
                    {selectedItem.customizationOptions.map((opt) => {
                      const checked = chosenOptions.includes(opt);
                      return (
                        <label
                          key={opt}
                          className="flex items-center justify-between gap-3 border-b border-[#141615]/8 dark:border-white/8 py-2.5 text-sm cursor-pointer"
                        >
                          <span className="text-[#141615]/85 dark:text-[#F2F1EC]/85">{opt}</span>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleOption(opt)}
                            className="h-4 w-4 accent-[#1B4332] dark:accent-[#C6A15B]"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="mt-6">
                <label
                  htmlFor="dish-notes"
                  className="block text-xs font-semibold text-[#141615] dark:text-[#F2F1EC]"
                >
                  Kitchen Note (optional)
                </label>
                <input
                  id="dish-notes"
                  type="text"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  maxLength={200}
                  placeholder="Allergies, dressing on side, or spice preference"
                  className="mt-2 w-full rounded-sm border border-[#141615]/15 dark:border-white/15 bg-white dark:bg-[#0D0F0E] px-3.5 py-2.5 text-sm text-[#141615] dark:text-[#F2F1EC] focus:border-[#1B4332] dark:focus:border-[#C6A15B] focus:outline-none"
                />
              </div>

              <div className="mt-8 flex items-center justify-between gap-4">
                <div className="inline-flex items-center gap-3 rounded-sm border border-[#141615]/15 dark:border-white/15 px-2 py-1.5">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="p-1 text-[#141615] dark:text-[#F2F1EC] cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-6 text-center text-sm font-semibold tabular-nums text-[#141615] dark:text-[#F2F1EC]">
                    {qty}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQty((q) => Math.min(25, q + 1))}
                    className="p-1 text-[#141615] dark:text-[#F2F1EC] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => confirmAdd()}
                  className="flex-1 rounded-sm bg-[#1B4332] dark:bg-[#F2F1EC] px-5 py-3 text-sm font-semibold text-[#F6F6F3] dark:text-[#0D0F0E] hover:opacity-90 transition-opacity tabular-nums cursor-pointer"
                >
                  {submitting
                    ? 'Adding...'
                    : `Add to Bag · ${formatCurrency(selectedItem.price * qty)}`}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
