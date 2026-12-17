'use client'

import { useState, useEffect } from 'react'
import { format, parseISO, startOfMonth, endOfMonth } from 'date-fns'
import { NepaliDate } from 'nepali-date-converter'
import { useSearchParams, useLocation } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react'

interface DatePickerProps {
  initialDate?: Date
  onSelect: (date: Date) => void
  mode: 'AD' | 'BS'
  initialMode?: 'AD' | 'BS'
}

export function DatePicker({ initialDate, onSelect, mode, initialMode = 'AD' }: DatePickerProps) {
  const [selectedDate, setSelectedDate] = useState<Date>(initialDate || new Date())
  const [selectedBsDate, setSelectedBsDate] = useState<{ year: number, month: number, day: number } | null>(null)
  const [mode, setMode] = useState<'AD' | 'BS'>(initialMode)
  const [visible, setVisible] = useState(false)

  // Initialize BS date from selected AD date
  useEffect(() => {
    if (mode === 'BS') {
      const bs = new NepaliDate(selectedDate)
      setSelectedBsDate({ year: bs.year, month: bs.month, day: bs.day })
    } else {
      setSelectedBsDate(null)
    }
  }, [mode, selectedDate])

  // Convert BS to AD
  const bsToAd = (year: number, month: number, day: number): Date => {
    const bsDate = new NepaliDate(year, month, day)
    return bsDate.toDate()
  }

  // Apply BS date selection
  const applyBsDate = (year: number, month: number, day: number) => {
    const adDate = bsToAd(year, month, day)
    setSelectedDate(adDate)
    setSelectedBsDate({ year, month, day })
    onSelect(adDate)
    setVisible(false)
  }

  // Format display
  const displayDate = mode === 'AD'
    ? format(selectedDate, 'MMM dd, yyyy')
    : `${selectedBsDate?.year} ${getBsMonthName(selectedBsDate?.month || 1)} ${selectedBsDate?.day}`

  const getBsMonthName = (month: number): string => {
    const months = [
      'Baisakh', 'Jestha', 'Ashadh', 'Shrawan',
      'Bhadra', 'Ashwin', 'Kartik', 'Mangsir',
      'Poush', 'Magh', 'Falgun', 'Chaitra'
    ]
    return months[month - 1] || ''
  }

  return (
    <div className="relative">
      {/* Trigger button */}
      <button
        onClick={() => setVisible(true)}
        className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm focus-visible:outline-none
                 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2
                 bg-background hover:bg-navy-50"
        >
          <span className="font-medium">
            {mode === 'AD' ? 'Select Date' : 'Select BS Date'}
          </span>
          <svg className="w-4 h-4 transform rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path className="stroke-current" d="M19 14l-8-8m0-8L3 13" />
          </svg>
          <span className="text-xs text-muted-foreground">{mode === 'AD' ? 'AD' : 'BS'}</span>
        </button>

        {/* Calendar Popup */}
        {visible && (
          <div
            className="absolute right-0 mt-2 w-80 rounded-md bg-navy-900 border border-border shadow-lg p-6 z-10 max-h-[400px] overflow-y-auto"
            style={{ maxWidth: 'calc(100vw - 1rem)' }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium text-navy-400">
                {mode === 'AD' ? 'Select Date' : 'Select Bikram Sambat Date'}
              </h3>
              <button
                onClick={() => setVisible(false)}
                className="text-navy-400 hover:text-navy-600"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mode Toggle */}
            <div className="flex gap-2 mb-4">
              <button
                onClick={() => setMode('AD')}
                className="flex-1 rounded-md px-2 py-1 text-xs font-medium transition-colors
                         {mode === 'AD' && 'bg-emerald-100 text-emerald-600'
                          }{mode !== 'AD' && 'bg-navy-50 text-navy-600'}"
                aria-label="AD Mode"
                >
                AD
              </button>
              <button
                onClick={() => setMode('BS')}
                className="flex-1 rounded-md px-2 py-1 text-xs font-medium transition-colors
                         {mode === 'BS' && 'bg-emerald-100 text-emerald-600'
                          }{mode !== 'BS' && 'bg-navy-50 text-navy-600'}"
                aria-label="BS Mode"
                >
                BS
              </button>
            </div>

            {/* Calendar */}
            <div className="grid grid-cols-7 gap-1 text-xs font-medium text-navy-400 mb-4">
              <div>Sun</div>
              <div>Mon</div>
              <div>Tue</div>
              <div>Wed</div>
              <div>Thu</div>
              <div>Fri</div>
              <div>Sat</div>
            </div>

            <div className="grid grid-cols-7 gap-1">
              {/* Navigation */}
              <div className="col-span-7 flex justify-between mb-2">
                <button
                  onClick={() => {
                    if (mode === 'AD') {
                      setSelectedDate(startOfMonth(selectedDate))
                    } else {
                      // Go to previous BS month
                      const bs = new NepaliDate(selectedDate)
                      bs.month -= 1
                      if (bs.month < 1) {
                        bs.month = 12
                        bs.year -= 1
                      }
                      setSelectedBsDate({ year: bs.year, month: bs.month, day: Math.min(bs.day, bs.daysInMonth) })
                    }
                  }}
                  className="px-2 py-1 text-navy-400 hover:text-navy-600"
                  aria-label="Previous month"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path className="stroke-current" d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <button
                  onClick={() => {
                    if (mode === 'AD') {
                      setSelectedDate(addMonths(selectedDate, 1))
                    } else {
                      // Go to next BS month
                      const bs = new NepaliDate(selectedDate)
                      bs.month += 1
                      if (bs.month > 12) {
                        bs.month = 1
                        bs.year += 1
                      }
                      setSelectedBsDate({ year: bs.year, month: bs.month, day: Math.min(bs.day, bs.daysInMonth) })
                    }
                  }}
                  className="px-2 py-1 text-navy-400 hover:text-navy-600"
                  aria-label="Next month"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path className="stroke-current" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>

              {/* Days */}
              {(() => {
                const days: any[] = []
                const firstDayOfMonth = mode === 'AD'
                  ? new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
                  : bsToAd(selectedBsDate?.year || 2080, selectedBsDate?.month || 1, 1)

                const startingDay = firstDayOfMonth.getDay() // 0 = Sunday
                const daysInMonth = mode === 'AD'
                  ? new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0).getDate()
                  : selectedBsDate?.daysInMonth || 28

                const month = mode === 'AD'
                  ? selectedDate.getMonth() + 1
                  : selectedBsDate?.month || 1
                const year = mode === 'AD'
                  ? selectedDate.getFullYear()
                  : selectedBsDate?.year || 2080

                // Empty cells before first day
                for (let i = 0; i < startingDay; i++) {
                  days.push(<div key={i} className="select-none" />)
                }

                // Day cells
                for (let day = 1; day <= daysInMonth; day++) {
                  const currentDate = mode === 'AD'
                    ? new Date(year, month - 1, day)
                    : bsToAd(year, month, day)

                  const isToday =
                    mode === 'AD'
                      ? selectedDate.getFullYear() === new Date().getFullYear()
                        && selectedDate.getMonth() === new Date().getMonth()
                        && selectedDate.getDate() === new Date().getDate()
                      : selectedBsDate?.year === new NepaliDate().year
                        && selectedBsDate?.month === new NepaliDate().month
                        && selectedBsDate?.day === new NepaliDate().day

                  const isSelected =
                    mode === 'AD'
                      ? selectedDate.getFullYear() === selectedDate.getFullYear()
                        && selectedDate.getMonth() === selectedDate.getMonth()
                        && selectedDate.getDate() === selectedDate.getDate()
                      : selectedBsDate?.year === selectedBsDate?.year
                        && selectedBsDate?.month === selectedBsDate?.month
                        && selectedBsDate?.day === selectedBsDate?.day

                  days.push(
                    <div
                      key={day}
                      onClick={() => applyBsDate(year, month, day)}
                      className={cn(
                        'select-rounded select-hover select-active',
                        isSelected && 'bg-emerald-600 text-white',
                        isToday && 'bg-navy-200 text-navy-800',
                        'cursor-pointer'
                      )}
                    >
                      {day}
                    </div>
                  )
                }

                // Empty cells after last day
                const totalCells = startingDay + daysInMonth
                const remaining = 42 - totalCells // 6 weeks * 7 days
                for (let i = 0; i < remaining; i++) {
                  days.push(<div key={i + daysInMonth + startingDay} className="select-none" />)
                }

                return days
              })()}
            </div>

            {/* Apply/Cancel buttons */}
            <div className="flex gap-3 pt-4 border-t border-border">
              <button
                onClick={() => setVisible(false)}
                className="flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors
                         focus-visible:outline-none focus-visible:ring-2
                         focus-visible:ring-ring focus-visible:ring-offset-2
                         bg-navy-50 text-navy-600 hover:bg-navy-100"
                aria-label="Cancel"
                >
                Cancel
              </button>
              <button
                onClick={() => {
                  let finalDate: Date
                  if (mode === 'AD') {
                    finalDate = selectedDate
                  } else {
                    finalDate = bsToAd(selectedBsDate!.year, selectedBsDate!.month, selectedBsDate!.day)
                  }
                  onSelect(finalDate)
                  setVisible(false)
                }}
                className="flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors
                         focus-visible:outline-none focus-visible:ring-2
                         focus-visible:ring-ring focus-visible:ring-offset-2
                         bg-emerald-600 text-emerald-50 hover:bg-emerald-500"
                aria-label="Apply"
                >
                Apply
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}