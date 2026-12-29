import type { OrderStatus, PaymentMethod } from '../types';

export function formatCurrency(value: number): string {
  const hasPaise = Math.abs(value - Math.round(value)) > 0.005;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: hasPaise ? 2 : 0,
  }).format(value);
}

export function formatCompactCurrency(value: number): string {
  if (value >= 100000) {
    return `₹${(value / 100000).toFixed(1)}L`;
  }
  if (value >= 1000) {
    return `₹${(value / 1000).toFixed(1)}k`;
  }
  return formatCurrency(value);
}

export function formatOrderDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatStatusLabel(status: OrderStatus): string {
  switch (status) {
    case 'PLACED':
      return 'Placed';
    case 'PREPARING':
      return 'Preparing';
    case 'OUT_FOR_DELIVERY':
      return 'Out for Delivery';
    case 'DELIVERED':
      return 'Delivered';
    case 'CANCELLED':
      return 'Cancelled';
  }
}

export function formatPaymentLabel(method: PaymentMethod): string {
  switch (method) {
    case 'CARD':
      return 'Card';
    case 'UPI':
      return 'Instant Pay';
    case 'WALLET':
      return 'Wallet';
    case 'COD':
      return 'Cash on Delivery';
  }
}
