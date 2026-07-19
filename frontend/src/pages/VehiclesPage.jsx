import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../lib/api';
import { formatDate, statusTone } from '../lib/format';
import { Badge, EmptyState, Input, LoadingBlock, Panel, Select } from '../components/ui';

export function VehiclesPage() {
  const [data, setData] = useState([]);
  const [q, setQ] = useState('');
  const [productLine, setProductLine] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const { data: res } = await api.get('/vehicles', {
          params: { q, productLine, limit: 40 },
        });
        if (!cancelled) setData(res.data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [q, productLine]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">Fleet</p>
        <h1 className="font-display mt-1 text-3xl font-bold text-ink">Fleet & battery health</h1>
        <p className="mt-1 text-sm text-muted">
          Battery is a first-class concern — 10 kWh Montra packs, enterprise Rhino fleets, and AMC windows.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
        <Input placeholder="VIN, customer, fleet account…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select value={productLine} onChange={(e) => setProductLine(e.target.value)}>
          <option value="">All lines</option>
          {['Montra', 'Cellestial', 'Rhino'].map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </Select>
      </div>

      <Panel>
        {loading ? (
          <LoadingBlock />
        ) : data.length === 0 ? (
          <EmptyState title="No vehicles found" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                  <th className="pb-3 font-semibold">VIN</th>
                  <th className="pb-3 font-semibold">Line / Model</th>
                  <th className="pb-3 font-semibold">Customer</th>
                  <th className="pb-3 font-semibold">SoH</th>
                  <th className="pb-3 font-semibold">Cycles</th>
                  <th className="pb-3 font-semibold">Warranty</th>
                  <th className="pb-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.map((v) => (
                  <tr key={v._id} className="border-b border-line/70 last:border-0">
                    <td className="py-3">
                      <Link to={`/vehicles/${v._id}`} className="font-medium text-brand-800 hover:underline">
                        {v.vin}
                      </Link>
                      <p className="text-xs text-muted">{v.dealer?.name}</p>
                    </td>
                    <td className="py-3">
                      <p>{v.productLine}</p>
                      <p className="text-xs text-muted">{v.model}</p>
                    </td>
                    <td className="py-3">
                      <p>{v.customerName}</p>
                      {v.fleetAccount && <p className="text-xs text-muted">{v.fleetAccount}</p>}
                    </td>
                    <td className="py-3">
                      <span
                        className={
                          v.latestSoh < 80
                            ? 'font-semibold text-rose-700'
                            : v.latestSoh < 90
                              ? 'text-amber-700'
                              : 'text-teal-800'
                        }
                      >
                        {v.latestSoh}%
                      </span>
                    </td>
                    <td className="py-3 tabular-nums">{v.chargeCycles}</td>
                    <td className="py-3 text-xs">
                      <p>W: {formatDate(v.warrantyExpiresAt)}</p>
                      <p className="text-muted">AMC: {formatDate(v.amcExpiresAt)}</p>
                    </td>
                    <td className="py-3">
                      <Badge tone={statusTone[v.status]}>{v.status}</Badge>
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

export function VehicleDetailPage() {
  const { id } = useParams();
  const [vehicle, setVehicle] = useState(null);
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [v, t] = await Promise.all([
          api.get(`/vehicles/${id}`),
          api.get(`/vehicles/${id}/telemetry`),
        ]);
        if (cancelled) return;
        setVehicle(v.data);
        setReadings(
          (t.data.readings || []).map((r) => ({
            ...r,
            label: new Date(r.recordedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
          }))
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) return <LoadingBlock />;
  if (!vehicle) return <EmptyState title="Vehicle not found" />;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/vehicles" className="text-sm font-medium text-brand-700 hover:underline">
          ← Fleet
        </Link>
        <h1 className="font-display mt-2 text-3xl font-bold text-ink">{vehicle.vin}</h1>
        <p className="text-sm text-muted">
          {vehicle.productLine} · {vehicle.model} · {vehicle.dealer?.name}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Panel>
          <p className="text-xs uppercase tracking-wide text-muted">Battery SoH</p>
          <p className="font-display mt-1 text-3xl font-bold">{vehicle.latestSoh}%</p>
        </Panel>
        <Panel>
          <p className="text-xs uppercase tracking-wide text-muted">Est. range</p>
          <p className="font-display mt-1 text-3xl font-bold">{vehicle.latestRangeKm} km</p>
        </Panel>
        <Panel>
          <p className="text-xs uppercase tracking-wide text-muted">Charge cycles</p>
          <p className="font-display mt-1 text-3xl font-bold">{vehicle.chargeCycles}</p>
        </Panel>
        <Panel>
          <p className="text-xs uppercase tracking-wide text-muted">Pack</p>
          <p className="font-display mt-1 text-3xl font-bold">{vehicle.batteryCapacityKwh} kWh</p>
        </Panel>
      </div>

      <Panel title="SoH trend (simulated telemetry)" subtitle="Weekly seed readings — honest demo data">
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={readings}>
              <CartesianGrid strokeDasharray="3 3" stroke="#d7e3df" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis domain={[60, 100]} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Line type="monotone" dataKey="batterySoh" stroke="#0f766e" strokeWidth={2.5} name="SoH %" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Panel>
    </div>
  );
}
