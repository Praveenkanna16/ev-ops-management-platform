import { useEffect, useState } from 'react';
import { ShieldCheck, Sparkles } from 'lucide-react';
import api from '../lib/api';
import { Button, EmptyState, LoadingBlock, Panel, TextArea } from '../components/ui';

const SUGGESTIONS = [
  'Which dealers are behind on target this month?',
  'Show SLA breaches in the South region',
  'Which vehicles have battery SoH below 85%?',
  'Summarize warranty claim approval rates',
  'How is the UltraTech Cement fleet health?',
];

export default function AskPage() {
  const [question, setQuestion] = useState(SUGGESTIONS[0]);
  const [result, setResult] = useState(null);
  const [tools, setTools] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/ai/tools').then((res) => setTools(res.data.tools || []));
  }, []);

  const ask = async (e) => {
    e?.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/ai/ask', { question });
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Ask failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">AI-assisted ops</p>
        <h1 className="font-display mt-1 text-3xl font-bold text-ink">Ask VoltPulse</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Natural language in → whitelisted Mongo aggregation out. The model never writes queries
          that we execute. That is the core safety design for this JD.
        </p>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <Panel title="Question">
          <form onSubmit={ask} className="space-y-4">
            <TextArea rows={4} value={question} onChange={(e) => setQuestion(e.target.value)} />
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setQuestion(s)}
                  className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-left text-xs text-ink hover:border-brand-300 hover:bg-brand-50"
                >
                  {s}
                </button>
              ))}
            </div>
            {error && <p className="text-sm text-rose-700">{error}</p>}
            <Button type="submit" disabled={loading}>
              <Sparkles className="h-4 w-4" />
              {loading ? 'Routing & validating…' : 'Ask'}
            </Button>
          </form>
        </Panel>

        <Panel title="Tool whitelist" subtitle="Only these functions can run">
          <ul className="space-y-2">
            {tools.map((t) => (
              <li key={t.name} className="rounded-xl border border-line px-3 py-2">
                <p className="font-mono text-xs font-semibold text-brand-800">{t.name}</p>
                <p className="mt-0.5 text-xs text-muted">{t.description}</p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {loading && <LoadingBlock label="Selecting tool, sanitizing args, running aggregation…" />}

      {result && !loading && (
        <div className="space-y-5 animate-[fadeUp_0.45s_ease]">
          <Panel
            title="Validation report"
            subtitle="What interviewers should hear you explain"
            action={
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
                <ShieldCheck className="h-3.5 w-3.5" />
                Safe path
              </span>
            }
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['Routing', result.routingMode],
                ['Tool used', result.toolUsed],
                ['Raw LLM query?', result.validation.rawQueryExecuted ? 'YES (bad)' : 'No'],
                ['Args sanitized', result.validation.argsSanitized ? 'Yes' : 'No'],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-surface px-3 py-2">
                  <p className="text-[11px] uppercase tracking-wide text-muted">{k}</p>
                  <p className="mt-1 font-mono text-sm font-medium text-ink">{v}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 whitespace-pre-wrap rounded-xl border border-brand-100 bg-brand-50/50 p-4 text-sm leading-relaxed text-ink">
              {result.answer}
            </p>
            <p className="mt-3 text-xs text-muted">{result.validation.note}</p>
          </Panel>

          <Panel title="Result rows" subtitle={`Args: ${JSON.stringify(result.args)}`}>
            {!result.data?.length ? (
              <EmptyState title="No rows returned" body="Try another question or widen filters." />
            ) : (
              <div className="overflow-x-auto">
                <pre className="max-h-96 overflow-auto rounded-xl bg-ink p-4 text-xs leading-relaxed text-emerald-100">
                  {JSON.stringify(result.data, null, 2)}
                </pre>
              </div>
            )}
            {result.summary && (
              <p className="mt-3 text-sm text-muted">Summary: {JSON.stringify(result.summary)}</p>
            )}
          </Panel>
        </div>
      )}

      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
