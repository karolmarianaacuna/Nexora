import assert from 'node:assert/strict'
import test from 'node:test'
import { AuthService } from '../src/features/auth/service.ts'
import { OnboardingService } from '../src/features/onboarding/service.ts'
import { WalletService } from '../src/features/wallet/service.ts'
import {
  INITIAL_WALLET_BALANCES_MINOR_UNITS,
  MockProvider,
} from '../src/infrastructure/providers/mock/provider.ts'
import {
  buildFinancialMirror,
  compareTransferRoutes,
  createDefaultTransferDraft,
} from '../src/features/transfers/service.ts'
import {
  MESSAGE_EXAMPLES,
  QR_LINK_EXAMPLES,
  analyzeProtectionInput,
} from '../src/features/protection/service.ts'
import {
  createInitialAssistantMessages,
  processAssistantPrompt,
} from '../src/features/assistant/service.ts'

test('transfers GPS compares 3 routes and highlights real savings for Nexora Directo USDC', () => {
  const routes = compareTransferRoutes(250000, 'COP', 'CLP')
  assert.equal(routes.length, 3)

  const nexora = routes.find((r) => r.id === 'nexora_usdc')
  const bank = routes.find((r) => r.id === 'bank_swift')
  assert.ok(nexora)
  assert.ok(bank)
  assert.equal(nexora.recommended, true)
  assert.ok(nexora.recipientAmount > bank.recipientAmount)
  assert.ok(nexora.savingsVsBankInSource > 0)
})

test('financial mirror activates human pause for new recipients or high amounts', () => {
  const baseDraft = createDefaultTransferDraft('COP')
  const standardMirror = buildFinancialMirror(baseDraft, 'nexora_usdc')
  assert.equal(standardMirror.trafficLight.status, 'green')
  assert.equal(standardMirror.requiresHumanPause, false)

  const newRecipientMirror = buildFinancialMirror(
    {
      ...baseDraft,
      recipientName: 'Persona Nueva',
      recipientTag: '@nueva-CL',
      isNewRecipient: true,
    },
    'nexora_usdc',
  )
  assert.equal(newRecipientMirror.requiresHumanPause, true)
  assert.equal(newRecipientMirror.trafficLight.status, 'amber')

  const highAmountMirror = buildFinancialMirror(
    {
      ...baseDraft,
      sourceCurrency: 'USD',
      amount: 650,
    },
    'nexora_usdc',
  )
  assert.equal(highAmountMirror.requiresHumanPause, true)
})

test('wallet initializes realistic simulated balance, debits transfers, records history, and supports test top-up', async () => {
  const provider = new MockProvider()
  const auth = new AuthService(provider)
  const onboarding = new OnboardingService(provider)
  const walletService = new WalletService(provider)

  const { account } = await auth.register({
    firstName: 'Laura',
    lastName: 'Demo',
    alias: 'laura.demo',
    email: 'laura@example.test',
    password: 'Nexora!2026',
  })
  const challenge = await auth.requestVerificationCode(account.id)
  await auth.verifyAccount(account.id, challenge.code)
  onboarding.complete(account.id, {
    countryCode: 'CO',
    primaryCurrency: 'COP',
    language: 'es',
    financialInterests: ['send_money'],
    accessibility: {
      experience: 'essential',
      textSize: 'normal',
      highContrast: false,
      simpleExplanations: true,
      reducedMotion: false,
    },
  })

  const initialWallet = walletService.getPrimaryWallet(account.id)
  assert.equal(initialWallet?.balanceMinorUnits, INITIAL_WALLET_BALANCES_MINOR_UNITS.COP)

  assert.throws(
    () =>
      walletService.debitForTransfer(account.id, 999000000, {
        referenceCode: 'NXR-0001-0001',
        recipientName: 'Mamá (Chile)',
        recipientTag: '@mama-cl',
        targetCountryName: 'Chile',
        sourceCurrency: 'COP',
        targetCurrency: 'CLP',
        sendAmount: 9990000,
        feeAmount: 0,
        totalDebit: 9990000,
        walletDebitMinorUnits: 999000000,
        walletCurrency: 'COP',
        recipientAmount: 2000000,
        routeName: 'Ruta Nexora Directo USDC',
        createdAt: 'hoy',
      }),
    (error: unknown) => error instanceof Error && 'code' in error && error.code === 'INSUFFICIENT_BALANCE',
  )

  const { wallet: afterDebit } = walletService.debitForTransfer(account.id, 25188100, {
    referenceCode: 'NXR-1234-5678',
    recipientName: 'Mamá (Chile)',
    recipientTag: '@mama-cl',
    targetCountryName: 'Chile',
    sourceCurrency: 'COP',
    targetCurrency: 'CLP',
    sendAmount: 250000,
    feeAmount: 1881,
    totalDebit: 251881,
    walletDebitMinorUnits: 25188100,
    walletCurrency: 'COP',
    recipientAmount: 57600,
    routeName: 'Ruta Nexora Directo USDC',
    createdAt: 'hoy',
  })
  assert.equal(afterDebit.balanceMinorUnits, INITIAL_WALLET_BALANCES_MINOR_UNITS.COP - 25188100)
  assert.equal(walletService.getLatestTransfer(account.id)?.recipientTag, '@mama-cl')

  const afterTopUp = walletService.topUpTestBalance(account.id)
  assert.ok(afterTopUp.balanceMinorUnits > afterDebit.balanceMinorUnits)

  // Remesa entrante Anti-Pasamanos suma saldo y registra movimiento entrante
  const { wallet: afterRemittance, transfer: remittanceTx } = walletService.creditRemittance(
    account.id,
    125000000,
    {
      referenceCode: 'REM-9999',
      planSummary: '50% COP · 35% USDC (+5.2%) · 15% BTC/Oro',
      recipientName: 'Remesa recibida (+$300 USDC)',
      recipientTag: '@laurademo-TEST',
      targetCountryName: 'Plan Inteligente',
      sourceCurrency: 'COP',
      targetCurrency: 'USDC',
      sendAmount: 1250000,
      feeAmount: 0,
      totalDebit: 1250000,
      walletDebitMinorUnits: 125000000,
      walletCurrency: 'COP',
      recipientAmount: 300,
      routeName: 'Plan Inteligente',
      createdAt: 'hoy',
    },
  )
  assert.equal(afterRemittance.balanceMinorUnits, afterTopUp.balanceMinorUnits + 125000000)
  assert.equal(remittanceTx.direction, 'in')
  assert.equal(walletService.getLatestTransfer(account.id)?.direction, 'in')
})

test('protection engine distinguishes scams from legitimate messages and QRs', () => {
  const urgencyScam = analyzeProtectionInput('message', MESSAGE_EXAMPLES[0].text)
  assert.equal(urgencyScam.riskLevel, 'high')
  assert.ok(urgencyScam.tactics.length >= 2)

  const cryptoScam = analyzeProtectionInput('message', MESSAGE_EXAMPLES[1].text)
  assert.equal(cryptoScam.riskLevel, 'high')

  const legitMsg = analyzeProtectionInput('message', MESSAGE_EXAMPLES[2].text)
  assert.equal(legitMsg.riskLevel, 'low')

  const phishingQr = analyzeProtectionInput('qr_link', QR_LINK_EXAMPLES[0].payload)
  assert.equal(phishingQr.riskLevel, 'high')

  const safeQr = analyzeProtectionInput('qr_link', QR_LINK_EXAMPLES[2].payload)
  assert.equal(safeQr.riskLevel, 'low')
})

test('assistant separates personal accountant advice from direct transfer commands and never invents recipients', () => {
  // 0. Saludo inicial siempre capitaliza la primera letra del nombre
  const initialMsgs = createInitialAssistantMessages('johan')
  assert.match(initialMsgs[0].text, /¡Hola, Johan!/)

  // 1. Duda / relato de ingreso con mención de enviar => NO crea borrador ni asigna contacto, responde con chips contextuales
  const doubtWithSendWord = processAssistantPrompt(
    'Estaba trabajando y me llegaron 40.000 pesos, no sé qué hacer, ¿será que los mando o los ahorro?',
    'COP',
    'Sebastián',
  )
  assert.equal(doubtWithSendWord.transferDraft, undefined)
  assert.match(doubtWithSendWord.text, /Sebastián/i)
  assert.match(doubtWithSendWord.text, /40\.000/i)
  assert.ok(doubtWithSendWord.quickReplies && doubtWithSendWord.quickReplies.length === 3)

  // 2. Follow-up: "Sumar a mi saldo" => topUpCard sin transferencia
  const sumBalance = processAssistantPrompt('Quiero sumar esos 40000 COP a mi saldo', 'COP', 'Sebastián')
  assert.equal(sumBalance.transferDraft, undefined)
  assert.equal(sumBalance.topUpCard?.amount, 40000)
  assert.equal(sumBalance.topUpCard?.currency, 'COP')

  // 3. Follow-up: "Ver cómo dividirlo" => plan concreto sin transferencia
  const splitPlan = processAssistantPrompt(
    'Muéstrame cómo dividir esos 40000 COP entre ahorro y gastos',
    'COP',
    'Sebastián',
  )
  assert.equal(splitPlan.transferDraft, undefined)
  assert.match(splitPlan.text, /dólares digitales/i)

  // 4. Follow-up: "Sí, quiero enviarlo" sin destino => pregunta a quién y país, NO inventa a Mateo
  const wantToSendNoTarget = processAssistantPrompt('Sí, quiero enviar 40000 COP a alguien', 'COP', 'Sebastián')
  assert.equal(wantToSendNoTarget.transferDraft, undefined)
  assert.match(wantToSendNoTarget.text, /a quién/i)

  // 5. Orden directa a contacto registrado (mamá -> @mama-cl)
  const momPesos = processAssistantPrompt('Enviar 250.000 pesos a mi mamá en Chile', 'COP', 'Sebastián')
  assert.ok(momPesos.transferDraft)
  assert.equal(momPesos.transferDraft.amount, 250000)
  assert.equal(momPesos.transferDraft.sourceCurrency, 'COP')
  assert.equal(momPesos.transferDraft.targetCountryCode, 'CL')
  assert.equal(momPesos.transferDraft.targetCurrency, 'CLP')
  assert.equal(momPesos.transferDraft.recipientTag, '@mama-cl')
  assert.equal(momPesos.transferDraft.isNewRecipient, false)

  // 6. Orden directa a contacto NO registrado => modo nuevo destinatario
  const sisterChile = processAssistantPrompt('Enviar 120.000 pesos a mi hermana en Chile', 'COP', 'Sebastián')
  assert.equal(sisterChile.transferDraft?.isNewRecipient, true)
  assert.equal(sisterChile.transferDraft?.recipientId, undefined)
  assert.equal(sisterChile.transferDraft?.sourceCurrency, 'COP')
  assert.equal(sisterChile.transferDraft?.targetCountryCode, 'CL')

  // 7. País fuera de corredor (China)
  const china = processAssistantPrompt('Enviar 500.000 pesos a China', 'COP', 'Sebastián')
  assert.match(china.text, /China/i)
  assert.equal(china.transferDraft?.sourceCurrency, 'COP')
  assert.equal(china.transferDraft?.targetCurrency, 'USDC')

  // 8. Solo usa USD si dice explícitamente dólares/USD
  const usdToArgentina = processAssistantPrompt('Enviar 100 dólares a Argentina', 'COP', 'Sebastián')
  assert.equal(usdToArgentina.transferDraft?.sourceCurrency, 'USD')
  assert.equal(usdToArgentina.transferDraft?.targetCurrency, 'ARS')

  // 9. Seguridad
  const safetyReply = processAssistantPrompt('¿Es seguro este mensaje que me llegó?', 'COP', 'Sebastián')
  assert.ok(safetyReply.protectionCard)

  // 10. Intención de inversión -> responde con consejo claro + tarjeta hacia Inversiones (sin borrador de transferencia)
  const investReply = processAssistantPrompt('¿Dónde meto mi plata para tener rendimiento e invertir?', 'COP', 'Sebastián')
  assert.equal(investReply.transferDraft, undefined)
  assert.ok(investReply.investmentCard)
  assert.match(investReply.text, /Sebastián/i)

  const growReply = processAssistantPrompt('Quiero hacer crecer mi dinero con 500.000 pesos', 'COP', 'Sebastián')
  assert.equal(growReply.transferDraft, undefined)
  assert.ok(growReply.investmentCard)
  assert.match(growReply.text, /500\.000/i)
})
