import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Address, Cart, PaymentMethod } from '../types';
import { formatCurrency, formatPaymentLabel } from '../lib/format';

interface CartDrawerProps {
  open: boolean;
  cart: Cart | null;
  addresses: Address[];
  onClose: () => void;
  onUpdateQty: (cartItemId: number, quantity: number) => Promise<void>;
  onClearCart: () => Promise<void>;
  onAddAddress: (payload: {
    label: string;
    line1: string;
    city: string;
    postalCode: string;
  }) => Promise<Address>;
  onCheckout: (payload: {
    addressId: number;
    paymentMethod: PaymentMethod;
    deliveryNotes: string;
  }) => Promise<void>;
}

const PAYMENT_OPTIONS: PaymentMethod[] = ['CARD', 'UPI', 'WALLET', 'COD'];

export function CartDrawer({
  open,
  cart,
  addresses,
  onClose,
  onUpdateQty,
  onClearCart,
  onAddAddress,
  onCheckout,
}: CartDrawerProps) {
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CARD');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [addingAddress, setAddingAddress] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newLine1, setNewLine1] = useState('');
  const [newCity, setNewCity] = useState('Bengaluru');
  const [newPostal, setNewPostal] = useState('');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (addresses.length > 0 && !addresses.some((a) => a.id === selectedAddressId)) {
      const def = addresses.find((a) => a.isDefault) ?? addresses[0];
      setSelectedAddressId(def.id);
    }
  }, [addresses, selectedAddressId]);

  async function handleSaveAddress(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const saved = await onAddAddress({
        label: newLabel,
        line1: newLine1,
        city: newCity,
        postalCode: newPostal,
      });
      setSelectedAddressId(saved.id);
      setAddingAddress(false);
      setNewLabel('');
      setNewLine1('');
      setNewPostal('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save address.');
    }
  }

  async function handlePlaceOrder() {
    if (!selectedAddressId) {
      setError('Please select or add a delivery address.');
      return;
    }
    setError('');
    setPlacing(true);
    try {
      await onCheckout({ addressId: selectedAddressId, paymentMethod, deliveryNotes });
      setDeliveryNotes('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete order.');
    } finally {
      setPlacing(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#141615]/10 dark:border-white/10 bg-[#F6F6F3] dark:bg-[#121514] shadow-2xl"
            aria-label="Order bag and checkout"
          >
            <div className="flex items-center justify-between border-b border-[#141615]/10 dark:border-white/10 px-6 py-5">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#141615] dark:text-[#F2F1EC]">
                  Your Bag
                </h2>
                {cart?.restaurant ? (
                  <p className="text-xs text-[#141615]/60 dark:text-[#F2F1EC]/60">
                    From {cart.restaurant.name} · {cart.restaurant.deliveryTimeMin} min
                  </p>
                ) : cart && (cart.kitchenCount ?? 0) > 1 ? (
                  <p className="text-xs text-[#141615]/60 dark:text-[#F2F1EC]/60">
                    {cart.itemCount} items from {cart.kitchenCount} kitchens
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close bag"
                className="p-1.5 text-[#141615]/55 hover:text-[#141615] dark:text-[#F2F1EC]/55 dark:hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {!cart || cart.items.length === 0 ? (
                <div className="py-20 text-center">
                  <p className="font-display text-2xl text-[#141615] dark:text-[#F2F1EC]">
                    Your bag is empty
                  </p>
                  <p className="mt-2 text-sm text-[#141615]/60 dark:text-[#F2F1EC]/60">
                    Explore any kitchen menu to add seasonal dishes.
                  </p>
                </div>
              ) : (
                <>
                  {/* Line Items */}
                  <div className="divide-y divide-[#141615]/10 dark:divide-white/10">
                    {cart.items.map((item) => (
                      <div key={item.id} className="flex items-start justify-between gap-4 py-4">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[#141615] dark:text-[#F2F1EC]">
                            {item.menuItem.name}
                          </p>
                          {item.restaurantName && (
                            <p className="mt-0.5 text-[11px] text-[#1B4332] dark:text-[#D1B379]">
                              {item.restaurantName}
                            </p>
                          )}
                          {item.customizations.length > 0 && (
                            <p className="mt-0.5 text-xs text-[#141615]/55 dark:text-[#F2F1EC]/55">
                              {item.customizations.join(' · ')}
                            </p>
                          )}
                          {item.specialInstructions && (
                            <p className="mt-0.5 text-xs italic text-[#141615]/55 dark:text-[#F2F1EC]/55">
                              “{item.specialInstructions}”
                            </p>
                          )}
                          <p className="mt-1.5 text-xs text-[#141615]/70 dark:text-[#F2F1EC]/70 tabular-nums">
                            {formatCurrency(item.menuItem.price * item.quantity)}
                          </p>
                        </div>

                        <div className="inline-flex items-center gap-2 rounded-sm border border-[#141615]/12 dark:border-white/12 px-1.5 py-1">
                          <button
                            type="button"
                            aria-label="Decrease item quantity"
                            onClick={() => onUpdateQty(item.id, item.quantity - 1)}
                            className="p-1 text-[#141615] dark:text-[#F2F1EC] cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-5 text-center text-xs font-semibold tabular-nums text-[#141615] dark:text-[#F2F1EC]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase item quantity"
                            onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                            className="p-1 text-[#141615] dark:text-[#F2F1EC] cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={onClearCart}
                    className="inline-flex items-center gap-1.5 text-xs text-[#141615]/55 hover:text-red-700 dark:text-[#F2F1EC]/55 dark:hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Clear Bag</span>
                  </button>

                  {/* Delivery Address Selector */}
                  <div className="border-t border-[#141615]/10 dark:border-white/10 pt-5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-[#141615] dark:text-[#F2F1EC]">
                        Delivery Address
                      </p>
                      <button
                        type="button"
                        onClick={() => setAddingAddress((v) => !v)}
                        className="text-xs font-medium text-[#1B4332] dark:text-[#D1B379] cursor-pointer"
                      >
                        {addingAddress ? 'Cancel' : '+ Add Address'}
                      </button>
                    </div>

                    {addingAddress ? (
                      <form onSubmit={handleSaveAddress} className="mt-3 space-y-2.5">
                        <input
                          required
                          placeholder="Label (e.g., Studio, Home)"
                          value={newLabel}
                          onChange={(e) => setNewLabel(e.target.value)}
                          className="w-full rounded-sm border border-[#141615]/15 dark:border-white/15 bg-white dark:bg-[#0D0F0E] px-3 py-2 text-xs text-[#141615] dark:text-[#F2F1EC]"
                        />
                        <input
                          required
                          placeholder="Street address"
                          value={newLine1}
                          onChange={(e) => setNewLine1(e.target.value)}
                          className="w-full rounded-sm border border-[#141615]/15 dark:border-white/15 bg-white dark:bg-[#0D0F0E] px-3 py-2 text-xs text-[#141615] dark:text-[#F2F1EC]"
                        />
                        <div className="grid grid-cols-2 gap-2.5">
                          <input
                            required
                            placeholder="City"
                            value={newCity}
                            onChange={(e) => setNewCity(e.target.value)}
                            className="w-full rounded-sm border border-[#141615]/15 dark:border-white/15 bg-white dark:bg-[#0D0F0E] px-3 py-2 text-xs text-[#141615] dark:text-[#F2F1EC]"
                          />
                          <input
                            required
                            placeholder="Postal Code"
                            value={newPostal}
                            onChange={(e) => setNewPostal(e.target.value)}
                            className="w-full rounded-sm border border-[#141615]/15 dark:border-white/15 bg-white dark:bg-[#0D0F0E] px-3 py-2 text-xs text-[#141615] dark:text-[#F2F1EC]"
                          />
                        </div>
                        <button
                          type="submit"
                          className="w-full rounded-sm bg-[#141615] dark:bg-[#F2F1EC] py-2 text-xs font-semibold text-white dark:text-[#0D0F0E] cursor-pointer"
                        >
                          Save Address
                        </button>
                      </form>
                    ) : (
                      <div className="mt-3 space-y-2">
                        {addresses.map((addr) => {
                          const selected = addr.id === selectedAddressId;
                          return (
                            <button
                              key={addr.id}
                              type="button"
                              onClick={() => setSelectedAddressId(addr.id)}
                              className={`w-full rounded-sm border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                                selected
                                  ? 'border-[#1B4332] bg-[#1B4332]/[0.06] dark:border-[#C6A15B] dark:bg-[#C6A15B]/10'
                                  : 'border-[#141615]/12 dark:border-white/12 hover:border-[#141615]/30'
                              }`}
                            >
                              <p className="text-xs font-semibold text-[#141615] dark:text-[#F2F1EC]">
                                {addr.label}
                              </p>
                              <p className="mt-0.5 text-xs text-[#141615]/60 dark:text-[#F2F1EC]/60">
                                {addr.line1}, {addr.city} {addr.postalCode}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Payment Method */}
                  <div className="border-t border-[#141615]/10 dark:border-white/10 pt-5">
                    <p className="text-xs font-semibold text-[#141615] dark:text-[#F2F1EC]">
                      Payment Method
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {PAYMENT_OPTIONS.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setPaymentMethod(m)}
                          className={`rounded-sm border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                            paymentMethod === m
                              ? 'border-[#1B4332] bg-[#1B4332] text-white dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-[#0D0F0E]'
                              : 'border-[#141615]/12 dark:border-white/12 text-[#141615]/75 dark:text-[#F2F1EC]/75'
                          }`}
                        >
                          {formatPaymentLabel(m)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-notes"
                      className="block text-xs font-semibold text-[#141615] dark:text-[#F2F1EC]"
                    >
                      Delivery Instructions
                    </label>
                    <input
                      id="checkout-notes"
                      type="text"
                      value={deliveryNotes}
                      onChange={(e) => setDeliveryNotes(e.target.value)}
                      placeholder="Gate code, concierge drop-off, or ring chime"
                      className="mt-2 w-full rounded-sm border border-[#141615]/15 dark:border-white/15 bg-white dark:bg-[#0D0F0E] px-3 py-2 text-xs text-[#141615] dark:text-[#F2F1EC]"
                    />
                  </div>
                </>
              )}

              {error && (
                <p className="rounded-sm border border-red-600/30 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                  {error}
                </p>
              )}
            </div>

            {cart && cart.items.length > 0 && (
              <div className="border-t border-[#141615]/10 dark:border-white/10 px-6 py-5 space-y-3 bg-white/70 dark:bg-[#0D0F0E]/60">
                <div className="space-y-1.5 text-xs tabular-nums text-[#141615]/70 dark:text-[#F2F1EC]/70">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatCurrency(cart.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Delivery fee</span>
                    <span>
                      {cart.deliveryFee === 0 ? 'Free' : formatCurrency(cart.deliveryFee)}
                    </span>
                  </div>
                  {cart.subtotal > 0 && cart.subtotal < 499 && (
                    <p className="text-[11px] text-[#1B4332] dark:text-[#D1B379]">
                      Add {formatCurrency(499 - cart.subtotal)} more for free delivery
                    </p>
                  )}
                  <div className="flex justify-between">
                    <span>GST (5%)</span>
                    <span>{formatCurrency(cart.taxAmount)}</span>
                  </div>
                  <div className="flex justify-between border-t border-[#141615]/10 dark:border-white/10 pt-2 text-sm font-semibold text-[#141615] dark:text-[#F2F1EC]">
                    <span>Total</span>
                    <span>{formatCurrency(cart.totalAmount)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={placing}
                  onClick={handlePlaceOrder}
                  className="w-full rounded-sm bg-[#1B4332] dark:bg-[#F2F1EC] py-3.5 text-sm font-semibold text-[#F6F6F3] dark:text-[#0D0F0E] hover:opacity-90 transition-opacity cursor-pointer"
                >
                  {placing ? 'Confirming Order...' : `Place Order · ${formatCurrency(cart.totalAmount)}`}
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
