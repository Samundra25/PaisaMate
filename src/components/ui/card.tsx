import { ReactNode } from 'react'

export interface CardProps {
  className?: string
  children: ReactNode
}

export const Card = React.forwardRef<
  HTMLDivElement,
  CardProps
>(({ className, children }, ref) => {
  return (
    <div
      className={cn(
        'rounded-lg border border-border bg-card p-4 shadow-sm',
        className,
      )}
      ref={ref}
    >
      {children}
    </div>
  )
})

Card.displayName = 'Card'