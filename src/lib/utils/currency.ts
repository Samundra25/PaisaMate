/**
 * Currency utilities for Nepal (NPR)
 * All amounts stored in minor units (paisa): 1 NPR = 100 paisa
 */

// Convert major units (rupees) to minor units (paisa)
export function toPaisa(rupees: number): number {
  return Math.round(rupees * 100)
}

// Convert minor units (paisa) to major units (rupees)
export function toRupees(paisa: number): number {
  return paisa / 100
}

// Format amount in NPR using Indian numbering system (lakhs, crores)
export function formatNPR(
  amountInPaisa: number,
  options: {
    showSymbol?: boolean
    showDecimals?: boolean
    compact?: boolean
    locale?: string
  } = {}
): string {
  const {
    showSymbol = true,
    showDecimals = true,
    compact = false,
    locale = 'en-IN',
  } = options

  const rupees = toRupees(amountInPaisa)

  if (compact) {
    return formatCompactNPR(rupees, { showSymbol, locale })
  }

  return new Intl.NumberFormat(locale, {
    style: showSymbol ? 'currency' : 'decimal',
    currency: 'NPR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(rupees)
}

// Compact format for large numbers (1.2L, 3.5Cr)
export function formatCompactNPR(
  rupees: number,
  options: { showSymbol?: boolean; locale?: string } = {}
): string {
  const { showSymbol = true, locale = 'en-IN' } = options
  const abs = Math.abs(rupees)
  const sign = rupees < 0 ? '-' : ''
  const symbol = showSymbol ? 'रु ' : ''

  if (abs >= 1_00_00_00_000) { // 100 Cr
    return `${sign}${symbol}${(abs / 1_00_00_00_000).toFixed(1)}Cr`
  }
  if (abs >= 1_00_00_000) { // 1 Cr
    return `${sign}${symbol}${(abs / 1_00_00_000).toFixed(1)}Cr`
  }
  if (abs >= 1_00_000) { // 1 Lakh
    return `${sign}${symbol}${(abs / 1_00_000).toFixed(1)}L`
  }
  if (abs >= 1_000) { // 1 Thousand
    return `${sign}${symbol}${(abs / 1_000).toFixed(1)}K`
  }

  return new Intl.NumberFormat(locale, {
    style: showSymbol ? 'currency' : 'decimal',
    currency: 'NPR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rupees)
}

// Parse NPR string input to paisa
export function parseNPR(input: string): number | null {
  // Remove currency symbols, commas, spaces
  const cleaned = input.replace(/[रु\s,₹]/g, '')
  const rupees = parseFloat(cleaned)

  if (isNaN(rupees)) return null
  if (rupees < 0) return null
  if (rupees > 999_999_999) return null // Reasonable max

  return toPaisa(rupees)
}

// Validate amount is positive and within limits
export function validateAmount(paisa: number): { valid: boolean; error?: string } {
  if (!Number.isInteger(paisa)) {
    return { valid: false, error: 'Amount must be a whole number of paisa' }
  }
  if (paisa <= 0) {
    return { valid: false, error: 'Amount must be greater than zero' }
  }
  if (paisa > 999_999_999_99) { // 999 Cr max
    return { valid: false, error: 'Amount exceeds maximum allowed value' }
  }
  return { valid: true }
}

// Get currency symbol
export function getCurrencySymbol(locale: 'en' | 'ne' = 'en'): string {
  return locale === 'ne' ? 'रु' : 'रु'
}

// Format for display in tables/cards (compact)
export function formatNPRCompact(amountInPaisa: number): string {
  return formatNPR(amountInPaisa, { compact: true, showDecimals: false })
}

// Format for input fields (with decimals)
export function formatNPRInput(amountInPaisa: number): string {
  const rupees = toRupees(amountInPaisa)
  return rupees.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}