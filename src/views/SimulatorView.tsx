import { useMemo, useState } from 'react';
import { askAcademyGuide } from '../services/aiAdvisor';

type SimInstrument = 'usdt' | 'oro' | 'btc';

const INSTRUMENTS: {
  id: SimInstrument;
  label: string;
  asset: string;
  rate: number;
  risk: 'Bajo' | 'Medio' | 'Alto';
  description: string;
}[] = [
    {
      id: 'usdt',
      label: 'Dólar Protegido (USDT)',
      asset: 'USDT',
      rate: 0.1,
      risk: 'Bajo',
      description: 'Estable frente a la inflación.',
    },
    {
      id: 'oro',
      label: 'Oro Digital (Shoutti)',
      asset: 'Shoutti',
      rate: 0.12,
      risk: 'Medio',
      description: 'Respaldo en oro para equilibrar.',
    },
    {
      id: 'btc',
      label: 'Inversión a Futuro (Bitcoin)',
      asset: 'BTC',
      rate: 0.16,
      risk: 'Alto',
      description: 'Mayor potencial con más variación.',
    },
  ];

const USD_TO_COP = 4200;
const LOCAL_INFLATION_RATE = 0.08;

interface GeneratedResult {
  amount: number;
  months: 3 | 6 | 12;
  finalValue: number;
  localPurchasingPower: number;
  gain: number;
  overallRisk: string;
  investPoints: number[];
  localPoints: number[];
  breakdown: { label: string; usd: number; pct: number }[];
}

interface SimulatorViewProps {
  onApplyPlan?: () => void;
}

export function SimulatorView({ onApplyPlan }: SimulatorViewProps) {
  const [amount, setAmount] = useState<number>(100);
  const [months, setMonths] = useState<3 | 6 | 12>(6);
  const [selectedIds, setSelectedIds] = useState<SimInstrument[]>(['usdt', 'oro']);

  const [result, setResult] = useState<GeneratedResult | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<string>('');
  const [aiSource, setAiSource] = useState<'api' | 'fallback' | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);

  const toggleInstrument = (id: SimInstrument) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((item) => item !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const selectedInstruments = useMemo(
    () => INSTRUMENTS.filter((item) => selectedIds.includes(item.id)),
    [selectedIds],
  );

  const liveSummary = useMemo(() => {
    const avgRate =
      selectedInstruments.reduce((acc, item) => acc + item.rate, 0) /
      selectedInstruments.length;
    const years = months / 12;
    const finalValue = amount * Math.pow(1 + avgRate, years);
    const gain = finalValue - amount;
    const hasHigh = selectedInstruments.some((i) => i.risk === 'Alto');
    const hasMed = selectedInstruments.some((i) => i.risk === 'Medio');
    const overallRisk = hasHigh ? 'Moderado-Alto' : hasMed ? 'Moderado' : 'Bajo';
    return { finalValue, gain, overallRisk };
  }, [amount, months, selectedInstruments]);

  const handleGenerateSimulation = async () => {
    const avgRate =
      selectedInstruments.reduce((acc, item) => acc + item.rate, 0) /
      selectedInstruments.length;
    const years = months / 12;
    const finalValue = amount * Math.pow(1 + avgRate, years);
    const localPurchasingPower = amount * Math.pow(1 - LOCAL_INFLATION_RATE, years);
    const gain = finalValue - amount;

    const steps = [0, 0.33, 0.66, 1];
    const investPoints = steps.map((t) => amount * Math.pow(1 + avgRate, years * t));
    const localPoints = steps.map(
      (t) => amount * Math.pow(1 - LOCAL_INFLATION_RATE, years * t),
    );

    const perOptionUsd = amount / selectedInstruments.length;
    const pct = Math.round(100 / selectedInstruments.length);
    const breakdown = selectedInstruments.map((c) => ({
      label: c.label,
      usd: perOptionUsd,
      pct,
    }));

    setResult({
      amount,
      months,
      finalValue,
      localPurchasingPower,
      gain,
      overallRisk: liveSummary.overallRisk,
      investPoints,
      localPoints,
      breakdown,
    });

    setAiLoading(true);
    const names = selectedInstruments.map((i) => i.label).join(', ');
    const prompt =
      `Un usuario simuló invertir $${amount} USD repartidos en ${names} a ${months} meses. ` +
      `El estimado es $${finalValue.toFixed(2)} USD frente a $${localPurchasingPower.toFixed(2)} USD de poder adquisitivo si lo dejara en moneda local. ` +
      'Explícale en 3 oraciones simples qué pasaría con esa combinación, qué riesgos existen y un buen primer paso práctico.';
    const res = await askAcademyGuide(prompt);
    setAiAnalysis(res.text);
    setAiSource(res.source);
    setAiLoading(false);
  };

    const renderBarChart = (sim: GeneratedResult) => {
      const maxVal = Math.max(sim.finalValue, sim.localPurchasingPower, 1);
      const investPct = Math.round((sim.finalValue / maxVal) * 100);
      const localPct = Math.round((sim.localPurchasingPower / maxVal) * 100);

      return (
            <div className="mt-3 space-y-2.5">
              <div>
                <div className="mb-1 flex justify-between text-xs font-bold">
                  <span className="text-[#0F666E]">Tu inversión</span>
                  <span className="text-[#0F666E]">${sim.finalValue.toFixed(2)} USD</span>
                </div>
                <div className="h-4 w-full overflow-hidden rounded-full bg-marfil">
                  <div
                    className="h-full rounded-full bg-[#0F666E] transition-all"
                    style={{ width: `${investPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs font-bold">
                  <span className="text-coral">Moneda local (sin invertir)</span>
                  <span className="text-coral">${sim.localPurchasingPower.toFixed(2)} USD</span>
                </div>
                <div className="h-4 w-full overflow-hidden rounded-full bg-marfil">
                  <div
                    className="h-full rounded-full bg-coral/85 transition-all"
                    style={{ width: `${localPct}%` }}
                  />
                </div>
              </div>
            </div>
            );
  };

            return (
            <main className="min-h-full w-full max-w-full bg-marfil px-4 pb-8 pt-12 text-petroleo">
              {/* Encabezado */}
              <header className="mb-4">
                <h1 className="text-2xl font-extrabold tracking-tight">
                  Simulador <span className="text-coral">financiero</span>
                </h1>
                <p className="text-xs text-petroleo/75">
                  Elige cuánto simular, repártelo en activos Belo y compara tu proyección.
                </p>
              </header>

              {/* Tarjeta de proyección (solo se actualiza al generar) */}
              <section className="mb-4 rounded-2xl bg-gradient-to-br from-[#0F666E] to-oceano p-4 text-white shadow-sm">
                {result ? (
                  <>
                    <div className="flex items-center justify-between text-xs text-white/80">
                      <span>Proyección en {result.months} meses</span>
                      <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold">
                        Riesgo {result.overallRisk}
                      </span>
                    </div>
                    <div className="mt-1 flex items-baseline justify-between gap-2">
                      <h2 className="text-2xl font-extrabold">
                        ${result.finalValue.toFixed(2)} USD
                      </h2>
                      <span className="rounded-lg bg-menta/25 px-2 py-0.5 text-xs font-bold text-menta">
                        +${result.gain.toFixed(2)} USD
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-white/80">
                      Aprox. COP {Math.round(result.finalValue * USD_TO_COP).toLocaleString('es-CO')}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-xs font-semibold text-white/80">Proyección estimada</p>
                    <h2 className="mt-1 text-lg font-extrabold">
                      Configura tu monto y toca &quot;Generar simulación&quot;
                    </h2>
                  </>
                )}
              </section>

              {/* 1. Un solo input para escoger el dinero */}
              <section className="mb-3 rounded-2xl border border-petroleo/10 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <label htmlFor="sim-amount" className="text-xs font-extrabold">
                    1. ¿Cuánto quieres simular? (USD)
                  </label>
                  <span className="text-[11px] text-petroleo/65">
                    COP {(amount * USD_TO_COP).toLocaleString('es-CO')}
                  </span>
                </div>

                <div className="mt-2 flex items-center rounded-xl border border-petroleo/15 bg-marfil px-3 py-2.5">
                  <span className="mr-1.5 text-sm font-bold text-petroleo/60">$</span>
                  <input
                    id="sim-amount"
                    type="number"
                    min={5}
                    max={100000}
                    value={amount}
                    onChange={(e) => setAmount(Math.max(5, Number(e.target.value) || 5))}
                    className="w-full bg-transparent text-base font-extrabold text-petroleo focus:outline-none"
                  />
                  <span className="text-xs font-bold text-petroleo/60">USD</span>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs font-bold">Plazo</span>
                  <div className="flex gap-1.5">
                    {([3, 6, 12] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMonths(m)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${months === m
                            ? 'bg-[#0F666E] text-white'
                            : 'bg-marfil text-petroleo/75'
                          }`}
                      >
                        {m} meses
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              {/* 2. Reparto personalizable */}
              <section className="mb-4 rounded-2xl border border-petroleo/10 bg-white p-4 shadow-xs">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-xs font-extrabold">2. Reparte en opciones Belo</h2>
                  <span className="text-[11px] font-semibold text-[#0F666E]">
                    ${(amount / selectedInstruments.length).toFixed(0)} USD c/u
                  </span>
                </div>

                <div className="space-y-2">
                  {INSTRUMENTS.map((item) => {
                    const isSelected = selectedIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleInstrument(item.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl border p-2.5 text-left transition ${isSelected
                            ? 'border-[#0F666E] bg-menta/30'
                            : 'border-petroleo/10 bg-marfil/60'
                          }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded text-[10px] font-bold ${isSelected
                                ? 'bg-[#0F666E] text-white'
                                : 'border border-petroleo/30 bg-white'
                              }`}
                          >
                            {isSelected ? '✓' : ''}
                          </span>
                          <div>
                            <p className="text-xs font-extrabold text-petroleo">{item.label}</p>
                            <p className="text-[10px] text-petroleo/70">
                              {item.description} · Riesgo {item.risk}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-xs font-extrabold text-[#0F666E]">
                          ~{(item.rate * 100).toFixed(0)}%
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Botón Generar simulación */}
              <button
                type="button"
                onClick={handleGenerateSimulation}
                className="mb-4 w-full rounded-2xl bg-[#0F666E] py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-oceano"
              >
                Generar simulación →
              </button>

              {/* Resultados generados debajo del botón */}
              {result && (
                    <div className="space-y-3">
                      <section className="rounded-2xl border border-petroleo/10 bg-white p-4 shadow-xs">
                        <h3 className="text-sm font-extrabold">Comparación a {result.months} meses</h3>
                        {renderBarChart(result)}

                        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-petroleo/10 pt-2.5">
                          {result.breakdown.map((b) => (
                            <span
                              key={b.label}
                              className="rounded-lg bg-marfil px-2.5 py-1 text-[11px] font-semibold text-petroleo"
                            >
                              {b.label}: <strong>${b.usd.toFixed(0)}</strong> ({b.pct}%)
                            </span>
                          ))}
                        </div>
                      </section>

                        {/* Explicación IA */}
                        <section className="rounded-2xl bg-gradient-to-br from-[#0F666E] to-oceano p-4 text-white shadow-sm">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold">Explicación con IA</span>
                            {aiSource && (
                              <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold">
                                {aiSource === 'api' ? 'IA en vivo' : 'Respaldo local'}
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-white/90">
                            {aiLoading ? 'Analizando tu simulación con IA...' : aiAnalysis}
                          </p>
                        </section>

                      <button
                        type="button"
                        onClick={() => onApplyPlan?.()}
                        className="w-full rounded-2xl border border-[#0F666E] bg-white py-3 text-xs font-extrabold text-[#0F666E] transition hover:bg-menta/40"
                      >
                        Llevar este plan a Invertir →
                      </button>
                    </div>
      )}
                  </main>
                  );
}
