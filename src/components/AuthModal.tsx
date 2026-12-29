import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useState } from 'react';
import type { User } from '../types';
import { api } from '../lib/api';

export type LoginPortal = 'customer' | 'staff';

interface AuthPanelProps {
  initialPortal?: LoginPortal;
  onAuthenticated: (user: User, portal: LoginPortal) => Promise<void> | void;
  onClose?: () => void;
  standalone?: boolean;
}

export function AuthPanel({
  initialPortal = 'customer',
  onAuthenticated,
  onClose,
  standalone = false,
}: AuthPanelProps) {
  const [portal, setPortal] = useState<LoginPortal>(initialPortal);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isStaff = portal === 'staff';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res =
        isStaff || mode === 'login'
          ? await api.login(email, password)
          : await api.register({ fullName, email, password, phone });

      if (isStaff && res.user.role === 'CUSTOMER') {
        api.logout();
        setError('This is a Customer account. Switch to the Customer tab to sign in.');
        return;
      }

      await onAuthenticated(res.user, portal);
      setEmail('');
      setPassword('');
      setFullName('');
      setPhone('');
      onClose?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className={`w-full max-w-md rounded-sm border border-[#141615]/12 dark:border-white/12 bg-[#F6F6F3] dark:bg-[#151816] p-6 sm:p-8 ${
        standalone ? 'mx-auto shadow-sm' : 'relative z-10 shadow-2xl'
      } space-y-5`}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium tracking-[0.16em] text-[#1B4332] dark:text-[#D1B379] uppercase">
            {isStaff ? 'Staff Portal' : 'Customer Portal'}
          </p>
          <h2
            id="auth-modal-title"
            className="mt-1 font-display text-3xl font-semibold text-[#141615] dark:text-[#F2F1EC]"
          >
            {isStaff
              ? 'Staff Sign In'
              : mode === 'login'
                ? 'Customer Sign In'
                : 'Create Account'}
          </h2>
          <p className="mt-1 text-xs text-[#141615]/60 dark:text-[#F2F1EC]/60">
            {isStaff
              ? 'Sign in with your assigned kitchen or admin account.'
              : mode === 'login'
                ? 'Sign in to order dishes, track delivery, and leave reviews.'
                : 'Create a customer account to start ordering.'}
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="p-1 text-[#141615]/55 hover:text-[#141615] dark:text-[#F2F1EC]/55 dark:hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Simple Customer / Staff Portal Switcher */}
      <div className="grid grid-cols-2 rounded-sm border border-[#141615]/12 dark:border-white/12 p-1">
        <button
          type="button"
          onClick={() => {
            setPortal('customer');
            setError('');
          }}
          className={`rounded-sm py-2 text-xs font-semibold transition-colors cursor-pointer ${
            !isStaff
              ? 'bg-[#1B4332] text-[#F6F6F3] dark:bg-[#F2F1EC] dark:text-[#0D0F0E]'
              : 'text-[#141615]/65 hover:text-[#141615] dark:text-[#F2F1EC]/65 dark:hover:text-white'
          }`}
        >
          Customer
        </button>
        <button
          type="button"
          onClick={() => {
            setPortal('staff');
            setMode('login');
            setError('');
          }}
          className={`rounded-sm py-2 text-xs font-semibold transition-colors cursor-pointer ${
            isStaff
              ? 'bg-[#1B4332] text-[#F6F6F3] dark:bg-[#F2F1EC] dark:text-[#0D0F0E]'
              : 'text-[#141615]/65 hover:text-[#141615] dark:text-[#F2F1EC]/65 dark:hover:text-white'
          }`}
        >
          Staff
        </button>
      </div>

      {/* Customer Sign In / Create Account Toggle */}
      {!isStaff && (
        <div className="flex items-center gap-5 border-b border-[#141615]/10 dark:border-white/10 text-xs">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`pb-2 font-medium transition-colors cursor-pointer ${
              mode === 'login'
                ? 'border-b-2 border-[#1B4332] text-[#141615] dark:border-[#D1B379] dark:text-[#F2F1EC]'
                : 'text-[#141615]/55 dark:text-[#F2F1EC]/55'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`pb-2 font-medium transition-colors cursor-pointer ${
              mode === 'register'
                ? 'border-b-2 border-[#1B4332] text-[#141615] dark:border-[#D1B379] dark:text-[#F2F1EC]'
                : 'text-[#141615]/55 dark:text-[#F2F1EC]/55'
            }`}
          >
            Create Account
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {!isStaff && mode === 'register' && (
          <>
            <div>
              <label
                htmlFor="auth-name"
                className="block text-xs font-medium text-[#141615]/75 dark:text-[#F2F1EC]/75"
              >
                Full Name
              </label>
              <input
                id="auth-name"
                required
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
                className="mt-1 w-full rounded-sm border border-[#141615]/15 dark:border-white/15 bg-white dark:bg-[#0D0F0E] px-3.5 py-2.5 text-sm text-[#141615] dark:text-[#F2F1EC]"
              />
            </div>
            <div>
              <label
                htmlFor="auth-phone"
                className="block text-xs font-medium text-[#141615]/75 dark:text-[#F2F1EC]/75"
              >
                Phone (optional)
              </label>
              <input
                id="auth-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98450 00000"
                className="mt-1 w-full rounded-sm border border-[#141615]/15 dark:border-white/15 bg-white dark:bg-[#0D0F0E] px-3.5 py-2.5 text-sm text-[#141615] dark:text-[#F2F1EC]"
              />
            </div>
          </>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="block text-xs font-medium text-[#141615]/75 dark:text-[#F2F1EC]/75"
          >
            {isStaff ? 'Staff Email' : 'Email'}
          </label>
          <input
            id="auth-email"
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={isStaff ? 'dakshin@auraeats.com' : 'you@example.com'}
            className="mt-1 w-full rounded-sm border border-[#141615]/15 dark:border-white/15 bg-white dark:bg-[#0D0F0E] px-3.5 py-2.5 text-sm text-[#141615] dark:text-[#F2F1EC]"
          />
        </div>

        <div>
          <label
            htmlFor="auth-password"
            className="block text-xs font-medium text-[#141615]/75 dark:text-[#F2F1EC]/75"
          >
            Password
          </label>
          <input
            id="auth-password"
            required
            type="password"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters"
            className="mt-1 w-full rounded-sm border border-[#141615]/15 dark:border-white/15 bg-white dark:bg-[#0D0F0E] px-3.5 py-2.5 text-sm text-[#141615] dark:text-[#F2F1EC]"
          />
        </div>

        {error && (
          <p className="rounded-sm border border-red-600/30 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-xs text-red-700 dark:text-red-300">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-sm bg-[#1B4332] dark:bg-[#F2F1EC] py-3 text-sm font-semibold text-[#F6F6F3] dark:text-[#0D0F0E] hover:opacity-90 transition-opacity cursor-pointer"
        >
          {submitting
            ? 'Please wait...'
            : isStaff
              ? 'Sign In to Kitchen'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
        </button>
      </form>
    </div>
  );
}

interface AuthModalProps {
  open: boolean;
  initialPortal?: LoginPortal;
  onClose: () => void;
  onAuthenticated: (user: User, portal: LoginPortal) => Promise<void> | void;
}

export function AuthModal({
  open,
  initialPortal = 'customer',
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/55 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-md"
          >
            <AuthPanel
              initialPortal={initialPortal}
              onAuthenticated={onAuthenticated}
              onClose={onClose}
            />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
