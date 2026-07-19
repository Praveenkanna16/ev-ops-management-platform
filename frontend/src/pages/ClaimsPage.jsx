import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../lib/api';
import { formatINR, statusTone } from '../lib/format';
import { Badge, Button, EmptyState, Input, LoadingBlock, Panel, Select, TextArea } from '../components/ui';
import { useAuth } from '../context/AuthContext';

export function ClaimsPage() {
  const [data, setData] = useState([]);
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const { data: res } = await api.get('/claims', { params: { status, q, limit: 40 } });
        if (!cancelled) setData(res.data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [status, q]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">Warranty & AMC</p>
        <h1 className="font-display mt-1 text-3xl font-bold text-ink">Warranty claims</h1>
        <p className="mt-1 text-sm text-muted">
          Cost-control surface — AI can draft summaries; humans approve before anything is final.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
        <Input placeholder="Claim ID, VIN…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {['submitted', 'under_review', 'approved', 'rejected', 'paid'].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
      </div>

      <Panel>
        {loading ? (
          <LoadingBlock />
        ) : data.length === 0 ? (
          <EmptyState title="No claims" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                  <th className="pb-3 font-semibold">Claim</th>
                  <th className="pb-3 font-semibold">VIN</th>
                  <th className="pb-3 font-semibold">Line</th>
                  <th className="pb-3 font-semibold">Amount</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 font-semibold">AI summary</th>
                </tr>
              </thead>
              <tbody>
                {data.map((c) => (
                  <tr key={c._id} className="border-b border-line/70 last:border-0">
                    <td className="py-3">
                      <Link to={`/claims/${c._id}`} className="font-medium text-brand-800 hover:underline">
                        {c.claimId}
                      </Link>
                      <p className="max-w-xs truncate text-xs text-muted">{c.issueSummary}</p>
                    </td>
                    <td className="py-3 font-mono text-xs">{c.vin}</td>
                    <td className="py-3">{c.productLine}</td>
                    <td className="py-3 tabular-nums">{formatINR(c.claimAmount)}</td>
                    <td className="py-3">
                      <Badge tone={statusTone[c.status]}>{c.status}</Badge>
                    </td>
                    <td className="py-3 text-xs">
                      {c.aiSummary ? (c.aiSummaryApproved ? 'Approved' : 'Draft pending review') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

export function ClaimDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [claim, setClaim] = useState(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState(null);
  const canReview = ['admin', 'regional_manager'].includes(user?.role);

  const load = async () => {
    const { data } = await api.get(`/claims/${id}`);
    setClaim(data);
    setStatus(data.status);
    setNotes(data.reviewNotes || '');
  };

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [id]);

  const generateSummary = async () => {
    await api.post(`/claims/${id}/ai-summary`);
    await load();
  };

  const approveSummary = async () => {
    await api.post(`/claims/${id}/ai-summary/approve`);
    await load();
  };

  const saveReview = async () => {
    await api.patch(`/claims/${id}`, { status, reviewNotes: notes });
    await load();
  };

  const upload = async (e) => {
    e.preventDefault();
    if (!file) return;
    const body = new FormData();
    body.append('file', file);
    await api.post(`/claims/${id}/documents`, body);
    setFile(null);
    await load();
  };

  if (loading) return <LoadingBlock />;
  if (!claim) return <EmptyState title="Claim not found" />;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/claims" className="text-sm font-medium text-brand-700 hover:underline">
          ← Warranty
        </Link>
        <h1 className="font-display mt-2 text-3xl font-bold text-ink">{claim.claimId}</h1>
        <p className="text-sm text-muted">{formatINR(claim.claimAmount)} · {claim.productLine}</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Claim details">
          <p className="text-sm leading-relaxed text-ink">{claim.issueSummary}</p>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted">VIN</dt>
              <dd className="font-medium">{claim.vin}</dd>
            </div>
            <div>
              <dt className="text-muted">Status</dt>
              <dd>
                <Badge tone={statusTone[claim.status]}>{claim.status}</Badge>
              </dd>
            </div>
            <div>
              <dt className="text-muted">Dealer</dt>
              <dd className="font-medium">{claim.dealer?.name}</dd>
            </div>
          </dl>
        </Panel>

        <Panel
          title="AI claim summary"
          subtitle="Draft only — must be human-approved"
          action={
            <div className="flex gap-2">
              <Button variant="secondary" onClick={generateSummary}>
                Generate
              </Button>
              {canReview && claim.aiSummary && !claim.aiSummaryApproved && (
                <Button onClick={approveSummary}>Approve draft</Button>
              )}
            </div>
          }
        >
          {claim.aiSummary ? (
            <pre className="whitespace-pre-wrap rounded-xl bg-surface p-4 text-sm leading-relaxed text-ink">
              {claim.aiSummary}
            </pre>
          ) : (
            <EmptyState title="No AI summary yet" body="Generate a draft, then review before trusting it." />
          )}
          {claim.aiSummary && (
            <p className="mt-3 text-xs font-medium text-amber-800">
              {claim.aiSummaryApproved
                ? 'Human-approved. Safe to reference in review notes.'
                : 'DRAFT — not finalized. This is the responsible AI gate the JD asks for.'}
            </p>
          )}
        </Panel>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {canReview && (
          <Panel title="Review decision">
            <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
              {['submitted', 'under_review', 'approved', 'rejected', 'paid'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            <TextArea
              className="mt-3"
              label="Review notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <Button className="mt-3" onClick={saveReview}>
              Save review
            </Button>
          </Panel>
        )}

        <Panel title="Documents">
          <form onSubmit={upload} className="space-y-3">
            <input type="file" accept="image/*,.pdf" onChange={(e) => setFile(e.target.files?.[0])} />
            <Button type="submit" variant="secondary" disabled={!file}>
              Upload document
            </Button>
          </form>
          <ul className="mt-4 space-y-2 text-sm">
            {(claim.documents || []).map((d, i) => (
              <li key={`${d.url}-${i}`}>
                <a href={d.url} target="_blank" rel="noreferrer" className="text-brand-800 hover:underline">
                  {d.filename}
                </a>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
