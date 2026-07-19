import { useEffect, useState } from 'react';
import api from '../lib/api';
import { formatPct } from '../lib/format';
import { Badge, EmptyState, Input, LoadingBlock, Panel, Select } from '../components/ui';

export default function DealersPage() {
  const [data, setData] = useState([]);
  const [q, setQ] = useState('');
  const [region, setRegion] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const { data: res } = await api.get('/dealers', { params: { q, region, limit: 50 } });
        if (!cancelled) setData(res.data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [q, region]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">Dealer network</p>
        <h1 className="font-display mt-1 text-3xl font-bold text-ink">Dealer performance</h1>
        <p className="mt-1 text-sm text-muted">
          Aligns with TI Clean Mobility’s push to deepen dealer engagement across 100+ outlets.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
        <Input placeholder="Filter by name, code, city…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select value={region} onChange={(e) => setRegion(e.target.value)}>
          <option value="">All regions</option>
          {['North', 'South', 'East', 'West', 'Central'].map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </Select>
      </div>

      <Panel>
        {loading ? (
          <LoadingBlock />
        ) : data.length === 0 ? (
          <EmptyState title="No dealers match" body="Try another region or search term." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                  <th className="pb-3 font-semibold">Dealer</th>
                  <th className="pb-3 font-semibold">Region</th>
                  <th className="pb-3 font-semibold">Category</th>
                  <th className="pb-3 font-semibold">Sales / Target</th>
                  <th className="pb-3 font-semibold">SLA</th>
                  <th className="pb-3 font-semibold">Open tickets</th>
                  <th className="pb-3 font-semibold">Lines</th>
                </tr>
              </thead>
              <tbody>
                {data.map((d) => {
                  const pct = d.monthlyTarget ? Math.round((d.monthlySales / d.monthlyTarget) * 100) : 0;
                  return (
                    <tr key={d._id} className="border-b border-line/70 last:border-0">
                      <td className="py-3">
                        <p className="font-medium text-ink">{d.name}</p>
                        <p className="text-xs text-muted">
                          {d.code} · {d.city}
                        </p>
                      </td>
                      <td className="py-3">{d.region}</td>
                      <td className="py-3 capitalize">
                        <Badge>{d.category}</Badge>
                      </td>
                      <td className="py-3">
                        <p className="tabular-nums">
                          {d.monthlySales}/{d.monthlyTarget}
                        </p>
                        <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-brand-600"
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                        <p className="mt-0.5 text-xs text-muted">{formatPct(pct)}</p>
                      </td>
                      <td className="py-3 tabular-nums">{formatPct(d.slaCompliancePct)}</td>
                      <td className="py-3 tabular-nums">{d.openTickets}</td>
                      <td className="py-3">
                        <div className="flex flex-wrap gap-1">
                          {d.productLines?.map((l) => (
                            <Badge key={l} tone="bg-teal-50 text-teal-800 ring-teal-200">
                              {l}
                            </Badge>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
