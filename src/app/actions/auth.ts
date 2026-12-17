'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { signUpSchema, signInSchema, resetPasswordSchema, updatePasswordSchema } from '@/lib/validations/schemas'
import type { SignUpInput, SignInInput } from '@/lib/validations/schemas'

export async function signUp(input: SignUpInput) {
  const supabase = createClient()

  // Validate input
  const validation = signUpSchema.safeParse(input)
  if (!validation.success) {
    return {
      error: validation.error.errors[0].message,
      data: null,
    }
  }

  const { email, password, full_name } = validation.data

  // Sign up
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name,
      },
    },
  })

  if (error) {
    return {
      error: error.message,
      data: null,
    }
  }

  // Check if email confirmation is required
  if (data.user && data.user.identities && data.user.identities.length === 0) {
    return {
      error: 'An account with this email already exists',
      data: null,
    }
  }

  revalidatePath('/', 'layout')
  return {
    error: null,
    data: { user: data.user },
  }
}

export async function signIn(input: SignInInput) {
  const supabase = createClient()

  // Validate input
  const validation = signInSchema.safeParse(input)
  if (!validation.success) {
    return {
      error: validation.error.errors[0].message,
      data: null,
    }
  }

  const { email, password } = validation.data

  // Sign in
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    return {
      error: error.message,
      data: null,
    }
  }

  revalidatePath('/', 'layout')
  return {
    error: null,
    data: { user: data.user, session: data.session },
  }
}

export async function signOut() {
  const supabase = createClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/auth/login')
}

export async function resetPassword(input: { email: string }) {
  const supabase = createClient()

  // Validate input
  const validation = resetPasswordSchema.safeParse(input)
  if (!validation.success) {
    return {
      error: validation.error.errors[0].message,
      data: null,
    }
  }

  const { email } = validation.data

  // Send reset email
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/reset-password`,
  })

  if (error) {
    return {
      error: error.message,
      data: null,
    }
  }

  return {
    error: null,
    data: { message: 'Password reset email sent. Check your inbox.' },
  }
}

export async function updatePassword(input: { password: string; confirmPassword: string }) {
  const supabase = createClient()

  // Validate input
  const validation = updatePasswordSchema.safeParse(input)
  if (!validation.success) {
    return {
      error: validation.error.errors[0].message,
      data: null,
    }
  }

  const { password } = validation.data

  // Update password
  const { error } = await supabase.auth.updateUser({
    password,
  })

  if (error) {
    return {
      error: error.message,
      data: null,
    }
  }

  revalidatePath('/', 'layout')
  return {
    error: null,
    data: { message: 'Password updated successfully' },
  }
}

export async function getUser() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

export async function getSession() {
  const supabase = createClient()
  const { data: { session } } = await supabase.auth.getSession()
  return session
}

// OAuth sign in
export async function signInWithProvider(provider: 'google' | 'github') {
  const supabase = createClient()

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
    },
  })

  if (error) {
    return {
      error: error.message,
      url: null,
    }
  }

  if (data.url) {
    redirect(data.url)
  }

  return {
    error: null,
    url: data.url,
  }
}