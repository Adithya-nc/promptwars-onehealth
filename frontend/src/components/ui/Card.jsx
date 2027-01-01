import { forwardRef } from 'react'
import { cn } from '../../utils/formatters'

export const Card = forwardRef(({ className, hover = false, glass = false, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'rounded-2xl border bg-white/75 dark:bg-slate-900/75 backdrop-blur-xl border-slate-200/80 dark:border-slate-800/80 shadow-[0_4px_20px_-2px_rgba(0,0,0,0.05)] dark:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.3)] transition-all duration-200 relative overflow-hidden',
      hover && 'hover:shadow-[0_12px_32px_-4px_rgba(13,148,136,0.12)] hover:border-teal-500/30 hover:-translate-y-0.5 cursor-pointer',
      glass && 'glass',
      className
    )}
    {...props}
  />
))
Card.displayName = 'Card'

export const GlassCard = forwardRef(({ className, hoverGlow = false, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'oh-panel',
      hoverGlow && 'transition-shadow hover:shadow-lg',
      className
    )}
    {...props}
  />
))
GlassCard.displayName = 'GlassCard'

export const CardHeader = forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('flex flex-col space-y-1.5 p-6', className)} {...props} />
))
CardHeader.displayName = 'CardHeader'

export const CardTitle = forwardRef(({ className, ...props }, ref) => (
  <h3 ref={ref} className={cn('text-lg font-semibold leading-none tracking-tight text-[var(--color-text-primary)]', className)} {...props} />
))
CardTitle.displayName = 'CardTitle'

export const CardDescription = forwardRef(({ className, ...props }, ref) => (
  <p ref={ref} className={cn('text-sm text-[var(--color-text-secondary)]', className)} {...props} />
))
CardDescription.displayName = 'CardDescription'

export const CardContent = forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('p-6 pt-0', className)} {...props} />
))
CardContent.displayName = 'CardContent'

export const CardFooter = forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('flex items-center p-6 pt-0', className)} {...props} />
))
CardFooter.displayName = 'CardFooter'
