import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button, Input } from '../components/ui';

const DEMOS = [
  { email: 'admin@voltpulse.in', role: 'Admin — full network' },
  { email: 'rm.south@voltpulse.in', role: 'Regional Manager — South' },
  { email: 'dealer.chennai@voltpulse.in', role: 'Dealer — Ambattur' },
  { email: 'tech.chennai@voltpulse.in', role: 'Technician — Ambattur' },
];

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@voltpulse.in');
  const [password, setPassword] = useState('Password123!');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to="/" replace />;

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-20 top-10 h-72 w-72 rounded-full bg-teal-300/30 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-sky-300/25 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(15,118,110,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(15,118,110,0.06) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
      </div>

      <div className="relative mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-4 py-10 lg:grid-cols-[1.1fr_0.9fr] lg:px-8">
        <section className="animate-[fadeUp_0.6s_ease]">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/70 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-brand-800">
            <Zap className="h-3.5 w-3.5" />
            Internal ops console
          </div>
          <h1 className="font-display max-w-xl text-4xl font-bold leading-tight text-ink sm:text-5xl">
            VoltPulse
          </h1>
          <p className="mt-3 max-w-lg text-lg text-muted">
            Dealer & fleet health console for TI Clean Mobility — Montra, Cellestial, and Rhino
            in one place. Battery SoH, SLA, warranty, and dealer scorecards.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-ink">
            <li className="flex gap-2">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-brand-600" />
              Role-scoped data for admin, regional managers, dealers, technicians
            </li>
            <li className="flex gap-2">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-brand-600" />
              Ask VoltPulse uses whitelisted aggregations — never raw LLM queries
            </li>
            <li className="flex gap-2">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-brand-600" />
              AI digests & warranty summaries require human approval
            </li>
          </ul>
        </section>

        <section className="animate-[fadeUp_0.7s_ease] rounded-3xl border border-line bg-white/90 p-6 shadow-xl shadow-teal-900/5 backdrop-blur sm:p-8">
          <h2 className="font-display text-2xl font-semibold text-ink">Sign in</h2>
          <p className="mt-1 text-sm text-muted">Demo password for all accounts: Password123!</p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Signing in…' : 'Enter console'}
            </Button>
          </form>

          <div className="mt-6 border-t border-line pt-5">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Quick fill</p>
            <div className="grid gap-2">
              {DEMOS.map((d) => (
                <button
                  key={d.email}
                  type="button"
                  onClick={() => setEmail(d.email)}
                  className="rounded-xl border border-line px-3 py-2 text-left text-sm transition hover:border-brand-300 hover:bg-brand-50/60"
                >
                  <span className="font-medium text-ink">{d.email}</span>
                  <span className="mt-0.5 block text-xs text-muted">{d.role}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>

      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
