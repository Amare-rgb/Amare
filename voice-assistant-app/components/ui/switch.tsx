import * as React from 'react'
import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export interface SwitchProps extends React.InputHTMLAttributes<HTMLInputElement> {
  checked: boolean
  onCheckedChange?: (checked: boolean) => void
}

export const Switch = React.forwardRef<HTMLInputElement, SwitchProps>(
  ({ className, checked, onCheckedChange, onChange, ...props }, ref) => {
    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      onCheckedChange?.(event.target.checked)
      onChange?.(event)
    }

    return (
      <label className={cn('relative inline-flex h-7 w-12 cursor-pointer items-center rounded-full bg-slate-700/80 p-1 transition focus-within:ring-2 focus-within:ring-blue-500/60', className)}>
        <input
          type="checkbox"
          ref={ref}
          checked={checked}
          onChange={handleChange}
          className="sr-only"
          {...props}
        />
        <span
          className={cn(
            'block h-5 w-5 rounded-full bg-slate-200 transition duration-200',
            checked ? 'translate-x-5 bg-blue-500' : 'translate-x-0 bg-slate-300'
          )}
        />
      </label>
    )
  }
)

Switch.displayName = 'Switch'
