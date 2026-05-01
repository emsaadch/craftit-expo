/**
 * Order status definitions — label, foreground color, and background tint.
 * Use in OrderStatusBadge and OrderCard components.
 */
export const ORDER_STATUS = {
  pending_acceptance: {
    label: 'Awaiting Acceptance',
    color: '#f59e0b',
    bg: 'rgba(245,158,11,0.08)',
  },
  accepted: {
    label: 'Accepted',
    color: '#6366f1',
    bg: 'rgba(99,102,241,0.08)',
  },
  in_production: {
    label: 'In Production',
    color: '#9333ea',
    bg: 'rgba(147,51,234,0.08)',
  },
  shipped: {
    label: 'Shipped',
    color: '#0ea5e9',
    bg: 'rgba(14,165,233,0.08)',
  },
  completed: {
    label: 'Completed',
    color: '#16a34a',
    bg: 'rgba(22,163,74,0.08)',
  },
  cancelled: {
    label: 'Cancelled',
    color: '#64748b',
    bg: 'rgba(100,116,139,0.08)',
  },
  disputed: {
    label: 'Disputed',
    color: '#dc2626',
    bg: 'rgba(220,38,38,0.08)',
  },
};

/** Statuses considered "active" for the Orders tab Active filter */
export const ACTIVE_STATUSES = ['pending_acceptance', 'accepted', 'in_production', 'shipped'];

/** Ordered pipeline steps for the timeline stepper */
export const STATUS_PIPELINE = [
  'pending_acceptance',
  'accepted',
  'in_production',
  'shipped',
  'completed',
];
