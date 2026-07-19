import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Search, Zap, LogOut, Menu, X, MessageSquareText } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import { roleLabel } from '../lib/format';
import { Button } from './ui';
import clsx from 'clsx';

const NAV = [
  { to: '/', label: 'Overview', end: true },
  { to: '/dealers', label: 'Dealers' },
  { to: '/vehicles', label: 'Fleet & Battery' },
  { to: '/tickets', label: 'Service' },
  { to: '/claims', label: 'Warranty' },
  { to: '/ask', label: 'Ask VoltPulse' },
  { to: '/digests', label: 'AI Digests' },
];

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null);
  const [openMobile, setOpenMobile] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    if (q.trim().length < 2) {
      setResults(null);
      return undefined;
    }
    const t = setTimeout(async () => {
      try {
        const { data } = await api.get('/dashboard/search', { params: { q } });
        setResults(data);
      } catch {
        setResults(null);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const onDoc = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setResults(null);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const onLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1400px] items-center gap-4 px-4 py-3 lg:px-6">
          <Link to="/" className="flex shrink-0 items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm">
              <Zap className="h-5 w-5" fill="currentColor" />
            </span>
            <span className="leading-tight">
              <span className="font-display block text-lg font-bold text-ink">VoltPulse</span>
              <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-brand-700">
                TI Clean Mobility
              </span>
            </span>
          </Link>

          <nav className="ml-2 hidden items-center gap-0.5 xl:flex">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  clsx(
                    'rounded-lg px-2.5 py-1.5 text-sm font-medium transition',
                    isActive ? 'bg-brand-50 text-brand-800' : 'text-muted hover:bg-slate-50 hover:text-ink'
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="relative ml-auto w-full max-w-md" ref={searchRef}>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search VIN, dealer, ticket ID…"
              className="w-full rounded-xl border border-line bg-surface px-9 py-2 text-sm outline-none focus:border-brand-600 focus:bg-white focus:ring-2 focus:ring-brand-500/20"
            />
            {results && (
              <div className="absolute left-0 right-0 top-[calc(100%+6px)] max-h-96 overflow-auto rounded-xl border border-line bg-white p-2 shadow-xl">
                {[
                  ['Dealers', results.dealers, () => `/dealers`, (d) => `${d.name} · ${d.code}`],
                  ['Vehicles', results.vehicles, (v) => `/vehicles/${v._id}`, (v) => `${v.vin} · SoH ${v.latestSoh}%`],
                  ['Tickets', results.tickets, (t) => `/tickets/${t._id}`, (t) => `${t.ticketId} · ${t.title}`],
                  ['Claims', results.claims, (c) => `/claims/${c._id}`, (c) => `${c.claimId} · ${c.status}`],
                ].map(([label, rows, href, text]) =>
                  rows?.length ? (
                    <div key={label} className="mb-2">
                      <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</p>
                      {rows.map((row) => (
                        <button
                          key={row._id}
                          type="button"
                          className="block w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-brand-50"
                          onClick={() => {
                            setQ('');
                            setResults(null);
                            navigate(href(row));
                          }}
                        >
                          {text(row)}
                        </button>
                      ))}
                    </div>
                  ) : null
                )}
                {!results.dealers?.length &&
                  !results.vehicles?.length &&
                  !results.tickets?.length &&
                  !results.claims?.length && (
                    <p className="px-2 py-4 text-center text-sm text-muted">No matches</p>
                  )}
              </div>
            )}
          </div>

          <div className="hidden items-center gap-3 sm:flex">
            <div className="text-right">
              <p className="text-sm font-medium text-ink">{user?.name}</p>
              <p className="text-xs text-muted">{roleLabel[user?.role] || user?.role}</p>
            </div>
            <Button variant="secondary" onClick={onLogout} aria-label="Log out">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>

          <button
            type="button"
            className="rounded-lg border border-line p-2 xl:hidden"
            onClick={() => setOpenMobile((v) => !v)}
            aria-label="Menu"
          >
            {openMobile ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {openMobile && (
          <div className="border-t border-line bg-white px-4 py-3 xl:hidden">
            <div className="flex flex-col gap-1">
              {NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setOpenMobile(false)}
                  className={({ isActive }) =>
                    clsx('rounded-lg px-3 py-2 text-sm font-medium', isActive ? 'bg-brand-50 text-brand-800' : 'text-ink')
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <button
                type="button"
                onClick={onLogout}
                className="mt-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-700"
              >
                Log out
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-[1400px] px-4 py-6 lg:px-6 lg:py-8">{children}</main>

      <Link
        to="/ask"
        className="fixed bottom-5 right-5 z-30 flex items-center gap-2 rounded-full bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-700/25 transition hover:bg-brand-800 md:hidden"
      >
        <MessageSquareText className="h-4 w-4" />
        Ask
      </Link>
    </div>
  );
}
