/**
 * Nepal-specific utilities
 * Bikram Sambat (BS) date conversion, Nepali numbering, localization
 */

import { format, parseISO, startOfMonth, endOfMonth, subMonths, addMonths } from 'date-fns'
import { NepaliDate } from 'nepali-date-converter'

// Nepali month names (Bikram Sambat)
export const BS_MONTH_NAMES = [
  'Baisakh', 'Jestha', 'Ashadh', 'Shrawan',
  'Bhadra', 'Ashwin', 'Kartik', 'Mangsir',
  'Poush', 'Magh', 'Falgun', 'Chaitra'
]

// English month names for reference
export const AD_MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

// Convert AD date to BS date object
export function adToBsDate(adDate: Date | string): { bsYear: number, bsMonth: number, bsDay: number } {
  const date = typeof adDate === 'string' ? parseISO(adDate) : adDate
  const bs = new NepaliDate(date)
  return {
    bsYear: bs.year,
    bsMonth: bs.month,
    bsDay: bs.day
  }
}

// Convert BS date to AD date object
export function bsToAdDate(bsYear: number, bsMonth: number, bsDay: number): Date {
  const bsDate = new NepaliDate(bsYear, bsMonth, bsDay)
  return bsDate.toDate()
}

// Format date in BS format
export function formatBsDate(date: Date | string, separator: '/' = '/'): string {
  const { bsYear, bsMonth, bsDay } = adToBsDate(date)
  return `${bsYear}${separator}${bsMonth.toString().padStart(2, '0')}${separator}${bsDay.toString().padStart(2, '0')}`
}

// Format date in Nepali BS format with month names
export function formatBsDateWithMonth(date: Date | string): string {
  const { bsYear, bsMonth, bsDay } = adToBsDate(date)
  const monthName = BS_MONTH_NAMES[bsMonth - 1]
  return `${bsYear} बैसाख${bsMonth > 1 ? `, ${monthName}` : ''} ${bsDay}${bsDay > 1 ? 'ग' : ''}दिन`
}

// Get current BS date
export function getCurrentBsDate(): { bsYear: number, bsMonth: number, bsDay: number } {
  const now = new Date()
  return adToBsDate(now)
}

// Get BS month name
export function getBsMonthName(month: number): string {
  if (month < 1 || month > 12) return 'Invalid'
  return BS_MONTH_NAMES[month - 1]
}

// Get BS month number from name
export function getBsMonthNumber(monthName: string): number {
  const index = BS_MONTH_NAMES.indexOf(monthName)
  return index >= 0 ? index + 1 : 1
}

// Nepali numbering format (1,00,00,000 = 1 Crore)
export function formatNepaliNumber(
  num: number,
  options: { showSymbol?: boolean; locale?: 'en' | 'ne' } = {}
): string {
  const { showSymbol = true, locale = 'en' } = options
  const absNum = Math.abs(num)
  const sign = num < 0 ? '-' : ''

  // Indian numbering system
  if (absNum >= 1_00_00_000) { // 1 Crore
    const val = (absNum / 1_00_00_000).toFixed(1)
    return `${sign}${showSymbol && locale === 'ne' ? 'रु ' : ''}${val}Cr`
  }
  if (absNum >= 1_00_000) { // 1 Lakh
    const val = (absNum / 1_00_000).toFixed(1)
    return `${sign}${showSymbol && locale === 'ne' ? 'रु ' : ''}${val}L`
  }
  if (absNum >= 1_000) { // 1 Thousand
    const val = (absNum / 1_000).toFixed(1)
    return `${sign}${showSymbol && locale === 'ne' ? 'रु ' : ''}${val}K`
  }

  return new Intl.NumberFormat(locale === 'ne' ? 'ne-IN' : 'en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(absNum)
}

// Parse Nepali number string
export function parseNepaliNumber(input: string): number | null {
  // Remove currency symbols, commas, spaces
  const cleaned = input.replace(/[रु\s,]/g, '').replace(/,/g, '')
  const num = parseFloat(cleaned)

  if (isNaN(num)) return null
  if (num < 0) return null
  return num
}

// Get Nepali fiscal year start date
export function getFiscalYearStart(): Date {
  // Nepal fiscal year starts on April 15 (Baisakh 1 usually falls around April 13-15)
  const currentYear = new Date().getFullYear()
  return new Date(currentYear, 3, 15) // April 15
}

// Get Nepali festival dates (approximate)
export function getNepaliFestivals(year: number): Array<{ name: string; date: Date }> {
  // Major Nepali festivals (approximate Gregorian dates)
  const festivals: Array<{ name: string; bsDate: { year: number, month: number, day: number } }> = [
    { name: 'Bisket Jatra', bsDate: { year, month: 1, day: 1 } },  // Baishakh 1
    { name: 'Teej', bsDate: { year, month: 6, day: 1 } },  // Shrawan 1
    { name: 'Dashain', bsDate: { year, month: 10, day: 1 } },  // Ashwin 1
    { name: 'Tihar', bsDate: { year, month: 10, day: 5 } },  // Kartik 5
    { name: 'Losar', bsDate: { year, month: 1, day: 1 } },  // Tibetan New Year
  ]

  return festivals.map(f => ({
    name: f.name,
    date: bsToAdDate(f.bsDate.year, f.bsDate.month, f.bsDate.day)
  }))
}

// Currency conversion helpers for Nepal
export const CURRENCY_CONFIG = {
  code: 'NPR',
  symbol: 'रु',
  name: 'Nepalese Rupee',
  minorUnit: 100, // 1 NPR = 100 paisa
  decimalPlaces: 2,
  locale: 'en-IN',
  traditionalFormat: 'en-IN', // Indian numbering system
}

// Get currency info
export function getCurrencyInfo(): typeof CURRENCY_CONFIG {
  return CURRENCY_CONFIG
}

// Format amount for Nepalese display
export function formatAmountForNPR(
  amountInPaisa: number,
  options: {
    showSymbol?: boolean
    compact?: boolean
    nepaliNumbering?: boolean
    locale?: 'en' | 'ne'
  } = {}
): string {
  const { showSymbol = true, compact = false, nepaliNumbering = false, locale = 'en' } = options
  const rupees = amountInPaisa / 100

  if (nepaliNumbering) {
    return formatNepaliNumber(Math.round(rupees * 100), {
      showSymbol,
      locale,
    })
  }

  if (compact) {
    return formatNPR(amountInPaisa, { showSymbol, compact: true, locale })
  }

  return formatNPR(amountInPaisa, { showSymbol, compact: false, locale })
}

// Validate Nepali date format
export function isValidNepaliDate(dateStr: string): boolean {
  const bsPattern = /^\d{4}\/\d{2}\/\d{2}$/
  const adPattern = /^\d{4}-\d{2}-\d{2}$/

  if (bsPattern.test(dateStr)) {
    const parts = dateStr.split('/')
    const year = parseInt(parts[0])
    const month = parseInt(parts[1])
    const day = parseInt(parts[2])

    if (year < 1700 || year > 2500 || month < 1 || month > 12 || day < 1 || day > 31) {
      return false
    }

    // Validate using converter
    try {
      const bsDate = new NepaliDate(year, month, day)
      return bsDate.isValid()
    } catch {
      return false
    }
  }

  if (adPattern.test(dateStr)) {
    // Valid AD date format, always valid at this level
    return true
  }

  return false
}

// Convert Nepali date string (BS) to AD
export function convertBsToAd(dateStr: string): Date | null {
  const parts = dateStr.split('/')
  if (parts.length !== 3) return null

  const year = parseInt(parts[0])
  const month = parseInt(parts[1])
  const day = parseInt(parts[2])

  try {
    return bsToAdDate(year, month, day)
  } catch {
    return null
  }
}

// Get Nepali month start/end
export function getBsMonthRange(bsYear: number, bsMonth: number): { start: Date; end: Date } {
  const start = bsToAdDate(bsYear, bsMonth, 1)
  const end = bsToAdDate(bsYear, bsMonth + 1, 0) // Last day of month
  return { start, end }
}