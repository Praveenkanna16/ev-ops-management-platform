export const formatPct = (n) => `${Math.round(n ?? 0)}%`;

export const formatINR = (n) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n || 0);

export const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—';

export const roleLabel = {
  admin: 'Admin',
  regional_manager: 'Regional Manager',
  dealer: 'Dealer',
  technician: 'Technician',
};

export const statusTone = {
  open: 'bg-sky-50 text-sky-800 ring-sky-200',
  assigned: 'bg-indigo-50 text-indigo-800 ring-indigo-200',
  in_progress: 'bg-amber-50 text-amber-900 ring-amber-200',
  waiting_parts: 'bg-orange-50 text-orange-900 ring-orange-200',
  resolved: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  closed: 'bg-slate-100 text-slate-700 ring-slate-200',
  submitted: 'bg-sky-50 text-sky-800 ring-sky-200',
  under_review: 'bg-amber-50 text-amber-900 ring-amber-200',
  approved: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  rejected: 'bg-rose-50 text-rose-800 ring-rose-200',
  paid: 'bg-teal-50 text-teal-800 ring-teal-200',
  draft: 'bg-amber-50 text-amber-900 ring-amber-200',
  active: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  in_service: 'bg-amber-50 text-amber-900 ring-amber-200',
  warranty_hold: 'bg-rose-50 text-rose-800 ring-rose-200',
};

export const priorityTone = {
  low: 'text-slate-600',
  medium: 'text-sky-700',
  high: 'text-amber-700',
  critical: 'text-rose-700 font-semibold',
};
