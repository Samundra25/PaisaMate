'use client'

import { useEffect, useState } from 'react'
import { useSearchParams, useLocation } from 'react-router-dom'
import { useAuth } from '@/lib/hooks/useAuth'
import { formatNPR, formatNPRCompact } from '@/lib/utils/currency'
import { getCurrentDate, formatDate, parseDate, getBsMonthName } from '@/lib/utils/date'
import { TRANSACTION_CATEGORIES, EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '@/lib/constants/index'
import { Calendar, X } from 'lucide-react'

interface DateFilterOption {
  value: string
  label: string
}

export function TopBar() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const dateFormat = searchParams.get('date_format') || 'AD'

  // Get current filter
  const filter = searchParams.get('filter') || 'month'
  const dateRange = searchParams.get('date_range')
    ? JSON.parse(searchParams.get('date_range') || '{}')
    : { start: '', end: '' }

  // Set filter
  const setFilter = (newFilter: string, dateRange?: { start?: string; end?: string }) => {
    const params = new URLSearchParams()
    params.set('filter', newFilter)
    if (dateRange) {
      params.set('date_range', JSON.stringify(dateRange))
    } else {
      params.delete('date_range')
    }
    setSearchParams(params)
  }

  // Date filter options
  const dateFilters: DateFilterOption[] = [
    { value: 'today', label: 'Today' },
    { value: 'week', label: 'This Week' },
    { value: 'month', label: 'This Month' },
    { value: 'year', label: 'This Year' },
    { value: 'custom', label: 'Custom Range' },
  ]

  // Format display date
  const displayDate = useMemo(() => {
    if (filter === 'today') {
      return getCurrentDate(dateFormat as 'AD' | 'BS')
    }
    if (filter === 'week') {
      return formatDate(new Date(), dateFormat as 'AD' | 'BS')
    }
    if (filter === 'month') {
      return `${getBsMonthName(new Date().getMonth() + 1, 'ne')}`
    }
    if (filter === 'year') {
      return new Date().getFullYear().toString()
    }
    return ''
  }, [filter, dateFormat])

  return (
    <header className="flex items-center justify-between gap-4 px-4 py-3 border-b border-border bg-background">
      <div className="flex items-center gap-3">
        <SidebarToggle />
        <h2 className="text-xl font-bold text-navy-500">
          PaisaMate
        </h2>
      </div>

      {/* User profile & controls */}
      <div className="flex items-center gap-3">
        {/* Date filter */}
        <div className="relative">
          <button
            onClick={() => setOpen(!setOpen)}
            className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm focus-visible:outline-none
                     focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <Calendar className="w-4 h-4" />
              <span className="hidden sm:inline">
                {displayDate}
              </span>
            </button>

          {setOpen && (
            <div
              className="absolute right-0 mt-2 w-56 rounded-md bg-navy-900 border border-border shadow-lg p-4
                       z-10 min-w"
              style={{ maxHeight: '200px', overflow: 'auto' }}
            >
              <h3 className="text-sm font-medium mb-3 text-navy-400">Filter by Date</h3>
              <div className="space-y-1">
                {dateFilters.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setFilter(opt.value, getDateRangeParams(opt.value))}
                    className="w-full flex items-center gap-2 rounded-md px-3 py-2 text-sm
                             transition-colors focus-visible:outline-none focus-visible:ring-2
                             focus-visible:ring-ring focus-visible:ring-offset-2
                             {filter === opt.value && 'bg-navy-800 text-navy-50'}"
                  >
                    <span className="font-medium">{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User menu */}
        <div className="flex items-center gap-2">
          {/* Language toggle */}
          <button
            onClick={() => {
              const current = searchParams.get('locale') || 'en'
              const next = current === 'en' ? 'ne' : 'en'
              setSearchParams(new URLSearchParams({ locale: next }))
            }}
            className="flex items-center gap-1 rounded-md px-2 py-1 text-sm
                     focus-visible:outline-none focus-visible:ring-2
                     focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <span className="text-navy-400">EN</span>
            <svg
              className="w-3 h-3 transform rotate-180"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                className="stroke-current"
                d="M19 14l-8 8m0-8l-8-8"
              />
            </button>
            {searchParams.get('locale') === 'ne' ? (
              <span className="text-navy-400">नेपाली</span>
            ) : null}
          </button>

          {/* User avatar */}
          <button
            className="flex items-center gap-2 rounded-full p-2 text-sm focus-visible:outline-none
                     focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            onClick={() => setOpen(!setOpen)}
          >
            <Avatar user={user} />
            <span className="text-navy-400 text-xs font-medium">
              {user?.user_metadata?.full_name || 'Profile'}
            </span>
          </button>
        </div>
      </div>
    </header>
  )
}

// Helper to get date range params
function getDateRangeParams(filter: string): { start?: string; end?: string } {
  const now = new Date()
  const formatDate = (d: Date) => d.toISOString().split('T')[0]

  switch (filter) {
    case 'today':
      return { start: formatDate(startOfDay(now)), end: formatDate(endOfDay(now)) }
    case 'week':
      return {
        start: formatDate(startOfWeek(now, { weekStartsOn: 0 })),
        end: formatDate(endOfWeek(now, { weekStartsOn: 0 })),
      }
    case 'month':
      return {
        start: formatDate(startOfMonth(now)),
        end: formatDate(endOfMonth(now)),
      }
    case 'year':
      return {
        start: formatDate(new Date(now.getFullYear(), 0, 1)),
        end: formatDate(new Date(now.getFullYear(), 11, 31)),
      }
    case 'custom':
      return {}
    default:
      return {}
  }
}

// Avatar component
function Avatar({ user }: { user: any }) {
  return (
    <div className="relative">
      <div
        className="w-8 h-8 rounded-full bg-navy-600 flex items-center justify-center text-xs font-medium text-navy-50"
      >
        {(user?.user_metadata?.full_name?.charAt(0) || 'U').toUpperCase()}
      </div>
    </div>
  )
}