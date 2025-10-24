import React, { useMemo, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';

// -------------------------
// Math helpers
// -------------------------
function factorial(n: number): number {
  if (n < 0) throw new Error('factorial domain error');
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return f;
}

function erlangC(lambda: number, mu: number, c: number): { P0: number; Pw: number } | null {
  if (c < 1 || lambda <= 0 || mu <= 0) return null;
  const a = lambda / mu;
  const rho = lambda / (c * mu);
  if (rho >= 1) return null; // unstable

  let sum = 0;
  for (let n = 0; n < c; n++) sum += Math.pow(a, n) / factorial(n);
  const tail = Math.pow(a, c) / factorial(c) * (1 / (1 - rho));
  const denom = sum + tail;
  const P0 = 1 / denom;
  const Pw = (Math.pow(a, c) / factorial(c)) * (1 / (1 - rho)) * P0;
  return { P0, Pw };
}

function mm1(lambda: number, mu: number) {
  if (lambda <= 0 || mu <= 0) return null;
  const rho = lambda / mu;
  if (rho >= 1) return null;
  const P0 = 1 - rho;
  const L = rho / (1 - rho);
  const Lq = Math.pow(rho, 2) / (1 - rho);
  const W = 1 / (mu - lambda);
  const Wq = rho / (mu - lambda);
  return { rho, P0, L, Lq, W, Wq };
}

function mmc(lambda: number, mu: number, c: number) {
  if (lambda <= 0 || mu <= 0 || c < 1) return null;
  const rho = lambda / (c * mu);
  if (rho >= 1) return null;
  const ec = erlangC(lambda, mu, c);
  if (!ec) return null;
  const { P0, Pw } = ec;
  const Lq = (Pw * rho) / (1 - rho);
  const L = Lq + lambda / mu;
  const Wq = Lq / lambda;
  const W = Wq + 1 / mu;
  return { rho, P0, Pw, L, Lq, W, Wq };
}

function Metric({ name, value }: { name: string; value: number }) {
  return (
    <div style={{ padding: '12px', borderRadius: 12, border: '1px solid #e5e7eb', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
      <div style={{ fontSize: 12, color: '#6b7280' }}>{name}</div>
      <div style={{ fontSize: 22, fontWeight: 600, marginTop: 4 }}>{Number.isFinite(value) ? value.toPrecision(6) : '–'}</div>
    </div>
  );
}

export default function App() {
  const [model, setModel] = useState<'mm1' | 'mmc'>('mm1');
  const [lambda, setLambda] = useState(4);
  const [mu, setMu] = useState(6);
  const [c, setC] = useState(2);

  const metrics = useMemo(() => {
    return model === 'mm1' ? mm1(lambda, mu) : mmc(lambda, mu, c);
  }, [model, lambda, mu, c]);

  const unstable = useMemo(() => {
    if (lambda <= 0 || mu <= 0) return true;
    return model === 'mm1' ? lambda >= mu : lambda >= c * mu;
  }, [model, lambda, mu, c]);

  const chartData = useMemo(() => {
    if (!metrics) return [] as { name: string; value: number }[];
    const pairs: [string, number][] = [];
    if (model === 'mmc') pairs.push(['Pw (prob wait)', (metrics as any).Pw]);
    pairs.push(['ρ utilization', (metrics as any).rho]);
    pairs.push(['P0 empty', (metrics as any).P0]);
    pairs.push(['L system', (metrics as any).L]);
    pairs.push(['Lq queue', (metrics as any).Lq]);
    pairs.push(['W time in system', (metrics as any).W]);
    pairs.push(['Wq wait in queue', (metrics as any).Wq]);
    return pairs.map(([name, value]) => ({ name, value }));
  }, [metrics, model]);

  return (
    <div style={{ minHeight: '100vh', padding: 24, background: 'white' }}>
      <div style={{ maxWidth: 1000, margin: '0 auto', display: 'grid', gap: 16 }}>
        <h1 style={{ fontSize: 32, fontWeight: 800 }}>⏳ Queueing Calculator</h1>
        <p style={{ color: '#6b7280' }}>Interactive M/M/1 and M/M/c metrics. Keep units consistent for λ and μ.</p>

        <div style={{ border: '1px solid #e5e7eb', borderRadius: 16, padding: 16 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>Model & Parameters</h2>

          <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 12 }}>
            <label><input type="radio" checked={model==='mm1'} onChange={() => setModel('mm1')} /> M/M/1</label>
            <label><input type="radio" checked={model==='mmc'} onChange={() => setModel('mmc')} /> M/M/c</label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
            <div>
              <label htmlFor="lambda">Arrival rate λ</label>
              <input id="lambda" type="number" step="0.1" value={lambda} onChange={e => setLambda(parseFloat(e.target.value))}
                style={{ width: '100%', padding: 8, borderRadius: 8, border: '1px solid #e5e7eb' }} />
            </div>
            <div>
              <label htmlFor="mu">Service rate μ per server</label>
              <input id="mu" type="number" step="0.1" value={mu} onChange={e => setMu(parseFloat(e.target.value))}
                style={{ width: '100%', padding: 8, borderRadius: 8, border: '1px solid #e5e7eb' }} />
            </div>
            {model === 'mmc' && (
              <div>
                <label htmlFor="c">Servers c</label>
                <input id="c" type="number" step="1" value={c} onChange={e => setC(Math.max(1, Math.round(parseFloat(e.target.value) || 1)))}
                  style={{ width: '100%', padding: 8, borderRadius: 8, border: '1px solid #e5e7eb' }} />
              </div>
            )}
          </div>

          <div style={{ fontSize: 12, color: '#6b7280', marginTop: 8 }}>
            Stability: M/M/1 requires λ &lt; μ; M/M/c requires λ &lt; c·μ.
          </div>
        </div>

        {unstable && (
          <div style={{ border: '1px solid #fde68a', background: '#fffbeb', color: '#92400e', borderRadius: 16, padding: 12 }}>
            Inputs indicate an <strong>unstable</strong> system. Ensure λ &lt; μ (M/M/1) or λ &lt; c·μ (M/M/c).
          </div>
        )}

        {metrics && !unstable && (
          <div style={{ border: '1px solid #e5e7eb', borderRadius: 16, padding: 16 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>Results</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12 }}>
              {'Pw' in metrics && <Metric name='Pw (prob wait)' value={(metrics as any).Pw} />}
              <Metric name='ρ (utilization)' value={metrics.rho} />
              <Metric name='P0 (empty system)' value={metrics.P0} />
              <Metric name='L (avg in system)' value={metrics.L} />
              <Metric name='Lq (avg in queue)' value={metrics.Lq} />
              <Metric name='W (avg time in system)' value={metrics.W} />
              <Metric name='Wq (avg wait in queue)' value={metrics.Wq} />
            </div>

            <div style={{ width: '100%', height: 300, marginTop: 16 }}>
              <ResponsiveContainer width='100%' height='100%'>
                <BarChart data={chartData}>
                  <XAxis dataKey='name' interval={0} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey='value' />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div style={{ marginTop: 12 }}>
              {model === 'mm1' ? (
                <>
                  <h3>M/M/1 formulas</h3>
                  <ul>
                    <li>ρ = λ / μ</li>
                    <li>P0 = 1 − ρ</li>
                    <li>L = ρ / (1 − ρ), Lq = ρ² / (1 − ρ)</li>
                    <li>W = 1 / (μ − λ), Wq = ρ / (μ − λ)</li>
                  </ul>
                </>
              ) : (
                <>
                  <h3>M/M/c formulas</h3>
                  <p>Let a = λ/μ and ρ = λ / (c·μ).</p>
                  <ul>
                    <li>P0 = [∑(n=0..c−1) aⁿ/n! + aᶜ/(c!) · 1/(1−ρ)]⁻¹</li>
                    <li>Pw = aᶜ/(c!) · 1/(1−ρ) · P0</li>
                    <li>Lq = Pw·ρ / (1 − ρ)</li>
                    <li>L = Lq + λ/μ</li>
                    <li>Wq = Lq / λ, W = Wq + 1/μ</li>
                  </ul>
                </>
              )}
            </div>
          </div>
        )}

        <div style={{ fontSize: 12, color: '#6b7280' }}>Made with React + Vite + Recharts. Units must be consistent.</div>
      </div>
    </div>
  );
}
