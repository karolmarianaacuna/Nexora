import { useEffect, useMemo, useState } from 'react';
import {
  askAcademyGuide,
  type RiskProfile,
} from '../services/aiAdvisor';
import type { ImportedPlan } from './SimulatorView';
import { ContextualGuide, GuideHelpButton } from '../components/preferences/ContextualGuide';

type HorizonKey = '6m' | '1a' | '3a';

interface ScenarioConfig {
  id: RiskProfile;
  title: string;
  subtitle: string;
  annualRate: number;
  rangeByHorizon: Record<HorizonKey, string>;
  accentBg: string;
  accentBorder: string;
}

const SCENARIOS: ScenarioConfig[] = [
  {
    id: 'conservador',
    title: 'Conservador',
    subtitle: 'Prioriza estabilidad de tu dinero.',
    annualRate: 0.06,
    rangeByHorizon: {
      '6m': '+2% a +4%',
      '1a': '+5% a +7%',
      '3a': '+8% a +12%',
    },
    accentBg: 'bg-menta/45',
    accentBorder: 'border-petroleo',
  },
  {
    id: 'moderado',
    title: 'Moderado',
    subtitle: 'Equilibra crecimiento y riesgo.',
    annualRate: 0.1,
    rangeByHorizon: {
      '6m': '+4% a +7%',
      '1a': '+9% a +13%',
      '3a': '+18% a +30%',
    },
    accentBg: 'bg-sky-50',
    accentBorder: 'border-oceano',
  },
  {
    id: 'dinamico',
    title: 'Dinámico',
    subtitle: 'Busca mayor crecimiento con variación.',
    annualRate: 0.15,
    rangeByHorizon: {
      '6m': '+6% a +12%',
      '1a': '+12% a +22%',
      '3a': '+35% a +55%',
    },
    accentBg: 'bg-salmon/20',
    accentBorder: 'border-coral',
  },
];

const DEFAULT_MIX_BY_PROFILE: Record<
  RiskProfile,
  { dolar: number; oro: number; futuro: number; pesos: number }
> = {
  conservador: { dolar: 70, oro: 10, futuro: 5, pesos: 15 },
  moderado: { dolar: 50, oro: 20, futuro: 15, pesos: 15 },
  dinamico: { dolar: 45, oro: 20, futuro: 25, pesos: 10 },
};

const HORIZON_MONTHS: Record<HorizonKey, number> = {
  '6m': 6,
  '1a': 12,
  '3a': 36,
};

const HORIZON_LABELS: Record<HorizonKey, string> = {
  '6m': '6 meses',
  '1a': '1 año',
  '3a': '3 años',
};

const USD_TO_COP = 4200;

interface InvestmentsViewProps {
  initialPlan?: ImportedPlan | null
  onBack?: () => void
  onOpenSimulator?: () => void
  onOpenAcademy?: () => void
}

export function InvestmentsView({
  initialPlan,
  onBack,
  onOpenSimulator,
  onOpenAcademy,
}: InvestmentsViewProps) {
  const [amountText, setAmountText] = useState<string>(
    String(initialPlan?.amountUsd ?? 100),
  );
  const amountUsd = Math.max(0, Number(amountText) || 0);
  const [mix, setMix] = useState(
    initialPlan?.mix ?? {
      dolar: 50,
      oro: 20,
      futuro: 15,
      pesos: 15,
    },
  );

  useEffect(() => {
    if (initialPlan) {
      setAmountText(String(initialPlan.amountUsd));
      setMix(initialPlan.mix);
    }
  }, [initialPlan]);

  const [generated, setGenerated] = useState<boolean>(false);
  const [selectedProfile, setSelectedProfile] = useState<RiskProfile>('moderado');
  const [horizon, setHorizon] = useState<HorizonKey>('1a');
  const [currency, setCurrency] = useState<'USD' | 'COP'>('USD');

  const [chatInput, setChatInput] = useState<string>('');
  const [aiMessage, setAiMessage] = useState<string>(
    'Pregúntame cualquier duda sobre tu inversión, los escenarios o el riesgo.',
  );
  const [aiLoading, setAiLoading] = useState<boolean>(false);

  const [confirmedMsg, setConfirmedMsg] = useState<string | null>(null);
  const [expandedHistoryId, setExpandedHistoryId] = useState<number | null>(null);
  const [history, setHistory] = useState<
  {
    id: number;
    amountUsd: number;
    profile: string;
    horizon: string;
    mix: { dolar: number; oro: number; futuro: number; pesos: number };
    date: string;
  } []
    > ([
      {
        id: 1,
        amountUsd: 80,
        profile: 'Moderado',
        horizon: '1 año',
        mix: { dolar: 50, oro: 20, futuro: 15, pesos: 15 },
        date: 'Hace 2 días',
      },
    ]);

  const activeScenario = useMemo(
    () => SCENARIOS.find((s) => s.id === selectedProfile) ?? SCENARIOS[1],
    [selectedProfile],
  );

  const adjustMix = (key: keyof typeof mix, delta: number) => {
    setMix((prev) => {
      const nextVal = Math.max(0, Math.min(100, prev[key] + delta));
      const diff = nextVal - prev[key];
      if (diff === 0) return prev;

      const otherKey: keyof typeof mix = key === 'dolar' ? 'pesos' : 'dolar';
      const otherVal = prev[otherKey] - diff;
      if (otherVal < 0 || otherVal > 100) return prev;

      return { ...prev, [key]: nextVal, [otherKey]: otherVal };
    });
  };

  const projection = useMemo(() => {
    const months = HORIZON_MONTHS[horizon];
    const years = months / 12;
    const mixRate =
      (mix.dolar * 0.1 + mix.oro * 0.12 + mix.futuro * 0.16 + mix.pesos * 0) / 100;
    const effectiveRate = (mixRate + activeScenario.annualRate) / 2;
    const finalUsd = amountUsd * Math.pow(1 + effectiveRate, years);
    const gainPct = amountUsd > 0 ? ((finalUsd - amountUsd) / amountUsd) * 100 : 0;

    const points = [0, 0.33, 0.66, 1].map((t) => {
      const val = amountUsd * Math.pow(1 + effectiveRate, years * t);
      return currency === 'USD' ? val : val * USD_TO_COP;
    });

    return {
      finalValue: currency === 'USD' ? finalUsd : finalUsd * USD_TO_COP,
      gainValue:
        currency === 'USD'
          ? finalUsd - amountUsd
          : (finalUsd - amountUsd) * USD_TO_COP,
      gainPct,
      points,
    };
  }, [amountUsd, activeScenario.annualRate, currency, horizon, mix]);

  const formatMoney = (value: number) => {
    if (currency === 'USD') {
      return `$${value.toFixed(2)} USD`;
    }
    return `COP ${Math.round(value).toLocaleString('es-CO')}`;
  };

  const [suggestLoading, setSuggestLoading] = useState<boolean>(false);
  const [suggestReason, setSuggestReason] = useState<string | null>(null);

  const handleSuggestWithAi = async () => {
    setSuggestLoading(true);
    const suggestedMix =
      amountUsd < 50
        ? { dolar: 65, oro: 15, futuro: 5, pesos: 15 }
        : amountUsd <= 200
          ? { dolar: 50, oro: 20, futuro: 15, pesos: 15 }
          : { dolar: 40, oro: 25, futuro: 25, pesos: 10 };

    setMix(suggestedMix);

    const prompt =
      `Un usuario quiere invertir $${amountUsd} USD. Le sugerimos repartirlo así: ` +
      `${suggestedMix.dolar}% Dólar Protegido (USDT), ${suggestedMix.oro}% Oro Digital, ` +
      `${suggestedMix.futuro}% Bitcoin y ${suggestedMix.pesos}% Pesos para gastos. ` +
      'Explícale en 2 oraciones muy simples por qué este reparto es buena idea para ese monto.';
    const res = await askAcademyGuide(prompt);
    setSuggestReason(res.text);
    setSuggestLoading(false);
  };

  const handleGenerateScenarios = async () => {
    setGenerated(true);
    setConfirmedMsg(null);
    setAiLoading(true);
    const prompt =
      `El usuario va a invertir $${amountUsd} USD con este plan: ` +
      `${mix.dolar}% en Dólar Protegido (USDT), ${mix.oro}% en Oro Digital (Shoutti), ` +
      `${mix.futuro}% en Bitcoin y ${mix.pesos}% en Pesos para gastos, ` +
      `bajo el escenario ${activeScenario.title} a ${HORIZON_LABELS[horizon]}. ` +
      'Explícale en 3 oraciones simples qué esperar de este plan concreto y un consejo práctico.';
    const res = await askAcademyGuide(prompt);
    setAiMessage(res.text);
    setAiLoading(false);
  };

  const handleAskChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || aiLoading) return;
    setAiLoading(true);
    const prompt =
      `Plan actual del usuario: $${amountUsd} USD invertidos (${mix.dolar}% Dólar Protegido USDT, ` +
      `${mix.oro}% Oro Digital, ${mix.futuro}% Bitcoin, ${mix.pesos}% Pesos para gastos), ` +
      `perfil ${activeScenario.title} a ${HORIZON_LABELS[horizon]} (estimado ${formatMoney(projection.finalValue)}). ` +
      `Responde su pregunta dando consejos prácticos sobre este plan: "${chatInput}"`;
    const res = await askAcademyGuide(prompt);
    setAiMessage(res.text);
    setChatInput('');
    setAiLoading(false);
  };

  const minPoint = Math.min(...projection.points) * 0.99;
  const maxPoint = Math.max(...projection.points, amountUsd * (currency === 'USD' ? 1 : USD_TO_COP)) * 1.01;
  const range = Math.max(1, maxPoint - minPoint);

  const svgPoints = projection.points
    .map((pt, idx) => {
      const x = 12 + idx * 92;
      const y = 78 - ((pt - minPoint) / range) * 54;
      return `${x},${y.toFixed(1)}`;
    })
    .join(' ');

  const baseLineY = (
    78 -
    (((currency === 'USD' ? amountUsd : amountUsd * USD_TO_COP) - minPoint) / range) * 54
  ).toFixed(1);

  return (
    <main className="nx-investments-view min-h-full w-full max-w-full overflow-x-clip bg-marfil px-4 pb-8 pt-4 text-petroleo">
      <ContextualGuide module="investments" />
      {/* Encabezado */}
      <header className="mb-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {onBack && (
            <button type="button" onClick={onBack} className="min-h-9 rounded-full border border-petroleo/10 bg-white px-3 text-xs font-bold text-petroleo">
              ← Inicio
            </button>
          )}
          <div className="ml-auto flex items-center gap-2">
            <GuideHelpButton module="investments" />
            {onOpenSimulator && <button type="button" onClick={onOpenSimulator} className="min-h-9 rounded-full bg-menta/70 px-3 text-[11px] font-bold text-petroleo">Simulador</button>}
            {onOpenAcademy && <button type="button" onClick={onOpenAcademy} className="min-h-9 rounded-full bg-salmon/20 px-3 text-[11px] font-bold text-petroleo">Academia</button>}
          </div>
        </div>
        <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Inversión <span className="text-coral">inteligente</span>
          </h1>
          <p className="text-xs text-petroleo/75">
            Elige cuánto invertir, reparte tus activos y genera tus escenarios.
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-menta/70 px-2.5 py-1 text-[11px] font-semibold text-petroleo">
          Demo · sin dinero real
        </span>
        </div>
      </header>

      {/* 1. Monto a invertir y distribución */}
      <section className="mb-4 rounded-2xl border border-petroleo/10 bg-white p-4 shadow-xs">
        <div className="flex items-baseline justify-between">
          <label htmlFor="inv-amount" className="text-xs font-extrabold">
            1. ¿Cuánto quieres invertir? (USD)
          </label>
          <span className="text-[11px] text-petroleo/65">
            COP {(amountUsd * USD_TO_COP).toLocaleString('es-CO')}
          </span>
        </div>

        <div className="mt-2 flex items-center rounded-xl border border-petroleo/15 bg-marfil px-3 py-2">
          <span className="mr-1.5 text-sm font-bold text-petroleo/60">$</span>
          <input
            id="inv-amount"
            type="number"
            min={0}
            max={50000}
            value={amountText}
            onChange={(e) => setAmountText(e.target.value)}
            className="w-full bg-transparent text-base font-extrabold text-petroleo focus:outline-none"
          />
          <span className="text-xs font-bold text-petroleo/60">USD</span>
        </div>

        {/* Distribución */}
        <div className="mt-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>2. Distribución de tu inversión</span>
            <button
              type="button"
              onClick={handleSuggestWithAi}
              disabled={suggestLoading}
              className="rounded-lg bg-menta/60 px-2 py-1 text-[11px] font-bold text-petroleo transition hover:bg-menta disabled:opacity-60"
            >
              {suggestLoading ? 'Pensando...' : 'Sugerir con IA'}
            </button>
          </div>
          {suggestReason && (
            <p className="rounded-xl bg-marfil p-2.5 text-[11px] leading-relaxed text-petroleo/85">
              {suggestReason}
            </p>
          )}

          {(
            [
              { key: 'dolar', label: 'Dólar Protegido (USDT)', bg: 'bg-menta/45' },
              { key: 'oro', label: 'Oro Digital (Shoutti)', bg: 'bg-salmon/20' },
              { key: 'futuro', label: 'Inversión a Futuro (BTC)', bg: 'bg-sky-50' },
              { key: 'pesos', label: 'Pesos para gastos', bg: 'bg-marfil' },
            ] as const
          ).map((item) => (
            <div
              key={item.key}
              className={`flex items-center justify-between rounded-xl p-2 ${item.bg}`}
            >
              <div>
                <p className="text-xs font-bold">{item.label}</p>
                <p className="text-[10px] text-petroleo/70">
                  ${((amountUsd * mix[item.key]) / 100).toFixed(2)} USD
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustMix(item.key, -5)}
                  className="h-6 w-6 rounded-full bg-white text-xs font-bold shadow-xs"
                >
                  -
                </button>
                <span className="w-9 text-center text-xs font-extrabold">
                  {mix[item.key]}%
                </span>
                <button
                  type="button"
                  onClick={() => adjustMix(item.key, 5)}
                  className="h-6 w-6 rounded-full bg-white text-xs font-bold shadow-xs"
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Botón Generar escenarios (solo visible antes de generar) */}
      {!generated && (
        <button
          type="button"
          onClick={handleGenerateScenarios}
          className="mb-4 w-full rounded-2xl bg-petroleo py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-oceano"
        >
          Generar escenarios de inversión →
        </button>
      )}

      {/* Resultados generados */}
      {
        generated && (
          <div className="space-y-4">
            {/* Crecimiento proyectado */}
            <section className="rounded-2xl border border-petroleo/10 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold">Crecimiento proyectado</h3>
                <div className="flex rounded-lg bg-marfil p-0.5 text-xs">
                  {(['6m', '1a', '3a'] as HorizonKey[]).map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setHorizon(h)}
                      className={`rounded-md px-2 py-1 font-semibold transition ${horizon === h
                        ? 'bg-petroleo text-white'
                        : 'text-petroleo/70 hover:text-petroleo'
                        }`}
                    >
                      {h}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-[11px] text-petroleo/65">Valor estimado</p>
                  <p className="text-2xl font-extrabold text-petroleo">
                    {formatMoney(projection.finalValue)}
                  </p>
                  <span className="inline-block rounded-md bg-menta/70 px-2 py-0.5 text-xs font-semibold text-petroleo">
                    +{formatMoney(projection.gainValue)} (+{projection.gainPct.toFixed(1)}% en{' '}
                    {HORIZON_LABELS[horizon]})
                  </span>
                </div>

                <div className="flex rounded-lg border border-petroleo/15 bg-marfil p-0.5 text-xs">
                  {(['USD', 'COP'] as const).map((curr) => (
                    <button
                      key={curr}
                      type="button"
                      onClick={() => setCurrency(curr)}
                      className={`rounded-md px-2.5 py-1 font-semibold transition ${currency === curr ? 'bg-petroleo text-white' : 'text-petroleo/70'
                        }`}
                    >
                      {curr}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="range"
                min={10}
                max={320}
                step={10}
                value={amountUsd}
                onChange={(e) => setAmountText(e.target.value)}
                className="mt-2 w-full accent-petroleo"
              />
              <div className="flex justify-between text-[10px] text-petroleo/60">
                <span>$10 USD</span>
                <span>Disponible simulado: $320</span>
              </div>

              <div className="mt-3">
                <svg
                  viewBox="0 0 300 96"
                  className="h-28 w-full overflow-visible"
                  aria-label="Gráfico de crecimiento proyectado"
                >
                  <defs>
                    <linearGradient id="invAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#193842" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#193842" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  <line x1="12" y1="24" x2="288" y2="24" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="3 3" />
                  <line x1="12" y1="51" x2="288" y2="51" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="3 3" />
                  <line x1="12" y1="78" x2="288" y2="78" stroke="#e5e7eb" strokeWidth="1" />
                  <line
                    x1="12"
                    y1={baseLineY}
                    x2="288"
                    y2={baseLineY}
                    stroke="#e45b38"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />
                  <polygon
                    fill="url(#invAreaGrad)"
                    points={`12,78 ${svgPoints} 288,78`}
                  />
                  <polyline
                    fill="none"
                    stroke="#193842"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={svgPoints}
                  />
                  {projection.points.map((pt, idx) => {
                    const x = 12 + idx * 92;
                    const y = 78 - ((pt - minPoint) / range) * 54;
                    return (
                      <g key={idx}>
                        <circle
                          cx={x}
                          cy={y}
                          r="4.5"
                          fill="#e45b38"
                          stroke="#ffffff"
                          strokeWidth="1.5"
                        />
                        {(idx === 0 || idx === projection.points.length - 1) && (
                          <text
                            x={x}
                            y={y - 8}
                            textAnchor={idx === 0 ? 'start' : 'end'}
                            fontSize="9"
                            fontWeight="700"
                            fill="#193842"
                          >
                            {currency === 'USD'
                              ? `$${pt < 100 ? pt.toFixed(2) : Math.round(pt)}`
                              : `${Math.round(pt / 1000)}k`}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
                <div className="flex justify-between px-1 text-[10px] text-petroleo/60">
                  <span>Hoy</span>
                  <span>Inicio</span>
                  <span>Mitad</span>
                  <span>{HORIZON_LABELS[horizon]}</span>
                </div>
              </div>
            </section>

            {/* Escenarios de inversión */}
            <section>
              <h3 className="mb-2 text-sm font-bold">Escenarios de inversión</h3>
              <div className="grid grid-cols-3 gap-2">
                {SCENARIOS.map((scenario) => {
                  const isSelected = scenario.id === selectedProfile;
                  return (
                    <button
                      key={scenario.id}
                      type="button"
                      onClick={() => {
                        setSelectedProfile(scenario.id);
                        setMix(DEFAULT_MIX_BY_PROFILE[scenario.id]);
                      }}
                      className={`flex flex-col justify-between rounded-xl border p-2.5 text-left transition ${scenario.accentBg
                        } ${isSelected
                          ? `${scenario.accentBorder} ring-2 ring-petroleo/25`
                          : 'border-petroleo/10'
                        }`}
                    >
                      <div>
                        <p className="text-xs font-bold text-petroleo">{scenario.title}</p>
                        <p className="mt-1 text-[10px] leading-tight text-petroleo/75">
                          {scenario.subtitle}
                        </p>
                      </div>
                      <div className="mt-2 border-t border-petroleo/10 pt-1.5">
                        <p className="text-[10px] text-petroleo/60">Estimado</p>
                        <p className="text-xs font-extrabold text-petroleo">
                          {scenario.rangeByHorizon[horizon]}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Chat con IA sobre la inversión */}
            <section className="rounded-2xl border border-petroleo/10 bg-white p-4 shadow-xs">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-petroleo text-[11px] font-bold text-white">
                  IA
                </span>
                <h3 className="text-sm font-bold">Pregúntale a la IA</h3>
              </div>

              <p className="mt-2 rounded-xl bg-marfil p-3 text-xs leading-relaxed text-petroleo/90">
                {aiLoading ? 'Analizando tu consulta...' : aiMessage}
              </p>

              <form onSubmit={handleAskChat} className="mt-2.5 flex gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ej. ¿Qué pasa si retiro antes?"
                  className="min-w-0 flex-1 rounded-xl border border-petroleo/15 bg-marfil px-3 py-2 text-xs text-petroleo placeholder:text-petroleo/45 focus:border-petroleo focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={aiLoading}
                  className="shrink-0 rounded-xl bg-petroleo px-3.5 py-2 text-xs font-bold text-white transition hover:bg-oceano disabled:opacity-60"
                >
                  Enviar
                </button>
              </form>
            </section>

            {/* Confirmar inversión */}
            {confirmedMsg && (
              <p className="rounded-xl bg-menta/70 p-3 text-center text-xs font-bold text-petroleo">
                {confirmedMsg}
              </p>
            )}

            <button
              type="button"
              onClick={() => {
                setHistory((prev) => [
                  {
                    id: Date.now(),
                    amountUsd,
                    profile: activeScenario.title,
                    horizon: HORIZON_LABELS[horizon],
                    mix: { ...mix },
                    date: 'Hoy',
                  },
                  ...prev,
                ]);
                setConfirmedMsg(
                  `¡Inversión confirmada! Asignaste $${amountUsd} USD en perfil ${activeScenario.title}.`,
                );
                setAmountText('');
                setGenerated(false);
                setSuggestReason(null);
                setChatInput('');
              }}
              className="w-full rounded-2xl bg-petroleo py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-oceano"
            >
              Confirmar inversión (${amountUsd}.00 USD) →
            </button>
          </div>
        )
      }

      {/* Historial de inversiones */}
      <section className="mt-4 rounded-2xl border border-petroleo/10 bg-white p-4 shadow-xs">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-bold">Historial de inversiones</h3>
          <span className="text-[11px] font-semibold text-oceano">
            {history.length} movimiento(s)
          </span>
        </div>
        <ul className="space-y-2">
          {history.map((item) => {
            const isExpanded = expandedHistoryId === item.id;
            return (
              <li key={item.id} className="rounded-xl bg-marfil px-3 py-2 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedHistoryId(isExpanded ? null : item.id)
                  }
                  className="flex w-full items-center justify-between text-left"
                >
                  <div>
                    <p className="font-bold text-petroleo">
                      Perfil {item.profile} · {item.horizon}
                    </p>
                    <p className="text-[10px] text-petroleo/65">
                      {item.date} · Toca para {isExpanded ? 'ocultar' : 'ver detalle'}
                    </p>
                  </div>
                  <span className="font-extrabold text-petroleo">
                    +${item.amountUsd}.00 USD
                  </span>
                </button>
                {isExpanded && (
                  <div className="mt-2 flex flex-wrap gap-1.5 border-t border-petroleo/10 pt-2 text-[10px] text-petroleo/80">
                    <span className="rounded bg-white px-2 py-0.5 font-semibold">
                      USDT: {item.mix.dolar}%
                    </span>
                    <span className="rounded bg-white px-2 py-0.5 font-semibold">
                      Oro: {item.mix.oro}%
                    </span>
                    <span className="rounded bg-white px-2 py-0.5 font-semibold">
                      BTC: {item.mix.futuro}%
                    </span>
                    <span className="rounded bg-white px-2 py-0.5 font-semibold">
                      Pesos: {item.mix.pesos}%
                    </span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </main >
  );
}
