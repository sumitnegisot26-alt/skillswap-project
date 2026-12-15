'use client'

import { useEffect, useRef } from 'react'
import { Coins, Star, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { BookingStatus } from '@/lib/skillswap/types'

export const inputClass =
  'h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40'

export const labelClass = 'text-sm font-medium text-foreground'

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
}

export function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

export function Panel({ className, children }: { className?: string; children: React.ReactNode }) {
  return <section className={cn('rounded-2xl border border-border bg-card p-5 shadow-sm', className)}>{children}</section>
}

export function PageHeader({ title, description, children }: { title: string; description: string; children?: React.ReactNode }) {
  return (
    <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="text-balance text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
        <p className="text-pretty leading-relaxed text-muted-foreground">{description}</p>
      </div>
      {children}
    </header>
  )
}

export function Badge({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground', className)}>
      {children}
    </span>
  )
}

export function CreditChip({ amount, signed = false, className }: { amount: number; signed?: boolean; className?: string }) {
  const positive = amount > 0
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-semibold tabular-nums',
        signed ? (positive ? 'bg-success/10 text-success' : amount < 0 ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground') : 'bg-brand-purple-soft text-accent-foreground',
        className,
      )}
    >
      <Coins className="size-3.5" aria-hidden="true" />
      {signed && positive ? '+' : ''}
      {amount}
      <span className="sr-only"> credits</span>
    </span>
  )
}

export function Stars({ value, count }: { value: number; count?: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <Star className="size-4 fill-brand-purple text-brand-purple" aria-hidden="true" />
      <span className="font-semibold tabular-nums">{count === 0 ? 'New' : value.toFixed(1)}</span>
      {typeof count === 'number' && count > 0 && <span className="text-muted-foreground">({count})</span>}
    </span>
  )
}

const statusStyles: Record<BookingStatus, string> = {
  Booked: 'bg-primary/10 text-primary',
  Completed: 'bg-success/10 text-success',
  Cancelled: 'bg-destructive/10 text-destructive',
}

export function StatusBadge({ status }: { status: BookingStatus }) {
  return <Badge className={statusStyles[status]}>{status}</Badge>
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-xl border border-dashed border-border px-6 py-10 text-center">
      <p className="font-semibold">{title}</p>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  )
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label={title}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-border bg-card p-0 text-card-foreground shadow-xl backdrop:bg-foreground/40"
    >
      {open && (
        <div className="flex flex-col gap-4 p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 className="text-xl font-bold">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Close dialog"
            >
              <X className="size-5" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  )
}
