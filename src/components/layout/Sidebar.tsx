'use client'

import { useEffect, useState } from 'react'
import { useSearchParams, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/lib/hooks/useAuth'
import { ACCOUNT_TYPES, TRANSACTION_TYPES, BUDGET_PERIODS } from '@/lib/constants/index'
import { formatNPRCompact, formatNPR } from '@/lib/utils/currency'

interface NavItem {
  title: string
  href: string
  icon: string
  subitems?: NavItem[]
}

export function Sidebar() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)

  // Check if current path matches
  const isActive = (href: string) => {
    const normalizedHref = href.replace(/\/$/, '')
    const normalizedPath = location.pathname.replace(/\/$/, '')
    return normalizedPath === normalizedHref || normalizedPath.startsWith(normalizedHref + '/')
  }

  const navItems: NavItem[] = [
    { title: 'Dashboard', href: '/', icon: 'home' },
    { title: 'Transactions', href: '/transactions', icon: 'history' },
    { title: 'Income', href: '/income', icon: 'arrow-down-a-z' },
    { title: 'Expenses', href: '/expenses', icon: 'arrow-up-a-z' },
    { title: 'Accounts', href: '/accounts', icon: 'wallet' },
    { title: 'Budgets', href: '/budgets', icon: 'chart-bar' },
    { title: 'Savings Goals', href: '/savings', icon: 'piggy-bank' },
    { title: 'Reports', href: '/reports', icon: 'bar-chart-2' },
    { title: 'Settings', href: '/settings', icon: 'sliders-horizontal' },
  ]

  return (
    <aside
      className="fixed left-0 top-0 h-full w-64 bg-navy-900 text-white p-4 flex-shrink-0 transition-transform transform-gpu
               data-[state=closed]:translate-x-full data-[state=open]:translate-x-0
               shadow-2xl z-50"
    >
      <div className="flex flex-col h-full">
        {/* Header */}
        <header className="mb-6">
          <h1 className="text-xl font-bold text-navy-50 tracking-wider">
            PaisaMate
          </h1>
          <p className="text-sm text-navy-400 mt-1">
            Your Money, Your Control
          </p>
        </header>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto space-y-1">
          {navItems.map((item) => (
            <button
              key={item.title}
              onClick={() => navigate(item.href)}
              className="flex items-center rounded-md px-3 py-2.5 text-sm font-medium
                       transition-colors focus-visible:outline-none focus-visible:ring-2
                       focus-visible:ring-ring focus-visible:ring-offset-2
                       data-[state=closed]:hidden data-[state=open]:block
                       {isActive(item.href) && 'bg-navy-800 text-navy-50'}"
              aria-current={isActive(item.href) ? 'page' : 'false'}
            >
              <svg
                className="w-4 h-4 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  className="stroke-current"
                  d={item.icon === 'home' ? 'M3 12l2-2m0 4l2-2M7 6l3 3L7 18m11 4l-3-3m0 4l-3 3M15 12l3 3m3-3l3-3M9 18v-6l3-3v6' : item.icon === 'history' ? 'M14 5v14l-5-5M9 15l10-10M6 10l3 9h6l3-9M11 5l.001 12c-.04.6-.4 1.1-.9.8L3 13l.05-.07L12 3l.95.07c.5.3.8.7.8 1v.001z' : item.icon === 'arrow-down-a-z' ? 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z' : item.icon === 'arrow-up-a-z' ? 'M15 9l-6 6m0 0l6 6m-6-6v12l-6-6M6 12a6 6 0 0112 0v6h6v-6z' : item.icon === 'wallet' ? 'M12 7v6l4 4m4-4v12a4 4 0 01-8 0V7a4 4 0 018 0z' : item.icon === 'chart-bar' ? 'M12 5v14l.375 2.25-2.125.75-2.125-.75.375-2.25L12 3l9 3v-3zM3 12l2-2m0 4l2-2m7.51 4.16A7.97 7.97 0 0112 15c.68 0 1.339-.07 1.987-.208l.398-.09M12 3l.move0 3v8m0 0l-3.5-1.948M15.5 7.5l3 3L15 12l-3-3v5.582m7.51-4.16l-.388.09A7.97 7.97 0 0112 7a7.97 7.97 0 011.268.652l.388.09m0 0l-.388.09c-.65.099-.18.54.388 1.17l-.388.09c-.55-.55-.18-1.17.388-1.17z' : 'M12 7v6l4 4m-4 4v12a4 4 0 01-8 0V7a4 4 0 018 0z'}"
                />
              </svg>
              {item.title}
            </button>
          ))}
        </nav>

        {/* Bottom actions */}
        <div className="mt-6 pt-6 border-t border-border">
          <button
            onClick={() => navigate('/transactions')}
            className="w-full rounded-md px-3 py-2.5 text-sm font-medium transition-colors
                     focus-visible:outline-none focus-visible:ring-2
                     focus-visible:ring-ring focus-visible:ring-offset-2
                     bg-emerald-600 text-emerald-50 hover:bg-emerald-500"
          >
            + Add Transaction
          </button>
        </div>
      </div>
    </aside>
  )
}