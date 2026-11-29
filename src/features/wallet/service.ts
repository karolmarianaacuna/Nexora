import type { MockProviderContract } from '../../infrastructure/providers/mock/contracts.ts'
import type { CurrencyCode, Wallet, WalletTransferRecord } from '../auth/models.ts'

export const TEST_TOP_UP_MINOR_UNITS: Readonly<Record<CurrencyCode, number>> = {
  COP: 100000000, // +$1.000.000 COP
  USD: 30000, // +US$300.00
  ARS: 35000000, // +$350.000 ARS
  CLP: 30000000, // +$300.000 CLP
  BRL: 150000, // +R$1.500 BRL
  MXN: 500000, // +$5.000 MXN
  PEN: 100000, // +S/1.000 PEN
  EUR: 25000, // +€250 EUR
}

export class WalletService {
  private readonly provider: MockProviderContract

  constructor(provider: MockProviderContract) {
    this.provider = provider
  }

  getPrimaryWallet(userId: string): Wallet | null {
    return this.provider.getWallet(userId)
  }

  debitForTransfer(
    userId: string,
    amountMinorUnits: number,
    record: Omit<WalletTransferRecord, 'id' | 'ownerId'>,
  ): { readonly wallet: Wallet; readonly transfer: WalletTransferRecord } {
    const wallet = this.provider.debitWallet(userId, amountMinorUnits)
    const transfer = this.provider.recordTransfer(userId, {
      ...record,
      id: `tx-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      ownerId: userId,
    })
    return { wallet, transfer }
  }

  topUpTestBalance(userId: string, customAmountMinorUnits?: number): Wallet {
    const wallet = this.provider.getWallet(userId)
    const fallbackAmount = wallet ? TEST_TOP_UP_MINOR_UNITS[wallet.currency] ?? 50000 : 50000
    return this.provider.topUpWallet(userId, customAmountMinorUnits ?? fallbackAmount)
  }

  creditRemittance(
    userId: string,
    amountMinorUnits: number,
    record: Omit<WalletTransferRecord, 'id' | 'ownerId' | 'direction'>,
  ): { readonly wallet: Wallet; readonly transfer: WalletTransferRecord } {
    const wallet = this.provider.topUpWallet(userId, amountMinorUnits)
    const transfer = this.provider.recordTransfer(userId, {
      ...record,
      direction: 'in',
      id: `rem-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      ownerId: userId,
    })
    return { wallet, transfer }
  }

  getTransferHistory(userId: string): readonly WalletTransferRecord[] {
    return this.provider.getTransfers(userId)
  }

  getLatestTransfer(userId: string): WalletTransferRecord | null {
    return this.provider.getTransfers(userId)[0] ?? null
  }
}
