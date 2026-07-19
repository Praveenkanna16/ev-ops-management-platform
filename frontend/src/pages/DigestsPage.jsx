import { useEffect, useState } from 'react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { formatDate, statusTone } from '../lib/format';
import { Badge, Button, EmptyState, LoadingBlock, Panel, Select } from '../components/ui';

export default function DigestsPage() {
  const { user } = useAuth();
  const [digests, setDigests] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [scopeType, setScopeType] = useState('region');
  const [scopeId, setScopeId] = useState(user?.region || 'South');
  const [loading, setLoading] = useState(true);
  const canGenerate = ['admin', 'regional_manager'].includes(user?.role);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/ai/digests');
      setDigests(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    if (canGenerate) {
      api.get('/dealers', { params: { limit: 50 } }).then((res) => setDealers(res.data.data));
    }
  }, []);

  const generate = async () => {
    const id = scopeType === 'dealer' ? scopeId : scopeId;
    await api.post('/ai/digests', { scopeType, scopeId: id });
    await load();
  };

  const review = async (id, status) => {
    await api.patch(`/ai/digests/${id}/review`, { status });
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">AI digests</p>
        <h1 className="font-display mt-1 text-3xl font-bold text-ink">Weekly ops digests</h1>
        <p className="mt-1 text-sm text-muted">
          Generated drafts for dealers/regions — nothing ships without human approve/reject.
        </p>
      </div>

      {canGenerate && (
        <Panel title="Generate draft digest">
          <div className="grid gap-3 md:grid-cols-3">
            <Select label="Scope type" value={scopeType} onChange={(e) => setScopeType(e.target.value)}>
              <option value="region">Region</option>
              <option value="dealer">Dealer</option>
            </Select>
            {scopeType === 'region' ? (
              <Select label="Region" value={scopeId} onChange={(e) => setScopeId(e.target.value)}>
                {['North', 'South', 'East', 'West', 'Central'].map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </Select>
            ) : (
              <Select label="Dealer" value={scopeId} onChange={(e) => setScopeId(e.target.value)}>
                <option value="">Select dealer</option>
                {dealers.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            )}
            <div className="flex items-end">
              <Button className="w-full" onClick={generate}>
                Generate draft
              </Button>
            </div>
          </div>
        </Panel>
      )}

      {loading ? (
        <LoadingBlock />
      ) : digests.length === 0 ? (
        <EmptyState title="No digests yet" body="Generate a weekly draft for a region or dealer." />
      ) : (
        <div className="grid gap-4">
          {digests.map((d) => (
            <Panel
              key={d._id}
              title={d.scopeLabel}
              subtitle={`${formatDate(d.weekStart)} → ${formatDate(d.weekEnd)}`}
              action={<Badge tone={statusTone[d.status]}>{d.status}</Badge>}
            >
              <pre className="whitespace-pre-wrap rounded-xl bg-surface p-4 text-sm leading-relaxed text-ink">
                {d.content}
              </pre>
              {d.metricsSnapshot && (
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted">
                  <span>Open tickets: {d.metricsSnapshot.openTickets}</span>
                  <span>· SLA breaches: {d.metricsSnapshot.slaBreaches}</span>
                  <span>· Avg SoH: {d.metricsSnapshot.avgSoh}%</span>
                  <span>· Sales: {d.metricsSnapshot.salesVsTarget}%</span>
                </div>
              )}
              {canGenerate && d.status === 'draft' && (
                <div className="mt-4 flex gap-2">
                  <Button onClick={() => review(d._id, 'approved')}>Approve</Button>
                  <Button variant="secondary" onClick={() => review(d._id, 'rejected')}>
                    Reject
                  </Button>
                </div>
              )}
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}
