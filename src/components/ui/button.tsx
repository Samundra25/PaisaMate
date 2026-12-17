import { cn } from '@/lib/utils/cn'
import { ReactNode } from 'react'

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean
}

export const Button = React.forwardRef<
  HTMLButtonElement,
  ButtonProps
>(({ className, children, variant = 'primary', ...props }, ref) => {
  const Variants = {
    primary: 'bg-emerald-600 text-emerald-50 hover:bg-emerald-500',
    secondary: 'bg-navy-600 text-navy-50 hover:bg-navy-500',
    ghost: 'text-navy-600 hover:bg-navy-50/10',
    danger: 'bg-red-600 text-white hover:bg-red-500',
    success: 'bg-emerald-500 text-white hover:bg-emerald-600',
  }

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none',
        Variants[variant],
        className,
      )}
      ref={ref}
      {...props}
    >
      {children}
    </button>
  )
})

Button.displayName = 'Button'