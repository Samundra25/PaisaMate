/**
 * Date utilities with Nepali (Bikram Sambat) support
 * Uses nepali-date-converter library
 */

import { format, parseISO, startOfMonth, endOfMonth, startOfWeek, endOfWeek, startOfDay, endOfDay, subMonths, addMonths, isWithinInterval } from 'date-fns'
import { ne } from 'date-fns/locale'
import { NepaliDate } from 'nepali-date-converter'

export type DateFormat = 'AD' | 'BS'

// Convert AD date to BS
export function adToBs(adDate: Date | string): NepaliDate {
  const date = typeof adDate === 'string' ? parseISO(adDate) : adDate
  return new NepaliDate(date)
}

// Convert BS date to AD
export function bsToAd(bsYear: number, bsMonth: number, bsDay: number): Date {
  return new NepaliDate(bsYear, bsMonth, bsDay).toDate()
}

// Format date based on user's preferred format
export function formatDate(
  date: Date | string,
  dateFormat: DateFormat = 'AD',
  options: {
    formatStr?: string
    locale?: 'en' | 'ne'
  } = {}
): string {
  const { formatStr, locale = 'en' } = options
  const d = typeof date === 'string' ? parseISO(date) : date

  if (dateFormat === 'BS') {
    const bs = adToBs(d)
    if (formatStr) {
      // Custom BS format
      return bs.format(formatStr.replace('YYYY', 'yyyy').replace('MM', 'MM').replace('DD', 'dd'))
    }
    return locale === 'ne'
      ? bs.format('yyyy/MM/dd')
      : bs.format('yyyy/MM/dd')
  }

  // AD format
  const fmt = formatStr || 'MMM dd, yyyy'
  return format(d, fmt, { locale: locale === 'ne' ? ne : undefined })
}

// Format date for input fields (YYYY-MM-DD)
export function formatDateForInput(date: Date | string): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  return format(d, 'yyyy-MM-dd')
}

// Get current date in user's format
export function getCurrentDate(dateFormat: DateFormat = 'AD'): string {
  return formatDate(new Date(), dateFormat)
}

// Get date range for period
export function getDateRange(
  period: 'today' | 'week' | 'month' | 'year' | 'custom',
  customStart?: string,
  customEnd?: string
): { start: Date; end: Date } {
  const now = new Date()

  switch (period) {
    case 'today':
      return { start: startOfDay(now), end: endOfDay(now) }
    case 'week':
      return { start: startOfWeek(now, { weekStartsOn: 0 }), end: endOfWeek(now, { weekStartsOn: 0 }) }
    case 'month':
      return { start: startOfMonth(now), end: endOfMonth(now) }
    case 'year':
      return { start: new Date(now.getFullYear(), 0, 1), end: new Date(now.getFullYear(), 11, 31) }
    case 'custom':
      return {
        start: customStart ? parseISO(customStart) : startOfMonth(now),
        end: customEnd ? parseISO(customEnd) : endOfMonth(now),
      }
    default:
      return { start: startOfMonth(now), end: endOfMonth(now) }
  }
}

// Get month start/end for a given date
export function getMonthRange(date: Date = new Date()): { start: Date; end: Date } {
  return { start: startOfMonth(date), end: endOfMonth(date) }
}

// Get previous month range
export function getPreviousMonthRange(date: Date = new Date()): { start: Date; end: Date } {
  const prev = subMonths(date, 1)
  return getMonthRange(prev)
}

// Get next month range
export function getNextMonthRange(date: Date = new Date()): { start: Date; end: Date } {
  const next = addMonths(date, 1)
  return getMonthRange(next)
}

// Generate array of months for charts
export function getMonthsArray(count: number = 12): { label: string; start: Date; end: Date }[] {
  const months: { label: string; start: Date; end: Date }[] = []
  const current = new Date()

  for (let i = count - 1; i >= 0; i--) {
    const monthDate = subMonths(current, i)
    const { start, end } = getMonthRange(monthDate)
    months.push({
      label: format(monthDate, 'MMM yyyy'),
      start,
      end,
    })
  }

  return months
}

// Check if date is in range
export function isDateInRange(date: Date | string, start: Date, end: Date): boolean {
  const d = typeof date === 'string' ? parseISO(date) : date
  return isWithinInterval(d, { start, end })
}

// Format relative time (e.g., "2 days ago")
export function formatRelativeTime(date: Date | string, locale: 'en' | 'ne' = 'en'): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffMinutes = Math.floor(diffMs / (1000 * 60))

  if (locale === 'ne') {
    if (diffDays > 30) return formatDate(d, 'AD', { locale: 'ne' })
    if (diffDays > 0) return `${diffDays} दिन अगाडि`
    if (diffHours > 0) return `${diffHours} घण्टा अगाडि`
    if (diffMinutes > 0) return `${diffMinutes} मिनेट अगाडि`
    return 'अहिले'
  }

  if (diffDays > 30) return format(d, 'MMM dd, yyyy')
  if (diffDays > 0) return `${diffDays}d ago`
  if (diffHours > 0) return `${diffHours}h ago`
  if (diffMinutes > 0) return `${diffMinutes}m ago`
  return 'Just now'
}

// Get BS month name in Nepali
export function getBsMonthName(month: number, locale: 'en' | 'ne' = 'en'): string {
  const monthsEn = [
    'Baisakh', 'Jestha', 'Ashadh', 'Shrawan', 'Bhadra', 'Ashwin',
    'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra'
  ]
  const monthsNe = [
    'बैशाख', 'जेठ', 'असार', 'श्रावण', 'भदौ', 'असोज',
    'कार्तिक', 'मंसिर', 'पुष', 'माघ', 'फाल्गुन', 'चैत्र'
  ]
  return locale === 'ne' ? monthsNe[month - 1] : monthsEn[month - 1]
}

// Parse date string in various formats
export function parseDate(input: string): Date | null {
  // Try ISO format first
  let date = parseISO(input)
  if (!isNaN(date.getTime())) return date

  // Try DD/MM/YYYY
  const dmY = input.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (dmY) {
    date = new Date(parseInt(dmY[3]), parseInt(dmY[2]) - 1, parseInt(dmY[1]))
    if (!isNaN(date.getTime())) return date
  }

  // Try YYYY/MM/DD (BS format)
  const ymd = input.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/)
  if (ymd) {
    // Assume BS, convert to AD
    return bsToAd(parseInt(ymd[1]), parseInt(ymd[2]), parseInt(ymd[3]))
  }

  return null
}