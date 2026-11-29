import type { MockProviderContract } from '../../infrastructure/providers/mock/contracts.ts'
import type { CurrencyCode, FinancialPassport, PassportEvent, PassportEventType, StampId } from '../auth/models.ts'

export interface StampDefinition { readonly id: StampId; readonly name: string; readonly description: string; readonly icon: string; readonly category: string; readonly condition: string }
export interface MissionDefinition { readonly id: string; readonly title: string; readonly description: string; readonly eventType: PassportEventType; readonly actionLabel: string }

export const STAMP_DEFINITIONS: readonly StampDefinition[] = [
  { id:'first-step', name:'Primer paso', description:'Activaste tu cuenta Nexora.', icon:'wallet', category:'Inicio', condition:'Activar la cuenta Nexora.' },
  { id:'borderless', name:'Sin fronteras', description:'Completaste tu primera transferencia internacional.', icon:'globe', category:'Global', condition:'Completar una transferencia internacional.' },
  { id:'first-exchange', name:'Primer intercambio', description:'Completaste una conversión de moneda.', icon:'exchange', category:'Conversión', condition:'Completar y registrar una conversión de moneda.' },
  { id:'money-received', name:'Dinero recibido', description:'Recibiste tu primera transferencia completada.', icon:'received', category:'Transferencias', condition:'Ser beneficiario de una transferencia completada.' },
  { id:'frequent-sender', name:'Remitente frecuente', description:'Completaste al menos once envíos únicos.', icon:'sender', category:'Transferencias', condition:'Completar 11 envíos únicos.' },
  { id:'global-legend', name:'Leyenda global', description:'Completaste más de cien envíos únicos.', icon:'crown', category:'Global', condition:'Completar 101 envíos únicos.' },
  { id:'multicurrency', name:'Multimoneda', description:'Activaste tres monedas diferentes.', icon:'coins', category:'Billeteras', condition:'Activar tres monedas diferentes.' },
  { id:'saver', name:'Ahorrador', description:'Creaste tu primer bolsillo de ahorro.', icon:'savings', category:'Ahorro', condition:'Crear un bolsillo de ahorro.' },
  { id:'protected', name:'Protegido', description:'Completaste la misión de seguridad.', icon:'shield', category:'Seguridad', condition:'Completar la configuración de seguridad.' },
  { id:'future-home', name:'Hogar futuro', description:'Creaste una meta de vivienda.', icon:'home', category:'Metas', condition:'Crear una meta de vivienda.' },
  { id:'united-family', name:'Familia unida', description:'Completaste un aporte familiar.', icon:'family', category:'Familia', condition:'Completar un aporte familiar verificado.' },
  { id:'learner', name:'Aprendiz financiero', description:'Completaste una lección financiera.', icon:'book', category:'Educación', condition:'Completar una lección financiera.' },
  { id:'goal-achieved', name:'Meta cumplida', description:'Alcanzaste una meta de ahorro.', icon:'target', category:'Metas', condition:'Completar una meta registrada.' },
  { id:'organized', name:'Finanzas en orden', description:'Completaste un presupuesto.', icon:'chart', category:'Bienestar', condition:'Completar la organización del presupuesto.' },
  { id:'global-explorer', name:'Explorador global', description:'Completaste la planificación internacional.', icon:'compass', category:'Global', condition:'Completar la misión de planificación internacional.' },
  { id:'global-connector', name:'Conector global', description:'Conectaste tu experiencia financiera con otro país.', icon:'network', category:'Global', condition:'Completar una planificación o operación internacional verificada.' },
  { id:'financial-strategist', name:'Estratega financiero', description:'Organizaste tus finanzas y aplicaste una ruta inteligente.', icon:'strategy', category:'Bienestar', condition:'Registrar un presupuesto organizado y utilizar una ruta inteligente.' },
  { id:'conscious-investor', name:'Inversionista consciente', description:'Comprendiste antes de evaluar una oportunidad de inversión.', icon:'invest', category:'Inversión', condition:'Completar una actividad educativa de inversión verificada.' },
  { id:'digital-guardian', name:'Guardián digital', description:'Activaste protecciones verificadas para tu cuenta.', icon:'guardian', category:'Seguridad', condition:'Activar protección financiera o completar una configuración de seguridad.' },
  { id:'financial-master', name:'Maestro financiero', description:'Integraste educación, metas y organización financiera.', icon:'master', category:'Maestría', condition:'Completar educación, una meta y el presupuesto financiero.' },
]

export const MISSIONS: readonly MissionDefinition[] = [
  { id: 'education', title: 'Fundamentos financieros', description: 'Completa la introducción sobre decisiones responsables.', eventType: 'education_completed', actionLabel: 'Completar lección' },
  { id: 'security', title: 'Configura tu seguridad', description: 'Confirma la protección de tu cuenta.', eventType: 'security_configured', actionLabel: 'Configurar' },
  { id: 'budget', title: 'Ordena tu presupuesto', description: 'Define una distribución mensual sin mover dinero.', eventType: 'budget_organized', actionLabel: 'Organizar' },
  { id: 'goal', title: 'Crea una meta', description: 'Registra una meta de ahorro personal.', eventType: 'savings_goal_created', actionLabel: 'Crear meta' },
  { id: 'exchange', title: 'Comprende el cambio', description: 'Aprende cómo se comparan las tasas.', eventType: 'exchange_lesson_completed', actionLabel: 'Completar lección' },
  { id: 'planning', title: 'Planifica sin fronteras', description: 'Prepara un plan sin realizar transferencias.', eventType: 'international_planning_completed', actionLabel: 'Crear plan' },
]

const ACTIVE_STAMP_IDS = new Set<StampId>(STAMP_DEFINITIONS.map(stamp => stamp.id))

const stampRules: ReadonlyArray<{ id: StampId; matches: (events: readonly PassportEvent[]) => boolean }> = [
  { id: 'first-step', matches: e => e.some(x => x.type === 'account_activated') && e.some(x => x.type === 'wallet_activated') },
  { id: 'borderless', matches: e => e.some(x => x.type === 'international_transfer_completed') },
  { id:'first-exchange', matches:e => e.some(x => x.type === 'currency_exchange_completed') },
  { id:'money-received', matches:e => e.some(x => x.type === 'transfer_received') },
  { id:'frequent-sender', matches:e => new Set(e.filter(x => x.type === 'international_transfer_completed').map(x => x.referenceId)).size >= 11 },
  { id:'global-legend', matches:e => new Set(e.filter(x => x.type === 'international_transfer_completed').map(x => x.referenceId)).size >= 101 },
  { id: 'multicurrency', matches: e => new Set(e.filter(x => x.type === 'wallet_activated').map(x => x.metadata?.currency).filter(Boolean)).size >= 3 },
  { id: 'saver', matches: e => e.some(x => x.type === 'savings_goal_created') },
  { id: 'protected', matches: e => e.some(x => x.type === 'security_configured') },
  { id: 'future-home', matches: e => e.some(x => x.type === 'family_home_started') },
  { id: 'united-family', matches: e => e.some(x => x.metadata?.purpose === 'family') },
  { id: 'learner', matches: e => e.some(x => x.type === 'education_completed') },
  { id: 'goal-achieved', matches: e => e.some(x => x.type === 'savings_goal_completed') },
  { id: 'organized', matches: e => e.some(x => x.type === 'budget_organized') },
  { id:'global-explorer', matches:e => e.some(x => x.type === 'international_planning_completed') },
  { id:'global-connector', matches:e => e.some(x => x.type === 'international_planning_completed') || e.some(x => x.type === 'international_transfer_completed') },
  { id:'financial-strategist', matches:e => e.some(x => x.type === 'budget_organized') && e.some(x => x.type === 'smart_route_used') },
  { id:'conscious-investor', matches:e => e.some(x => x.type === 'education_completed') && e.some(x => x.metadata?.topic === 'investment') },
  { id:'digital-guardian', matches:e => e.some(x => x.type === 'protection_activated') || e.some(x => x.type === 'security_configured') },
  { id:'financial-master', matches:e => e.some(x => x.type === 'education_completed') && e.some(x => x.type === 'savings_goal_completed') && e.some(x => x.type === 'budget_organized') },
]

export class PassportService {
  private readonly provider: MockProviderContract

  constructor(provider: MockProviderContract) {
    this.provider = provider
  }

  getInitialPassport(userId: string): FinancialPassport | null {
    const passport = this.provider.getPassport(userId)
    return passport ? this.evaluate(passport) : null
  }

  recordVerifiedEvent(userId: string, type: PassportEventType, referenceId: string, metadata?: Record<string, string>): FinancialPassport {
    return this.evaluate(this.provider.recordPassportEvent(userId, { id: `${type}:${referenceId}`, ownerId: userId, type, referenceId, occurredAt: new Date().toISOString(), metadata }))
  }

  getLevel(passport: FinancialPassport) {
    const count = this.evaluate(passport).stamps.filter(stamp => ACTIVE_STAMP_IDS.has(stamp.id)).length
    const thresholds = [0, 4, 8, 12, 16, 20]
    const level = thresholds.filter(t => count >= t).length
    const nextAt = thresholds[level] ?? thresholds.at(-1)!
    const floor = thresholds[level - 1] ?? 0
    const progress = level === thresholds.length || nextAt === floor ? 100 : Math.round(((count - floor) / (nextAt - floor)) * 100)
    return { level, name: ['', 'Viajero inicial', 'Explorador financiero', 'Viajero internacional', 'Ciudadano sin fronteras', 'Embajador Nexora', 'Leyenda Nexora'][level] ?? 'Leyenda Nexora', progress, totalProgress: Math.round(count / 20 * 100), nextAt }
  }

  getCountries(passport: FinancialPassport): readonly string[] { return [...new Set(passport.events.filter(e => e.type === 'international_transfer_completed').flatMap(e => [e.metadata?.originCountry, e.metadata?.destinationCountry]).filter((x): x is string => Boolean(x)))] }
  getCurrencies(passport: FinancialPassport): readonly CurrencyCode[] { return [...new Set(passport.events.map(e => e.metadata?.currency).filter((x): x is CurrencyCode => Boolean(x)))] }

  private evaluate(passport: FinancialPassport): FinancialPassport {
    const activeStamps = stampRules.filter(rule => rule.matches(passport.events)).map(rule => {
      const existing = passport.stamps.find(s => s.id === rule.id)
      const source = passport.events.find(e => rule.matches([e])) ?? passport.events.at(-1)!
      return existing ?? { id: rule.id, earnedAt: source.occurredAt, sourceEventId: source.id }
    })
    const historicalStamps = passport.stamps.filter(stamp => !ACTIVE_STAMP_IDS.has(stamp.id))
    return { ...passport, stamps: [...activeStamps, ...historicalStamps] }
  }
}
