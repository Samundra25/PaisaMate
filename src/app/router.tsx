/* eslint-disable @typescript-eslint/no-unused-vars */
import './globals.css'
import { createBrowserClient } from '@supabase/ssr'
import { type ReactNode, type ReactElement } from 'react'
import { useEffect } from 'react'
import { type AppRouterInstance } from 'next/dist/next-server/lib/app-router-context'

// Supabase client for auth
function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

export default function Router({
  children,
}: {
  children: ReactNode
}): ReactElement {
  const supabase = createClient()
  const { data: { session } } = await supabase.auth.getSession()

  useEffect(() => {
    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        // Could trigger revalidation or navigation
      }
    )

    return () => subscription.unsubscribe()
  }, [supabase])

  return children
}

// Export for type usage
export type { AppRouterInstance }