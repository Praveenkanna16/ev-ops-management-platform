import clsx from 'clsx';

export function Badge({ children, tone = 'bg-slate-100 text-slate-700 ring-slate-200', className }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
        tone,
        className
      )}
    >
      {children}
    </span>
  );
}

export function Panel({ children, className, title, action, subtitle }) {
  return (
    <section className={clsx('rounded-2xl border border-line bg-panel/90 shadow-[0_1px_0_rgba(15,28,26,0.04)] backdrop-blur', className)}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            {title && <h2 className="font-display text-base font-semibold text-ink">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function StatCard({ label, value, hint, accent = 'teal' }) {
  const accents = {
    teal: 'from-teal-500/15 to-transparent text-brand-700',
    amber: 'from-amber-400/20 to-transparent text-amber-700',
    rose: 'from-rose-400/15 to-transparent text-rose-700',
    sky: 'from-sky-400/15 to-transparent text-sky-700',
  };
  return (
    <div className={clsx('relative overflow-hidden rounded-2xl border border-line bg-panel p-4', 'shadow-[0_1px_0_rgba(15,28,26,0.04)]')}>
      <div className={clsx('pointer-events-none absolute inset-0 bg-gradient-to-br', accents[accent])} />
      <p className="relative text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
      <p className="relative mt-2 font-display text-3xl font-semibold tabular-nums text-ink">{value}</p>
      {hint && <p className="relative mt-1 text-sm text-muted">{hint}</p>}
    </div>
  );
}

export function Button({ children, variant = 'primary', className, ...props }) {
  const styles = {
    primary: 'bg-brand-700 text-white hover:bg-brand-800 shadow-sm',
    secondary: 'bg-white text-ink border border-line hover:bg-brand-50',
    ghost: 'text-brand-800 hover:bg-brand-50',
    danger: 'bg-rose-600 text-white hover:bg-rose-700',
  };
  return (
    <button
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50',
        styles[variant],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Input({ label, className, ...props }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="text-sm font-medium text-ink">{label}</span>}
      <input
        className={clsx(
          'w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none ring-brand-500/30 placeholder:text-slate-400 focus:border-brand-600 focus:ring-2',
          className
        )}
        {...props}
      />
    </label>
  );
}

export function Select({ label, children, className, ...props }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="text-sm font-medium text-ink">{label}</span>}
      <select
        className={clsx(
          'w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-500/30',
          className
        )}
        {...props}
      >
        {children}
      </select>
    </label>
  );
}

export function TextArea({ label, className, ...props }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="text-sm font-medium text-ink">{label}</span>}
      <textarea
        className={clsx(
          'w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-500/30',
          className
        )}
        {...props}
      />
    </label>
  );
}

export function EmptyState({ title, body }) {
  return (
    <div className="rounded-xl border border-dashed border-line bg-brand-50/40 px-4 py-10 text-center">
      <p className="font-display font-semibold text-ink">{title}</p>
      {body && <p className="mt-1 text-sm text-muted">{body}</p>}
    </div>
  );
}

export function LoadingBlock({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-muted">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
      {label}
    </div>
  );
}
