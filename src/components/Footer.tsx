import { LogIn, LogOut, Moon, Sun } from 'lucide-react';
import type { User } from '../types';

interface FooterProps {
  theme: 'light' | 'dark';
  user: User | null;
  onToggleTheme: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function Footer({ theme, user, onToggleTheme, onSignIn, onSignOut }: FooterProps) {
  return (
    <footer className="mt-24 border-t border-[#141615]/10 dark:border-white/10 bg-[#F6F6F3] dark:bg-[#0D0F0E]">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div>
          <p className="font-display text-xl font-semibold text-[#141615] dark:text-[#F2F1EC]">
            AuraEats
          </p>
          <p className="mt-1 text-xs text-[#141615]/55 dark:text-[#F2F1EC]/55">
            Bengaluru · South Indian &amp; regional kitchens · © 2026
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 rounded-sm border border-[#141615]/12 dark:border-white/12 px-3.5 py-2 text-xs font-medium text-[#141615] dark:text-[#F2F1EC] hover:bg-[#141615]/5 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {user.restaurantName ? `${user.restaurantName} · ` : ''}
                {user.fullName} · Sign Out
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 rounded-sm bg-[#1B4332] dark:bg-[#F2F1EC] px-4 py-2 text-xs font-semibold text-[#F6F6F3] dark:text-[#0D0F0E] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign In</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-2 rounded-sm border border-[#141615]/12 dark:border-white/12 px-3 py-2 text-xs font-medium text-[#141615] dark:text-[#F2F1EC] hover:bg-[#141615]/5 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Toggle color theme"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ivory Mode</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Obsidian Mode</span>
              </>
            )}
          </button>
        </div>
      </div>
    </footer>
  );
}
