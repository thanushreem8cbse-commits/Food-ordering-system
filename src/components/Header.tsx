import { ShoppingBag } from 'lucide-react';
import type { User } from '../types';

export type AppRoute = 'discover' | 'restaurant' | 'orders' | 'kitchen' | 'analytics' | 'login';

interface HeaderProps {
  activeRoute: AppRoute;
  cartCount: number;
  user: User | null;
  onNavigate: (route: AppRoute) => void;
  onOpenCart: () => void;
}

const NAV_ITEMS: Array<{ id: Exclude<AppRoute, 'restaurant' | 'login'>; label: string }> = [
  { id: 'discover', label: 'Discover' },
  { id: 'orders', label: 'Orders' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'analytics', label: 'Analytics' },
];

export function Header({ activeRoute, cartCount, user, onNavigate, onOpenCart }: HeaderProps) {
  const firstName = user?.fullName.split(' ')[0] ?? '';

  return (
    <header className="sticky top-0 z-40 border-b border-[#141615]/10 dark:border-white/10 bg-[#F6F6F3]/90 dark:bg-[#0D0F0E]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('discover')}
          className="font-display text-2xl font-semibold tracking-tight text-[#141615] dark:text-[#F2F1EC] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B4332]"
        >
          AuraEats
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeRoute === item.id || (item.id === 'discover' && activeRoute === 'restaurant');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B4332] ${
                  isActive
                    ? 'font-semibold text-[#141615] dark:text-[#F2F1EC]'
                    : 'font-medium text-[#141615]/60 hover:text-[#141615] dark:text-[#F2F1EC]/60 dark:hover:text-[#F2F1EC]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-[21px] h-[1.5px] bg-[#1B4332] dark:bg-[#C6A15B]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Login / account + Bag */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate(user ? (user.role === 'CUSTOMER' ? 'orders' : 'kitchen') : 'login')}
            className="px-2.5 py-2 text-xs font-medium text-[#141615]/75 hover:text-[#141615] dark:text-[#F2F1EC]/75 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {user ? firstName : 'Login'}
          </button>
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 rounded-sm bg-[#1B4332] dark:bg-[#F2F1EC] px-4 py-2 text-xs font-semibold text-[#F6F6F3] dark:text-[#0D0F0E] hover:bg-[#143326] dark:hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="tabular-nums">Bag{cartCount > 0 ? ` · ${cartCount}` : ''}</span>
          </button>
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <nav
        className="flex md:hidden items-center gap-5 overflow-x-auto border-t border-[#141615]/8 dark:border-white/8 px-4 py-2"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const isActive =
            activeRoute === item.id || (item.id === 'discover' && activeRoute === 'restaurant');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`text-xs whitespace-nowrap shrink-0 py-1 cursor-pointer ${
                isActive
                  ? 'font-semibold text-[#1B4332] dark:text-[#D1B379]'
                  : 'font-medium text-[#141615]/60 dark:text-[#F2F1EC]/60'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
