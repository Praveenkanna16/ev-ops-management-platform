import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../lib/api';
import { formatPct, statusTone } from '../lib/format';
import { Badge, LoadingBlock, Panel, StatCard } from '../components/ui';

const PIE_COLORS = ['#0f766e', '#f59e0b', '#e11d48'];

export default function DashboardPage() {
  const [overview, setOverview] = useState(null);
  const [scorecard, setScorecard] = useState([]);
  const [soh, setSoh] = useState(null);
  const [trends, setTrends] = useState(null);
  const [claims, setClaims] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [o, s, sohRes, t, c] = await Promise.all([
          api.get('/dashboard/overview'),
          api.get('/dealers/scorecard'),
          api.get('/vehicles/analytics/soh'),
          api.get('/tickets/analytics/trends'),
          api.get('/claims/analytics/stats'),
        ]);
        if (cancelled) return;
        setOverview(o.data);
        setScorecard(s.data.slice(0, 8));
        setSoh(sohRes.data);
        setTrends(t.data);
        setClaims(c.data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <LoadingBlock label="Loading ops overview…" />;

  const sohPie = soh
    ? [
        { name: 'Healthy ≥90%', value: soh.buckets.healthy },
        { name: 'Watch 80–89%', value: soh.buckets.watch },
        { name: 'Risk <80%', value: soh.buckets.risk },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">Operations</p>
          <h1 className="font-display mt-1 text-3xl font-bold text-ink">Network health</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Dealer engagement, battery SoH, SLA, and warranty — the levers TI Clean Mobility is
            prioritizing while scaling Montra, Cellestial, and Rhino.
          </p>
        </div>
        <Link
          to="/ask"
          className="rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-800"
        >
          Ask VoltPulse
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Dealers in scope" value={overview.dealers} hint="Active outlets" accent="teal" />
        <StatCard label="Active vehicles" value={overview.vehicles} hint={`Avg SoH ${overview.avgSoh}%`} accent="sky" />
        <StatCard
          label="Open tickets"
          value={overview.openTickets}
          hint={`${overview.slaBreaches} SLA breach(es)`}
          accent="amber"
        />
        <StatCard
          label="Sales vs target"
          value={formatPct(overview.salesVsTargetPct)}
          hint={`${overview.pendingClaims} claims pending`}
          accent={overview.salesVsTargetPct >= 90 ? 'teal' : 'rose'}
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Dealer scorecard" subtitle="Sales attainment + SLA compliance (50/50 score)">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scorecard} layout="vertical" margin={{ left: 8, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#d7e3df" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={120}
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) => (v.length > 16 ? `${v.slice(0, 16)}…` : v)}
                />
                <Tooltip />
                <Bar dataKey="score" fill="#0f766e" radius={[0, 6, 6, 0]} name="Score" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Battery health distribution" subtitle="State of Health across active fleet">
          <div className="grid h-72 grid-cols-1 items-center gap-4 sm:grid-cols-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={sohPie} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
                  {sohPie.map((entry, i) => (
                    <Cell key={entry.name} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-3">
              {sohPie.map((row, i) => (
                <div key={row.name} className="flex items-center justify-between rounded-xl border border-line px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: PIE_COLORS[i] }} />
                    <span className="text-sm text-ink">{row.name}</span>
                  </div>
                  <span className="font-display font-semibold tabular-nums">{row.value}</span>
                </div>
              ))}
              <p className="text-xs text-muted">
                Telemetry is seed-simulated for demo honesty — real Montra units ship with telematics.
              </p>
            </div>
          </div>
        </Panel>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Panel className="xl:col-span-2" title="Ticket volume (30 days)" subtitle="Created vs resolved">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trends?.volume || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#d7e3df" />
                <XAxis dataKey="_id" tick={{ fontSize: 11 }} minTickGap={24} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="created" stroke="#0d9488" strokeWidth={2} dot={false} name="Created" />
                <Line type="monotone" dataKey="resolved" stroke="#0284c7" strokeWidth={2} dot={false} name="Resolved" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Warranty approval" subtitle="Claim pipeline">
          <p className="font-display text-4xl font-bold text-brand-800">{formatPct(claims?.approvalRatePct)}</p>
          <p className="mt-1 text-sm text-muted">{claims?.total || 0} total claims in scope</p>
          <div className="mt-5 space-y-2">
            {(claims?.byStatus || []).map((row) => (
              <div key={row._id} className="flex items-center justify-between text-sm">
                <Badge tone={statusTone[row._id] || statusTone.submitted}>{row._id}</Badge>
                <span className="tabular-nums text-ink">{row.count}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Panel title="Avg SoH by product line" subtitle="Montra · Cellestial · Rhino">
        <div className="grid gap-3 sm:grid-cols-3">
          {(soh?.byLine || []).map((row) => (
            <div key={row.productLine} className="rounded-xl border border-line bg-brand-50/40 px-4 py-3">
              <p className="text-sm font-medium text-muted">{row.productLine}</p>
              <p className="font-display mt-1 text-2xl font-semibold text-ink">{row.avgSoh}%</p>
              <p className="text-xs text-muted">{row.count} vehicles</p>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
