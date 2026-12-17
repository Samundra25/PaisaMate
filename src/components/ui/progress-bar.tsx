import { ReactNode } from 'react'

export interface ProgressBarProps {
  value: number // 0-100 percentage
  className?: string
  reversed?: boolean
}

export const ProgressBar = React.forwardRef<
  HTMLDivElement,
  ProgressBarProps
>(({ value, className, reversed = false, ...props }, ref) => {
  const progress = Math.max(0, Math.min(100, value))

  return (
    <div
      ref={ref}
      className={cn(
        'progress-bar',
        className,
      )}
    >
      <div
        className={cn(
          'progress-fill',
          reversed && 'reverse',
        )}
        style={{ width: `${progress}%` }}
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
      />
    </div>
  )
})

ProgressBar.displayName = 'ProgressBar'