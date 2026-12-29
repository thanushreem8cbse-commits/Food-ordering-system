import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Plus, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Cuisine, MenuItem, Order, OrderStatus, Restaurant, User } from '../types';
import { formatCurrency, formatOrderDate } from '../lib/format';
import { AuthPanel, type LoginPortal } from './AuthModal';

interface KitchenViewProps {
  user: User | null;
  orders: Order[];
  menuItems: Array<MenuItem & { restaurantName: string }>;
  restaurants: Restaurant[];
  cuisines: Cuisine[];
  loading: boolean;
  onAuthenticated: (user: User, portal: LoginPortal) => Promise<void> | void;
  onAdvanceOrder: (orderId: number, status: OrderStatus) => Promise<void>;
  onToggleAvailability: (itemId: number, isAvailable: boolean) => Promise<void>;
  onSaveDish: (payload: {
    id?: number;
    restaurantId: number;
    cuisineId: number;
    name: string;
    description: string;
    price: number;
    isVeg: boolean;
    isAvailable: boolean;
    isBestseller: boolean;
    calories?: number;
    prepTimeMin?: number;
  }) => Promise<void>;
}

const KANBAN_COLUMNS: Array<{
  status: OrderStatus;
  title: string;
  next?: OrderStatus;
  actionLabel?: string;
}> = [
  { status: 'PLACED', title: 'Placed', next: 'PREPARING', actionLabel: 'Accept & Prepare' },
  { status: 'PREPARING', title: 'Preparing', next: 'OUT_FOR_DELIVERY', actionLabel: 'Dispatch' },
  { status: 'OUT_FOR_DELIVERY', title: 'Out for Delivery', next: 'DELIVERED', actionLabel: 'Complete' },
  { status: 'DELIVERED', title: 'Delivered' },
];

export function KitchenView({
  user,
  orders,
  menuItems,
  restaurants,
  cuisines,
  loading,
  onAuthenticated,
  onAdvanceOrder,
  onToggleAvailability,
  onSaveDish,
}: KitchenViewProps) {
  const [tab, setTab] = useState<'kanban' | 'inventory'>('kanban');
  const [busyOrderId, setBusyOrderId] = useState<number | null>(null);
  const [busyItemId, setBusyItemId] = useState<number | null>(null);
  const [filterRestId, setFilterRestId] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MenuItem | null>(null);

  const [formRestId, setFormRestId] = useState<number>(restaurants[0]?.id ?? 1);
  const [formCuisineId, setFormCuisineId] = useState<number>(cuisines[0]?.id ?? 1);
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formPrice, setFormPrice] = useState('180');
  const [formVeg, setFormVeg] = useState(true);
  const [formBestseller, setFormBestseller] = useState(false);
  const [formCalories, setFormCalories] = useState('480');
  const [formError, setFormError] = useState('');
  const [savingDish, setSavingDish] = useState(false);

  const filteredMenu = useMemo(() => {
    if (filterRestId === 'all') return menuItems;
    return menuItems.filter((m) => String(m.restaurantId) === filterRestId);
  }, [menuItems, filterRestId]);

  if (!user) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <AuthPanel
          key="staff-kitchen"
          initialPortal="staff"
          standalone
          onAuthenticated={onAuthenticated}
        />
      </div>
    );
  }

  if (user.role === 'CUSTOMER') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="font-display text-4xl font-semibold text-[#141615] dark:text-[#F2F1EC]">
          Staff Access Required
        </h1>
        <p className="mt-3 text-sm text-[#141615]/65 dark:text-[#F2F1EC]/65">
          You are currently signed in as {user.email} (Customer). Kitchen dispatch and inventory controls are restricted to Staff and Admin accounts.
        </p>
      </div>
    );
  }

  const isScopedStaff = user.role === 'STAFF' && typeof user.restaurantId === 'number';
  const assignedRestaurant = isScopedStaff
    ? restaurants.find((r) => r.id === user.restaurantId)
    : undefined;

  function openNewDish() {
    setEditing(null);
    const defaultRest = assignedRestaurant ?? restaurants[0];
    setFormRestId(defaultRest?.id ?? 1);
    setFormCuisineId(defaultRest?.cuisines[0]?.id ?? cuisines[0]?.id ?? 1);
    setFormName('');
    setFormDesc('');
    setFormPrice('180');
    setFormVeg(true);
    setFormBestseller(false);
    setFormCalories('480');
    setFormError('');
    setModalOpen(true);
  }

  function openEditDish(item: MenuItem) {
    setEditing(item);
    setFormRestId(item.restaurantId);
    setFormCuisineId(item.cuisineId);
    setFormName(item.name);
    setFormDesc(item.description);
    setFormPrice(String(item.price));
    setFormVeg(item.isVeg);
    setFormBestseller(item.isBestseller);
    setFormCalories(String(item.calories));
    setFormError('');
    setModalOpen(true);
  }

  async function handleAdvance(orderId: number, status: OrderStatus) {
    setBusyOrderId(orderId);
    try {
      await onAdvanceOrder(orderId, status);
    } finally {
      setBusyOrderId(null);
    }
  }

  async function handleToggle(itemId: number, next: boolean) {
    setBusyItemId(itemId);
    try {
      await onToggleAvailability(itemId, next);
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleSubmitDish(e: React.FormEvent) {
    e.preventDefault();
    setSavingDish(true);
    setFormError('');
    try {
      await onSaveDish({
        id: editing?.id,
        restaurantId: formRestId,
        cuisineId: formCuisineId,
        name: formName,
        description: formDesc,
        price: Number(formPrice),
        isVeg: formVeg,
        isAvailable: editing?.isAvailable ?? true,
        isBestseller: formBestseller,
        calories: Number(formCalories),
      });
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save dish.');
    } finally {
      setSavingDish(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div className="flex flex-col gap-4 border-b border-[#141615]/10 dark:border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#141615] dark:text-[#F2F1EC]">
            {isScopedStaff ? (user.restaurantName ?? 'Kitchen Dashboard') : 'Kitchen & Inventory'}
          </h1>
          <p className="mt-1.5 text-sm text-[#141615]/60 dark:text-[#F2F1EC]/60">
            {isScopedStaff
              ? 'Manage incoming orders, mark stock availability, and edit dishes for your kitchen.'
              : 'Advance orders across all kitchens and manage menu inventory.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex rounded-sm border border-[#141615]/12 dark:border-white/12 p-1">
            <button
              type="button"
              onClick={() => setTab('kanban')}
              className={`rounded-sm px-3.5 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                tab === 'kanban'
                  ? 'bg-[#141615] text-white dark:bg-[#F2F1EC] dark:text-[#0D0F0E]'
                  : 'text-[#141615]/65 dark:text-[#F2F1EC]/65'
              }`}
            >
              Order Board
            </button>
            <button
              type="button"
              onClick={() => setTab('inventory')}
              className={`rounded-sm px-3.5 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                tab === 'inventory'
                  ? 'bg-[#141615] text-white dark:bg-[#F2F1EC] dark:text-[#0D0F0E]'
                  : 'text-[#141615]/65 dark:text-[#F2F1EC]/65'
              }`}
            >
              Menu Inventory ({menuItems.length})
            </button>
          </div>

          {tab === 'inventory' && (
            <button
              type="button"
              onClick={openNewDish}
              className="inline-flex items-center gap-1.5 rounded-sm bg-[#1B4332] dark:bg-[#F2F1EC] px-4 py-2 text-xs font-semibold text-white dark:text-[#0D0F0E] cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Dish</span>
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-64 animate-pulse bg-[#141615]/8 dark:bg-white/8" />
          ))}
        </div>
      ) : tab === 'kanban' ? (
        orders.length === 0 ? (
          <div className="py-24 text-center border-t border-[#141615]/8 dark:border-white/8">
            <p className="font-display text-3xl text-[#141615] dark:text-[#F2F1EC]">
              No orders yet
            </p>
            <p className="mt-2 text-sm text-[#141615]/55 dark:text-[#F2F1EC]/55">
              Orders placed by customers for{' '}
              {isScopedStaff ? user.restaurantName : 'your kitchens'} will appear here live.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
            {KANBAN_COLUMNS.filter((col) =>
              orders.some((o) => o.status === col.status)
            ).map((col) => {
              const colOrders = orders
                .filter((o) => o.status === col.status)
                .slice(0, col.status === 'DELIVERED' ? 6 : 20);
              return (
                <div key={col.status} className="space-y-4">
                  <div className="flex items-center justify-between border-b border-[#141615]/15 dark:border-white/15 pb-2.5">
                    <h2 className="text-xs font-semibold tracking-wide text-[#141615] dark:text-[#F2F1EC] uppercase">
                      {col.title}
                    </h2>
                    <span className="font-mono text-xs text-[#141615]/55 dark:text-[#F2F1EC]/55 tabular-nums">
                      {orders.filter((o) => o.status === col.status).length}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {colOrders.map((o) => (
                      <div
                        key={o.id}
                        className="rounded-sm border border-[#141615]/10 dark:border-white/10 bg-white dark:bg-[#151816] p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-mono text-[11px] text-[#1B4332] dark:text-[#D1B379]">
                              {o.orderNumber}
                            </p>
                            <p className="mt-0.5 text-sm font-semibold text-[#141615] dark:text-[#F2F1EC]">
                              {o.restaurantName}
                            </p>
                          </div>
                          <span className="text-xs font-semibold tabular-nums text-[#141615] dark:text-[#F2F1EC]">
                            {formatCurrency(o.totalAmount)}
                          </span>
                        </div>

                        <p className="text-xs text-[#141615]/68 dark:text-[#F2F1EC]/68">
                          {o.items.map((i) => `${i.quantity}× ${i.itemNameSnapshot}`).join(', ')}
                        </p>

                        <p className="text-[11px] text-[#141615]/50 dark:text-[#F2F1EC]/50 tabular-nums">
                          {o.customerName} · {formatOrderDate(o.createdAt)}
                        </p>

                        {col.next && col.actionLabel && (
                          <button
                            type="button"
                            disabled={busyOrderId === o.id}
                            onClick={() => handleAdvance(o.id, col.next!)}
                            className="w-full inline-flex items-center justify-center gap-1.5 rounded-sm bg-[#141615] dark:bg-[#F2F1EC] py-2 text-xs font-semibold text-white dark:text-[#0D0F0E] hover:bg-[#1B4332] dark:hover:bg-[#D1B379] transition-colors cursor-pointer"
                          >
                            <span>{busyOrderId === o.id ? 'Updating...' : col.actionLabel}</span>
                            <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="space-y-6">
          {!isScopedStaff && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setFilterRestId('all')}
                className={`rounded-sm px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  filterRestId === 'all'
                    ? 'bg-[#1B4332] text-white dark:bg-[#F2F1EC] dark:text-[#0D0F0E]'
                    : 'bg-[#141615]/[0.05] text-[#141615]/75 dark:bg-white/[0.06] dark:text-[#F2F1EC]/75'
                }`}
              >
                All Kitchens
              </button>
              {restaurants.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setFilterRestId(String(r.id))}
                  className={`rounded-sm px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                    filterRestId === String(r.id)
                      ? 'bg-[#1B4332] text-white dark:bg-[#F2F1EC] dark:text-[#0D0F0E]'
                      : 'bg-[#141615]/[0.05] text-[#141615]/75 dark:bg-white/[0.06] dark:text-[#F2F1EC]/75'
                  }`}
                >
                  {r.name}
                </button>
              ))}
            </div>
          )}

          <div className="overflow-x-auto border-t border-b border-[#141615]/10 dark:border-white/10">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#141615]/10 dark:border-white/10 text-xs font-medium text-[#141615]/55 dark:text-[#F2F1EC]/55">
                  <th className="py-3 pr-4">Dish</th>
                  <th className="py-3 pr-4">Kitchen</th>
                  <th className="py-3 pr-4">Cuisine</th>
                  <th className="py-3 pr-4 text-right">Price</th>
                  <th className="py-3 pr-4">Stock</th>
                  <th className="py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141615]/8 dark:divide-white/8">
                {filteredMenu.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-[#141615]/[0.02] dark:hover:bg-white/[0.02]"
                  >
                    <td className="py-3.5 pr-4">
                      <p className="font-medium text-[#141615] dark:text-[#F2F1EC]">{item.name}</p>
                      <p className="text-xs text-[#141615]/55 dark:text-[#F2F1EC]/55">
                        {item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                        {item.isBestseller ? ' · Bestseller' : ''}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-[#141615]/75 dark:text-[#F2F1EC]/75">
                      {item.restaurantName}
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-[#141615]/75 dark:text-[#F2F1EC]/75">
                      {item.cuisineName}
                    </td>
                    <td className="py-3.5 pr-4 text-right font-mono text-xs tabular-nums text-[#141615] dark:text-[#F2F1EC]">
                      {formatCurrency(item.price)}
                    </td>
                    <td className="py-3.5 pr-4">
                      <button
                        type="button"
                        disabled={busyItemId === item.id}
                        onClick={() => handleToggle(item.id, !item.isAvailable)}
                        className={`rounded-sm border px-2.5 py-1 text-xs font-medium cursor-pointer whitespace-nowrap ${
                          item.isAvailable
                            ? 'border-[#1B4332]/40 text-[#1B4332] dark:border-[#C6A15B]/50 dark:text-[#D1B379]'
                            : 'border-red-600/40 text-red-700 dark:text-red-400'
                        }`}
                      >
                        {item.isAvailable ? 'In Stock' : 'Sold Out'}
                      </button>
                    </td>
                    <td className="py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openEditDish(item)}
                        className="text-xs font-medium text-[#141615]/70 hover:text-[#141615] dark:text-[#F2F1EC]/70 dark:hover:text-white cursor-pointer"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Dish Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              onClick={() => setModalOpen(false)}
              className="absolute inset-0 bg-black/55 backdrop-blur-sm"
            />
            <motion.form
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              onSubmit={handleSubmitDish}
              className="relative z-10 w-full max-w-lg rounded-sm border border-[#141615]/12 dark:border-white/12 bg-[#F6F6F3] dark:bg-[#151816] p-6 sm:p-8 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between">
                <h3 className="font-display text-3xl font-semibold text-[#141615] dark:text-[#F2F1EC]">
                  {editing ? 'Edit Dish' : 'Add New Dish'}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="p-1 text-[#141615]/55 hover:text-[#141615] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#141615]/70 dark:text-[#F2F1EC]/70">
                    Restaurant
                  </label>
                  <select
                    disabled={isScopedStaff}
                    value={isScopedStaff ? user.restaurantId! : formRestId}
                    onChange={(e) => setFormRestId(Number(e.target.value))}
                    className="mt-1 w-full rounded-sm border border-[#141615]/15 dark:border-white/15 bg-white dark:bg-[#0D0F0E] px-3 py-2 text-xs text-[#141615] dark:text-[#F2F1EC] disabled:opacity-70"
                  >
                    {restaurants.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141615]/70 dark:text-[#F2F1EC]/70">
                    Cuisine
                  </label>
                  <select
                    value={formCuisineId}
                    onChange={(e) => setFormCuisineId(Number(e.target.value))}
                    className="mt-1 w-full rounded-sm border border-[#141615]/15 dark:border-white/15 bg-white dark:bg-[#0D0F0E] px-3 py-2 text-xs text-[#141615] dark:text-[#F2F1EC]"
                  >
                    {cuisines.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#141615]/70 dark:text-[#F2F1EC]/70">
                  Dish Name
                </label>
                <input
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="mt-1 w-full rounded-sm border border-[#141615]/15 dark:border-white/15 bg-white dark:bg-[#0D0F0E] px-3 py-2 text-sm text-[#141615] dark:text-[#F2F1EC]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#141615]/70 dark:text-[#F2F1EC]/70">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  className="mt-1 w-full rounded-sm border border-[#141615]/15 dark:border-white/15 bg-white dark:bg-[#0D0F0E] px-3 py-2 text-sm text-[#141615] dark:text-[#F2F1EC]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#141615]/70 dark:text-[#F2F1EC]/70">
                    Price (₹ INR)
                  </label>
                  <input
                    required
                    type="number"
                    step="5"
                    min="10"
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    className="mt-1 w-full rounded-sm border border-[#141615]/15 dark:border-white/15 bg-white dark:bg-[#0D0F0E] px-3 py-2 text-sm tabular-nums text-[#141615] dark:text-[#F2F1EC]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#141615]/70 dark:text-[#F2F1EC]/70">
                    Calories
                  </label>
                  <input
                    type="number"
                    min="50"
                    value={formCalories}
                    onChange={(e) => setFormCalories(e.target.value)}
                    className="mt-1 w-full rounded-sm border border-[#141615]/15 dark:border-white/15 bg-white dark:bg-[#0D0F0E] px-3 py-2 text-sm tabular-nums text-[#141615] dark:text-[#F2F1EC]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-6 pt-1 text-xs text-[#141615] dark:text-[#F2F1EC]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formVeg}
                    onChange={(e) => setFormVeg(e.target.checked)}
                    className="accent-[#1B4332]"
                  />
                  Vegetarian
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formBestseller}
                    onChange={(e) => setFormBestseller(e.target.checked)}
                    className="accent-[#1B4332]"
                  />
                  Bestseller
                </label>
              </div>

              {formError && <p className="text-xs text-red-700 dark:text-red-400">{formError}</p>}

              <button
                type="submit"
                disabled={savingDish}
                className="w-full rounded-sm bg-[#1B4332] dark:bg-[#F2F1EC] py-3 text-sm font-semibold text-white dark:text-[#0D0F0E] cursor-pointer"
              >
                {savingDish ? 'Saving...' : editing ? 'Save Changes' : 'Create Dish'}
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
