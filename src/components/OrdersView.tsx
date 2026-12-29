import { AnimatePresence, motion } from 'framer-motion';
import { Check, RotateCcw, Star, X } from 'lucide-react';
import { useState } from 'react';
import type { Order, OrderStatus } from '../types';
import {
  formatCurrency,
  formatOrderDate,
  formatPaymentLabel,
  formatStatusLabel,
} from '../lib/format';

interface OrdersViewProps {
  orders: Order[];
  loading: boolean;
  onReorder: (orderId: number) => Promise<void>;
  onSubmitReview: (orderId: number, rating: number, comment: string) => Promise<void>;
  onBrowseKitchens: () => void;
}

const TRACK_STEPS: Array<{ status: OrderStatus; label: string }> = [
  { status: 'PLACED', label: 'Placed' },
  { status: 'PREPARING', label: 'Preparing' },
  { status: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { status: 'DELIVERED', label: 'Delivered' },
];

export function OrdersView({
  orders,
  loading,
  onReorder,
  onSubmitReview,
  onBrowseKitchens,
}: OrdersViewProps) {
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [savingReview, setSavingReview] = useState(false);
  const [reorderingId, setReorderingId] = useState<number | null>(null);
  const [error, setError] = useState('');

  const activeOrders = orders.filter(
    (o) => o.status === 'PLACED' || o.status === 'PREPARING' || o.status === 'OUT_FOR_DELIVERY'
  );
  const pastOrders = orders.filter(
    (o) => o.status === 'DELIVERED' || o.status === 'CANCELLED'
  );

  async function handleReorder(orderId: number) {
    setReorderingId(orderId);
    try {
      await onReorder(orderId);
    } finally {
      setReorderingId(null);
    }
  }

  async function handleSaveReview(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewOrder) return;
    setSavingReview(true);
    setError('');
    try {
      await onSubmitReview(reviewOrder.id, rating, comment);
      setReviewOrder(null);
      setComment('');
      setRating(5);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save review.');
    } finally {
      setSavingReview(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-14">
      <div>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#141615] dark:text-[#F2F1EC]">
          Your Orders
        </h1>
        <p className="mt-2 text-sm text-[#141615]/60 dark:text-[#F2F1EC]/60">
          Track live kitchen progress, reorder past favorites in one click, or leave verified diner notes.
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse bg-[#141615]/8 dark:bg-white/8" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="border border-[#141615]/10 dark:border-white/10 py-16 text-center">
          <p className="font-display text-2xl text-[#141615] dark:text-[#F2F1EC]">
            No orders placed yet
          </p>
          <p className="mt-2 text-sm text-[#141615]/60 dark:text-[#F2F1EC]/60">
            Browse our partner kitchens to begin your first order.
          </p>
          <button
            type="button"
            onClick={onBrowseKitchens}
            className="mt-6 rounded-sm bg-[#1B4332] dark:bg-[#F2F1EC] px-5 py-2.5 text-xs font-semibold text-white dark:text-[#0D0F0E] cursor-pointer"
          >
            Discover Kitchens
          </button>
        </div>
      ) : (
        <>
          {/* Live Order Tracker */}
          {activeOrders.length > 0 && (
            <section className="space-y-6">
              <h2 className="font-display text-2xl font-semibold text-[#141615] dark:text-[#F2F1EC]">
                In Progress
              </h2>

              {activeOrders.map((order) => {
                const currentIdx = TRACK_STEPS.findIndex((s) => s.status === order.status);
                const progressPct = ((currentIdx + 0.5) / TRACK_STEPS.length) * 100;

                return (
                  <div
                    key={order.id}
                    className="rounded-sm border border-[#141615]/12 dark:border-white/12 bg-white dark:bg-[#151816] p-6 sm:p-8"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="font-mono text-xs text-[#1B4332] dark:text-[#D1B379] tabular-nums">
                          {order.orderNumber}
                        </p>
                        <h3 className="mt-1 font-display text-3xl font-semibold text-[#141615] dark:text-[#F2F1EC]">
                          {order.restaurantName}
                        </h3>
                        <p className="mt-1 text-xs text-[#141615]/60 dark:text-[#F2F1EC]/60">
                          {order.addressSummary}
                        </p>
                      </div>
                      <div className="text-left sm:text-right">
                        <p className="text-sm font-semibold text-[#141615] dark:text-[#F2F1EC]">
                          {formatStatusLabel(order.status)}
                        </p>
                        <p className="mt-0.5 text-xs text-[#141615]/60 dark:text-[#F2F1EC]/60 tabular-nums">
                          {formatCurrency(order.totalAmount)} · {formatPaymentLabel(order.paymentMethod)}
                        </p>
                      </div>
                    </div>

                    {/* Step-by-step animated tracker */}
                    <div className="mt-8">
                      <div className="relative h-[2px] w-full bg-[#141615]/12 dark:bg-white/12">
                        <motion.div
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: Math.max(0.12, Math.min(1, progressPct / 100)) }}
                          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                          style={{ transformOrigin: 'left' }}
                          className="h-full bg-[#1B4332] dark:bg-[#C6A15B]"
                        />
                      </div>

                      <div className="mt-4 grid grid-cols-4 gap-2">
                        {TRACK_STEPS.map((step, idx) => {
                          const completed = idx < currentIdx;
                          const active = idx === currentIdx;
                          return (
                            <div key={step.status} className="space-y-1">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`flex h-5 w-5 items-center justify-center rounded-full border text-[10px] ${
                                    completed || active
                                      ? 'border-[#1B4332] bg-[#1B4332] text-white dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-[#0D0F0E]'
                                      : 'border-[#141615]/20 dark:border-white/20 text-[#141615]/40 dark:text-white/40'
                                  }`}
                                >
                                  {completed ? <Check className="h-3 w-3" /> : idx + 1}
                                </span>
                                <span
                                  className={`text-xs ${
                                    active
                                      ? 'font-semibold text-[#141615] dark:text-[#F2F1EC]'
                                      : completed
                                        ? 'text-[#141615]/80 dark:text-[#F2F1EC]/80'
                                        : 'text-[#141615]/45 dark:text-[#F2F1EC]/45'
                                  }`}
                                >
                                  {step.label}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-6 border-t border-[#141615]/8 dark:border-white/8 pt-4 text-xs text-[#141615]/70 dark:text-[#F2F1EC]/70">
                      {order.items
                        .map((i) => `${i.quantity}× ${i.itemNameSnapshot}`)
                        .join(' · ')}
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {/* Past Orders */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#141615] dark:text-[#F2F1EC]">
              Order History
            </h2>

            <div className="divide-y divide-[#141615]/10 dark:divide-white/10 border-t border-b border-[#141615]/10 dark:border-white/10">
              {pastOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex flex-col gap-5 py-6 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <p className="text-xs text-[#141615]/55 dark:text-[#F2F1EC]/55 tabular-nums">
                      <span className="font-mono">{order.orderNumber}</span>
                      {' · '}
                      {formatOrderDate(order.createdAt)}
                      {' · '}
                      {formatStatusLabel(order.status)}
                    </p>
                    <h3 className="font-display text-2xl font-semibold text-[#141615] dark:text-[#F2F1EC]">
                      {order.restaurantName}
                    </h3>
                    <p className="text-xs text-[#141615]/70 dark:text-[#F2F1EC]/70">
                      {order.items
                        .map((i) => `${i.quantity}× ${i.itemNameSnapshot} (${formatCurrency(i.unitPriceSnapshot)})`)
                        .join(' · ')}
                    </p>
                    {order.review && (
                      <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#1B4332] dark:text-[#D1B379]">
                        <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        <span className="font-semibold tabular-nums">{order.review.rating}/5</span>
                        <span className="text-[#141615]/60 dark:text-[#F2F1EC]/60">
                          — “{order.review.comment}”
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end shrink-0">
                    <span className="text-base font-semibold text-[#141615] dark:text-[#F2F1EC] tabular-nums">
                      {formatCurrency(order.totalAmount)}
                    </span>
                    <div className="flex items-center gap-2">
                      {order.status === 'DELIVERED' && !order.review && (
                        <button
                          type="button"
                          onClick={() => {
                            setReviewOrder(order);
                            setRating(5);
                            setComment('');
                            setError('');
                          }}
                          className="rounded-sm border border-[#141615]/15 dark:border-white/15 px-3.5 py-2 text-xs font-medium text-[#141615] dark:text-[#F2F1EC] hover:border-[#1B4332] dark:hover:border-[#C6A15B] cursor-pointer whitespace-nowrap"
                        >
                          Rate Order
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={reorderingId === order.id}
                        onClick={() => handleReorder(order.id)}
                        className="inline-flex items-center gap-1.5 rounded-sm bg-[#141615] dark:bg-[#F2F1EC] px-3.5 py-2 text-xs font-semibold text-white dark:text-[#0D0F0E] hover:bg-[#1B4332] dark:hover:bg-[#D1B379] cursor-pointer whitespace-nowrap"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        <span>{reorderingId === order.id ? 'Adding...' : 'Reorder'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* Rating & Review Modal */}
      <AnimatePresence>
        {reviewOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              onClick={() => setReviewOrder(null)}
              className="absolute inset-0 bg-black/55 backdrop-blur-sm"
            />
            <motion.form
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              onSubmit={handleSaveReview}
              className="relative z-10 w-full max-w-md rounded-sm border border-[#141615]/12 dark:border-white/12 bg-[#F6F6F3] dark:bg-[#151816] p-6 sm:p-8 shadow-2xl"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-mono text-xs text-[#141615]/50 dark:text-[#F2F1EC]/50">
                    {reviewOrder.orderNumber}
                  </p>
                  <h3 className="mt-1 font-display text-3xl font-semibold text-[#141615] dark:text-[#F2F1EC]">
                    Rate {reviewOrder.restaurantName}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setReviewOrder(null)}
                  className="p-1 text-[#141615]/55 hover:text-[#141615] dark:text-[#F2F1EC]/55 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-6 flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`Rate ${star} stars`}
                    onClick={() => setRating(star)}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`h-7 w-7 transition-colors ${
                        star <= rating
                          ? 'fill-[#B89352] text-[#B89352]'
                          : 'text-[#141615]/20 dark:text-white/20'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 text-sm font-semibold tabular-nums text-[#141615] dark:text-[#F2F1EC]">
                  {rating}.0 / 5.0
                </span>
              </div>

              <div className="mt-5">
                <label
                  htmlFor="review-comment"
                  className="block text-xs font-semibold text-[#141615] dark:text-[#F2F1EC]"
                >
                  Your impression
                </label>
                <textarea
                  id="review-comment"
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share how the dishes arrived and tasted..."
                  className="mt-2 w-full rounded-sm border border-[#141615]/15 dark:border-white/15 bg-white dark:bg-[#0D0F0E] px-3.5 py-2.5 text-sm text-[#141615] dark:text-[#F2F1EC]"
                />
              </div>

              {error && (
                <p className="mt-3 text-xs text-red-700 dark:text-red-400">{error}</p>
              )}

              <button
                type="submit"
                disabled={savingReview}
                className="mt-6 w-full rounded-sm bg-[#1B4332] dark:bg-[#F2F1EC] py-3 text-sm font-semibold text-white dark:text-[#0D0F0E] cursor-pointer"
              >
                {savingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
