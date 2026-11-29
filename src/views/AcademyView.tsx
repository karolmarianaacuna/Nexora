import { useState } from 'react';
import { askAcademyGuide } from '../services/aiAdvisor';
import { ContextualGuide, GuideHelpButton } from '../components/preferences/ContextualGuide';

interface Lesson {
  id: string;
  tag: string;
  duration: string;
  title: string;
  summary: string;
  question: string;
  options: string[];
  correctIndex: number;
  bgClass: string;
}

const LESSONS: Lesson[] = [
  {
    id: 'inflacion',
    tag: 'Protección contra la inflación',
    duration: '30 seg',
    title: '¿Por qué guardar todo en pesos te hace perder plata?',
    summary:
      'Cuando suben el mercado, el arriendo y el transporte, los mismos pesos alcanzan para menos cosas. Guardar una parte en Dólares Digitales ayuda a mantener tu valor.',
    question:
      'Si recibes $250 hoy y solo gastas $100 esta semana, ¿qué suele convenir más?',
    options: [
      'Pasar todo a pesos y dejarlo quieto',
      'Dejar en pesos lo de la semana y proteger el resto en dólares',
    ],
    correctIndex: 1,
    bgClass: 'bg-white',
  },
  {
    id: 'rendimiento',
    tag: 'Rendimiento diario',
    duration: '35 seg',
    title: '¿Cómo hace tu ahorro para crecer un poquito cada día?',
    summary:
      'Algunas cuentas digitales generan un pequeño rendimiento diario sin bloquear tu dinero, para que puedas usarlo cuando lo necesites.',
    question:
      '¿Necesitas dejar tu plata bloqueada por 1 año para ver crecer tu ahorro?',
    options: [
      'No, crece cada día y sigue disponible cuando lo necesites',
      'Sí, solo se puede retirar al cumplir 12 meses',
    ],
    correctIndex: 0,
    bgClass: 'bg-salmon/15',
  },
  {
    id: 'diversificacion',
    tag: 'Diversificación desde $5',
    duration: '40 seg',
    title: 'No pongas todos los huevos en la misma canasta',
    summary:
      'Combinar dólares digitales, algo de oro digital y pesos para tus gastos reduce el impacto si una sola opción baja temporalmente.',
    question: '¿Para qué sirve repartir tu dinero en distintas opciones?',
    options: [
      'Para reducir el riesgo si una opción baja',
      'Para pagar más comisiones',
    ],
    correctIndex: 0,
    bgClass: 'bg-sky-50',
  },
  {
    id: 'seguridad',
    tag: 'Seguridad sin fricción',
    duration: '30 seg',
    title: '¿Cómo reconocer una promesa falsa de inversión?',
    summary:
      'Desconfía de quien te prometa ganancias gigantes y seguras en pocos días o te pida claves por mensaje. En finanzas reales, siempre hay riesgo y transparencia.',
    question: 'Si alguien te ofrece duplicar tu plata en 48 horas sin riesgo, ¿qué debes hacer?',
    options: [
      'Desconfiar, es una señal clara de posible estafa',
      'Enviar el dinero rápido antes de que se acabe',
    ],
    correctIndex: 0,
    bgClass: 'bg-menta/40',
  },
];

interface AcademyViewProps {
  onBack?: () => void
  onOpenSimulator?: () => void
}

export function AcademyView({ onBack, onOpenSimulator }: AcademyViewProps) {
  const [expandedId, setExpandedId] = useState<string>('inflacion');
  const [completedIds, setCompletedIds] = useState<string[]>(['inflacion']);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});

  const [question, setQuestion] = useState<string>('');
  const [aiAnswer, setAiAnswer] = useState<string>(
    '¡Hola! Pregúntame cualquier duda sobre dólares digitales, riesgo o cómo empezar sin complicarte.',
  );
  const [aiLoading, setAiLoading] = useState<boolean>(false);

  const progressPct = Math.round((completedIds.length / LESSONS.length) * 100);

  const handleAnswer = (lesson: Lesson, optionIndex: number) => {
    setSelectedAnswers((prev) => ({ ...prev, [lesson.id]: optionIndex }));
    if (optionIndex === lesson.correctIndex && !completedIds.includes(lesson.id)) {
      setCompletedIds((prev) => [...prev, lesson.id]);
    }
  };

  const handleAskAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || aiLoading) return;

    setAiLoading(true);
    const res = await askAcademyGuide(question);
    setAiAnswer(res.text);
    setQuestion('');
    setAiLoading(false);
  };

  return (
    <main className="nx-academy-view min-h-full w-full max-w-full overflow-x-clip bg-marfil px-4 pb-8 pt-4 text-petroleo">
      <ContextualGuide module="academy" />
      {/* Encabezado */}
      <header className="mb-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          {onBack && (
            <button type="button" onClick={onBack} className="min-h-9 rounded-full border border-petroleo/10 bg-white px-3 text-xs font-bold text-petroleo">
              ← Inicio
            </button>
          )}
          <div className="ml-auto flex items-center gap-2">
          <GuideHelpButton module="academy" />
          {onOpenSimulator && (
            <button type="button" onClick={onOpenSimulator} className="ml-auto min-h-9 rounded-full bg-menta/70 px-3 text-[11px] font-bold text-petroleo">
              Probar simulador →
            </button>
          )}
          </div>
        </div>
        <p className="text-[11px] font-bold text-oceano">
          Academia financiera contextual con IA
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight">
          Aprende a tu <span className="text-coral">ritmo</span>
        </h1>
        <p className="text-xs text-petroleo/75">
          Educación práctica, hecha para tus metas en modo Simple.
        </p>
      </header>

      {/* Progreso */}
      <section className="mb-4 rounded-2xl bg-gradient-to-br from-petroleo to-oceano p-4 text-white shadow-sm">
        <div className="flex items-center justify-between text-xs text-white/85">
          <span>Tu progreso en la Academia</span>
          <span className="font-bold">Nivel Principiante</span>
        </div>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-2xl font-extrabold">{progressPct}%</span>
          <span className="text-xs text-white/80">
            {completedIds.length} de {LESSONS.length} cápsulas completadas
          </span>
        </div>
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/20">
          <div
            className="h-full rounded-full bg-menta transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </section>

      {/* Lecciones */}
      <section className="mb-4 space-y-2.5">
        <h2 className="text-sm font-bold">Explora las lecciones</h2>

        {LESSONS.map((lesson) => {
          const isExpanded = expandedId === lesson.id;
          const isDone = completedIds.includes(lesson.id);
          const chosen = selectedAnswers[lesson.id];

          return (
            <article
              key={lesson.id}
              className={`rounded-2xl border border-petroleo/10 p-4 shadow-xs transition ${lesson.bgClass}`}
            >
              <button
                type="button"
                onClick={() => setExpandedId(isExpanded ? '' : lesson.id)}
                className="flex w-full items-start justify-between gap-2 text-left"
              >
                <div>
                  <p className="text-[11px] font-bold text-oceano">
                    {lesson.tag} · {lesson.duration}
                  </p>
                  <h3 className="mt-0.5 text-sm font-extrabold text-petroleo">
                    {lesson.title}
                  </h3>
                </div>
                <span className="shrink-0 rounded-full bg-white/80 px-2 py-0.5 text-xs font-bold text-petroleo">
                  {isDone ? '✓' : isExpanded ? 'Cerrar' : 'Leer'}
                </span>
              </button>

              {isExpanded && (
                <div className="mt-3 border-t border-petroleo/10 pt-3">
                  <p className="text-xs leading-relaxed text-petroleo/85">
                    {lesson.summary}
                  </p>

                  <div className="mt-3 rounded-xl bg-marfil p-3">
                    <p className="text-xs font-bold text-petroleo">
                      Ejercicio rápido: {lesson.question}
                    </p>
                    <div className="mt-2 space-y-1.5">
                      {lesson.options.map((opt, idx) => {
                        const isPicked = chosen === idx;
                        const isRight = idx === lesson.correctIndex;
                        let style = 'bg-white border-petroleo/15 text-petroleo';
                        if (isPicked) {
                          style = isRight
                            ? 'bg-menta border-petroleo text-petroleo font-bold'
                            : 'bg-salmon/30 border-coral text-petroleo';
                        }

                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => handleAnswer(lesson, idx)}
                            className={`w-full rounded-xl border px-3 py-2 text-left text-xs transition ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </section>

      {/* Guía IA */}
      <section className="rounded-2xl border border-petroleo/10 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-petroleo text-xs font-bold text-white">
            IA
          </div>
          <div>
            <h3 className="text-sm font-extrabold">Pregúntale a tu Guía IA</h3>
            <p className="text-[11px] text-petroleo/70">
              Resuelve dudas reales al instante.
            </p>
          </div>
        </div>

        <p className="mt-3 rounded-xl bg-marfil p-3 text-xs leading-relaxed text-petroleo/90">
          {aiLoading ? 'Escribiendo respuesta...' : aiAnswer}
        </p>

        <form onSubmit={handleAskAi} className="mt-3 flex gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ej. ¿Cómo elijo mi perfil de riesgo?"
            className="min-w-0 flex-1 rounded-xl border border-petroleo/15 bg-marfil px-3 py-2 text-xs text-petroleo placeholder:text-petroleo/45 focus:border-oceano focus:outline-none"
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
    </main>
  );
}
