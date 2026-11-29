import { useMemo, useState } from 'react';
import { askAcademyGuide } from '../services/aiAdvisor';
import { ContextualGuide, GuideHelpButton } from '../components/preferences/ContextualGuide';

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
  totalContributed: number;
  months: 3 | 6 | 12;
  finalValue: number;
  localPurchasingPower: number;
  gain: number;
  overallRisk: string;
  investPoints: number[];
  localPoints: number[];
  breakdown: { label: string; usd: number; pct: number }[];
}

export interface ImportedPlan {
  amountUsd: number;
  mix: {
    dolar: number;
    oro: number;
    futuro: number;
    pesos: number;
  };
}

interface SimulatorViewProps {
  onApplyPlan?: (plan: ImportedPlan) => void;
  onBack?: () => void;
}

export function SimulatorView({ onApplyPlan, onBack }: SimulatorViewProps) {
  const [amountText, setAmountText] = useState<string>('100');
  const [addMonthly, setAddMonthly] = useState<boolean>(false);
  const [monthlyText, setMonthlyText] = useState<string>('20');
  const [months, setMonths] = useState<3 | 6 | 12>(6);
  const [selectedIds, setSelectedIds] = useState<SimInstrument[]>(['usdt', 'oro']);

  const amount = Math.max(0, Number(amountText) || 0);
  const monthlyAmount = Math.max(0, Number(monthlyText) || 0);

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
    const monthlyRate = Math.pow(1 + avgRate, 1 / 12) - 1;
    const monthlyInf = Math.pow(1 - LOCAL_INFLATION_RATE, 1 / 12) - 1;
    const extra = addMonthly ? monthlyAmount : 0;

    let finalValue = amount;
    let localPurchasingPower = amount;
    for (let m = 0; m < months; m++) {
      finalValue = finalValue * (1 + monthlyRate) + extra;
      localPurchasingPower = localPurchasingPower * (1 + monthlyInf) + extra;
    }

    const totalContributed = amount + extra * months;
    const gain = finalValue - totalContributed;

    const years = months / 12;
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
      totalContributed,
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
    const monthlyNote =
      addMonthly && monthlyAmount > 0
        ? ` más un aporte mensual de $${monthlyAmount} USD`
        : '';
    const prompt =
      `Un usuario simuló invertir $${amount} USD${monthlyNote} repartidos en ${names} a ${months} meses. ` +
      `El estimado es $${finalValue.toFixed(2)} USD frente a $${localPurchasingPower.toFixed(2)} USD de poder adquisitivo si lo dejara en moneda local. ` +
      'Explícale en 3 oraciones simples qué pasaría con esa combinación (incluyendo el efecto del aporte mensual si aplica) y un buen primer paso práctico.';
    const res = await askAcademyGuide(prompt);
    setAiAnalysis(res.text);
    setAiSource(res.source);
    setAiLoading(false);
  };

  const renderBarChart = (sim: GeneratedResult) => {
    const minVal =
      Math.min(sim.finalValue, sim.totalContributed, sim.localPurchasingPower) * 0.85;
    const maxVal = Math.max(
      sim.finalValue,
      sim.totalContributed,
      sim.localPurchasingPower,
      minVal + 1,
    );
    const span = Math.max(1, maxVal - minVal);
    const toPct = (v: number) => Math.max(12, Math.round(((v - minVal) / span) * 100));

    const investPct = toPct(sim.finalValue);
    const contribPct = toPct(sim.totalContributed);
    const localPct = toPct(sim.localPurchasingPower);

    return (
      <div className="mt-3 space-y-2.5">
        <div>
          <div className="mb-1 flex justify-between text-xs font-bold">
            <span className="text-petroleo">Tu inversión</span>
            <span className="text-petroleo">${sim.finalValue.toFixed(2)} USD</span>
          </div>
          <div className="h-4 w-full overflow-hidden rounded-full bg-marfil">
            <div
              className="h-full rounded-full bg-petroleo transition-all"
              style={{ width: `${investPct}%` }}
            />
          </div>
        </div>

        <div>
          <div className="mb-1 flex justify-between text-xs font-bold">
            <span className="text-oceano">Total aportado (tu plata)</span>
            <span className="text-oceano">${sim.totalContributed.toFixed(2)} USD</span>
          </div>
          <div className="h-4 w-full overflow-hidden rounded-full bg-marfil">
            <div
              className="h-full rounded-full bg-oceano/45 transition-all"
              style={{ width: `${contribPct}%` }}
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
    <main className="min-h-full w-full max-w-full overflow-x-clip bg-marfil px-4 pb-8 pt-4 text-petroleo">
      <ContextualGuide module="simulator" />
      {/* Encabezado */}
      <header className="mb-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          {onBack && (
            <button type="button" onClick={onBack} className="min-h-9 rounded-full border border-petroleo/10 bg-white px-3 text-xs font-bold text-petroleo">
              ← Inicio
            </button>
          )}
          <GuideHelpButton module="simulator" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          Simulador <span className="text-coral">financiero</span>
        </h1>
        <p className="text-xs text-petroleo/75">
          Elige cuánto simular, repártelo en activos Belo y compara tu proyección.
        </p>
      </header>

      {/* Tarjeta de proyección (solo se actualiza al generar) */}
      <section className="mb-4 rounded-2xl bg-gradient-to-br from-petroleo to-oceano p-4 text-white shadow-sm">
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
            min={0}
            max={100000}
            value={amountText}
            onChange={(e) => setAmountText(e.target.value)}
            className="w-full bg-transparent text-base font-extrabold text-petroleo focus:outline-none"
          />
          <span className="text-xs font-bold text-petroleo/60">USD</span>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-petroleo/10 pt-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-petroleo">
            <input
              type="checkbox"
              checked={addMonthly}
              onChange={(e) => setAddMonthly(e.target.checked)}
              className="h-4 w-4 accent-petroleo"
            />
            ¿Sumar aporte mensual?
          </label>
          {addMonthly && (
            <div className="flex items-center rounded-xl border border-petroleo/15 bg-marfil px-2.5 py-1">
              <span className="mr-1 text-xs font-bold text-petroleo/60">+$</span>
              <input
                type="number"
                min={0}
                max={5000}
                value={monthlyText}
                onChange={(e) => setMonthlyText(e.target.value)}
                className="w-16 bg-transparent text-xs font-extrabold text-petroleo focus:outline-none"
              />
              <span className="text-[10px] font-bold text-petroleo/60">/mes</span>
            </div>
          )}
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
                  ? 'bg-petroleo text-white'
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
          <h2 className="text-xs font-extrabold">2. Reparte en opciones</h2>
          <span className="text-[11px] font-semibold text-petroleo">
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
                  ? 'border-petroleo bg-menta/30'
                  : 'border-petroleo/10 bg-marfil/60'
                  }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded text-[10px] font-bold ${isSelected
                      ? 'bg-petroleo text-white'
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
                <span className="shrink-0 text-xs font-extrabold text-petroleo">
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
        className="mb-4 w-full rounded-2xl bg-petroleo py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-oceano"
      >
        Generar simulación →
      </button>

      {/* Resultados generados debajo del botón */}
      {result && (
        <div className="space-y-3">
          <section className="rounded-2xl border border-petroleo/10 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold">Comparación a {result.months} meses</h3>
              <span className="rounded-full bg-menta px-2.5 py-0.5 text-[11px] font-extrabold text-petroleo">
                +${(result.finalValue - result.localPurchasingPower).toFixed(2)} USD a favor
              </span>
            </div>
            {renderBarChart(result)}

            <div className="mt-3 border-t border-petroleo/10 pt-3">
              <p className="mb-2 text-[11px] font-bold text-petroleo/75">
                Detalle de tu reparto:
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                {result.breakdown.map((b) => (
                  <div
                    key={b.label}
                    className="flex items-center justify-between rounded-xl bg-marfil px-3 py-2 text-xs"
                  >
                    <span className="font-bold text-petroleo">{b.label}</span>
                    <span className="font-extrabold text-oceano">
                      ${b.usd.toFixed(0)} USD ({b.pct}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Explicación IA */}
          <section className="rounded-2xl bg-gradient-to-br from-petroleo to-oceano p-4 text-white shadow-sm">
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
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[
                '¿Qué pasa si retiro antes?',
                '¿Por qué pierdo en moneda local?',
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={aiLoading}
                  onClick={async () => {
                    setAiLoading(true);
                    const res = await askAcademyGuide(q);
                    setAiAnalysis(res.text);
                    setAiSource(res.source);
                    setAiLoading(false);
                  }}
                  className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold text-white transition hover:bg-white/25 disabled:opacity-60"
                >
                  {q}
                </button>
              ))}
            </div>
          </section>

          <button
            type="button"
            onClick={() => {
              const count = selectedInstruments.length;
              const basePct = Math.floor(100 / count);
              const rem = 100 - basePct * count;
              const mix = {
                dolar: selectedIds.includes('usdt') ? basePct + rem : 0,
                oro: selectedIds.includes('oro') ? basePct : 0,
                futuro: selectedIds.includes('btc') ? basePct : 0,
                pesos: 0,
              };
              onApplyPlan?.({ amountUsd: amount, mix });
            }}
            className="w-full rounded-2xl border border-petroleo bg-white py-3 text-xs font-extrabold text-petroleo transition hover:bg-menta/40"
          >
            Llevar este plan a Invertir →
          </button>
        </div>
      )}
    </main>
  );
}
