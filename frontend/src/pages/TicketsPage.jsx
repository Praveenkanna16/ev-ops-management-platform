import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../lib/api';
import { formatDate, priorityTone, statusTone } from '../lib/format';
import { Badge, Button, EmptyState, Input, LoadingBlock, Panel, Select, TextArea } from '../components/ui';

export function TicketsPage() {
  const [data, setData] = useState([]);
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [vehicles, setVehicles] = useState([]);
  const [form, setForm] = useState({
    vehicleId: '',
    title: '',
    description: '',
    priority: 'medium',
    category: 'battery',
  });

  const load = async () => {
    setLoading(true);
    try {
      const { data: res } = await api.get('/tickets', { params: { status, q, limit: 40 } });
      setData(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [status, q]);

  useEffect(() => {
    if (!showCreate) return;
    api.get('/vehicles', { params: { limit: 50 } }).then((res) => setVehicles(res.data.data));
  }, [showCreate]);

  const create = async (e) => {
    e.preventDefault();
    await api.post('/tickets', form);
    setShowCreate(false);
    setForm({ vehicleId: '', title: '', description: '', priority: 'medium', category: 'battery' });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">Service</p>
          <h1 className="font-display mt-1 text-3xl font-bold text-ink">Service tickets</h1>
          <p className="mt-1 text-sm text-muted">SLA-tracked cases across warranty and AMC obligations.</p>
        </div>
        <Button onClick={() => setShowCreate((v) => !v)}>{showCreate ? 'Cancel' : 'New ticket'}</Button>
      </div>

      {showCreate && (
        <Panel title="Create service ticket">
          <form onSubmit={create} className="grid gap-3 md:grid-cols-2">
            <Select
              label="Vehicle"
              value={form.vehicleId}
              onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}
              required
            >
              <option value="">Select VIN</option>
              {vehicles.map((v) => (
                <option key={v._id} value={v._id}>
                  {v.vin} — {v.productLine}
                </option>
              ))}
            </Select>
            <Select
              label="Priority"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              {['low', 'medium', 'high', 'critical'].map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
            <Input
              label="Title"
              className="md:col-span-2"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
            <TextArea
              label="Description"
              className="md:col-span-2"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
            />
            <div className="md:col-span-2">
              <Button type="submit">Create ticket</Button>
            </div>
          </form>
        </Panel>
      )}

      <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
        <Input placeholder="Ticket ID, VIN, title…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {['open', 'assigned', 'in_progress', 'waiting_parts', 'resolved', 'closed'].map((s) => (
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
          <EmptyState title="No tickets" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                  <th className="pb-3 font-semibold">Ticket</th>
                  <th className="pb-3 font-semibold">VIN</th>
                  <th className="pb-3 font-semibold">Priority</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 font-semibold">SLA due</th>
                  <th className="pb-3 font-semibold">Dealer</th>
                </tr>
              </thead>
              <tbody>
                {data.map((t) => (
                  <tr key={t._id} className="border-b border-line/70 last:border-0">
                    <td className="py-3">
                      <Link to={`/tickets/${t._id}`} className="font-medium text-brand-800 hover:underline">
                        {t.ticketId}
                      </Link>
                      <p className="text-xs text-muted">{t.title}</p>
                    </td>
                    <td className="py-3 font-mono text-xs">{t.vin}</td>
                    <td className={`py-3 capitalize ${priorityTone[t.priority]}`}>{t.priority}</td>
                    <td className="py-3">
                      <Badge tone={statusTone[t.status]}>{t.status}</Badge>
                    </td>
                    <td className="py-3">
                      <span className={t.isSlaBreached ? 'font-medium text-rose-700' : ''}>
                        {formatDate(t.slaDueAt)}
                      </span>
                    </td>
                    <td className="py-3">{t.dealer?.name}</td>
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

export function TicketDetailPage() {
  const { id } = useParams();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState('');

  const load = async () => {
    const { data } = await api.get(`/tickets/${id}`);
    setTicket(data);
    setStatus(data.status);
  };

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [id]);

  const updateStatus = async () => {
    await api.patch(`/tickets/${id}`, { status });
    await load();
  };

  const upload = async (e) => {
    e.preventDefault();
    if (!file) return;
    const body = new FormData();
    body.append('file', file);
    await api.post(`/tickets/${id}/attachments`, body);
    setFile(null);
    await load();
  };

  if (loading) return <LoadingBlock />;
  if (!ticket) return <EmptyState title="Ticket not found" />;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/tickets" className="text-sm font-medium text-brand-700 hover:underline">
          ← Service
        </Link>
        <h1 className="font-display mt-2 text-3xl font-bold text-ink">{ticket.ticketId}</h1>
        <p className="text-sm text-muted">{ticket.title}</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_0.8fr]">
        <Panel title="Case details">
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted">VIN</dt>
              <dd className="font-medium">{ticket.vin}</dd>
            </div>
            <div>
              <dt className="text-muted">Product line</dt>
              <dd className="font-medium">{ticket.productLine}</dd>
            </div>
            <div>
              <dt className="text-muted">Priority</dt>
              <dd className={`capitalize ${priorityTone[ticket.priority]}`}>{ticket.priority}</dd>
            </div>
            <div>
              <dt className="text-muted">SLA due</dt>
              <dd className={ticket.isSlaBreached ? 'font-semibold text-rose-700' : ''}>
                {formatDate(ticket.slaDueAt)}
                {ticket.isSlaBreached ? ' · breached' : ''}
              </dd>
            </div>
          </dl>
          <p className="mt-4 rounded-xl bg-surface p-4 text-sm leading-relaxed text-ink">{ticket.description}</p>
        </Panel>

        <div className="space-y-5">
          <Panel title="Update status">
            <Select value={status} onChange={(e) => setStatus(e.target.value)}>
              {['open', 'assigned', 'in_progress', 'waiting_parts', 'resolved', 'closed'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            <Button className="mt-3 w-full" onClick={updateStatus}>
              Save
            </Button>
          </Panel>

          <Panel title="Attachments" subtitle="Photos / docs (local or Cloudinary)">
            <form onSubmit={upload} className="space-y-3">
              <input type="file" accept="image/*,.pdf" onChange={(e) => setFile(e.target.files?.[0])} />
              <Button type="submit" variant="secondary" disabled={!file}>
                Upload
              </Button>
            </form>
            <ul className="mt-4 space-y-2 text-sm">
              {(ticket.attachments || []).map((a, i) => (
                <li key={`${a.url}-${i}`}>
                  <a href={a.url} target="_blank" rel="noreferrer" className="text-brand-800 hover:underline">
                    {a.filename}
                  </a>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}
