'use client'

import { useState } from 'react'
import { Check, Clock, UserRound, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { activeBookingsAsLearner, balanceOf, bookSession, MAX_ACTIVE_BOOKINGS, memberName, slotHolder } from '@/lib/skillswap/logic'
import { useSkillSwap } from './store'
import { Badge, CreditChip, EmptyState, PageHeader, Panel, formatDate, formatTime, inputClass, labelClass } from './ui'
import type { TabId } from './app-shell'

export function BookingView({
  offerId,
  onOfferChange,
  onNavigate,
}: {
  offerId: string | null
  onOfferChange: (id: string | null) => void
  onNavigate: (tab: TabId) => void
}) {
  const { data, now, currentMember, run } = useSkillSwap()
  const [slotId, setSlotId] = useState<string | null>(null)
  const offer = data.offers.find((o) => o.id === offerId) ?? null
  const balance = balanceOf(data, currentMember.id)
  const active = activeBookingsAsLearner(data, currentMember.id).length
  const own = offer?.mentorId === currentMember.id

  const slots = (offer?.slots ?? [])
    .map((s) => {
      const holder = slotHolder(data, s.id)
      const past = new Date(s.start).getTime() <= now
      return { ...s, state: past ? 'Past' : holder ? 'Booked' : 'Available' } as const
    })
    .sort((a, b) => a.start.localeCompare(b.start))

  const selected = slots.find((s) => s.id === slotId && s.state === 'Available')

  const checks = offer
    ? [
        { ok: !own, label: own ? 'This is your own offer' : 'Not your own offer' },
        { ok: balance >= offer.credits, label: `Balance ${balance} credits (needs ${offer.credits})` },
        { ok: active < MAX_ACTIVE_BOOKINGS, label: `Active bookings ${active} of ${MAX_ACTIVE_BOOKINGS}` },
      ]
    : []

  const confirm = () => {
    if (!offer || !selected) return
    const ok = run((d, t) => bookSession(d, currentMember.id, offer.id, selected.id, t))
    if (ok) {
      setSlotId(null)
      onNavigate('sessions')
    }
  }

  return (
    <>
      <PageHeader title="Session Booking" description="Choose a skill offer, pick an open time slot and pay instantly with credits." />

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Panel className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="bk-offer" className={labelClass}>Skill offer</label>
            <select
              id="bk-offer"
              value={offerId ?? ''}
              onChange={(e) => {
                onOfferChange(e.target.value || null)
                setSlotId(null)
              }}
              className={inputClass}
            >
              <option value="">Select a skill offer…</option>
              {data.offers.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.title} — {memberName(data, o.mentorId)} ({o.credits} cr){o.mentorId === currentMember.id ? ' · your offer' : ''}
                </option>
              ))}
            </select>
          </div>

          {!offer ? (
            <EmptyState title="No offer selected" description="Pick an offer above or use Book session in the marketplace." />
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-muted p-4 text-sm">
                <span className="font-semibold">{offer.title}</span>
                <span className="inline-flex items-center gap-1 text-muted-foreground"><UserRound className="size-4" aria-hidden="true" />{memberName(data, offer.mentorId)}</span>
                <span className="inline-flex items-center gap-1 text-muted-foreground"><Clock className="size-4" aria-hidden="true" />{offer.durationMin} min</span>
                <Badge>{offer.level}</Badge>
                <CreditChip amount={offer.credits} />
              </div>

              <fieldset className="flex flex-col gap-3">
                <legend className={`${labelClass} mb-2`}>Time slot</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {slots.map((s) => {
                    const disabled = s.state !== 'Available' || own
                    const isSelected = selected?.id === s.id
                    return (
                      <button
                        key={s.id}
                        type="button"
                        disabled={disabled}
                        aria-pressed={isSelected}
                        onClick={() => setSlotId(s.id)}
                        className={cn(
                          'flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors',
                          isSelected ? 'border-primary bg-primary/5 ring-2 ring-primary/30' : 'border-border hover:border-primary/40',
                          disabled && 'cursor-not-allowed opacity-60 hover:border-border',
                        )}
                      >
                        <span className="flex flex-col">
                          <span className="font-medium">{formatDate(s.start)}</span>
                          <span className="text-sm text-muted-foreground">{formatTime(s.start)}</span>
                        </span>
                        <Badge
                          className={cn(
                            s.state === 'Available' && 'bg-success/10 text-success',
                            s.state === 'Booked' && 'bg-destructive/10 text-destructive',
                            s.state === 'Past' && 'bg-muted text-muted-foreground',
                          )}
                        >
                          {s.state}
                        </Badge>
                      </button>
                    )
                  })}
                </div>
              </fieldset>
            </>
          )}
        </Panel>

        <Panel className="flex h-fit flex-col gap-4">
          <h2 className="text-lg font-bold">Booking summary</h2>
          {offer ? (
            <>
              <ul className="flex flex-col gap-2 text-sm">
                {checks.map((c) => (
                  <li key={c.label} className="flex items-center gap-2">
                    {c.ok ? <Check className="size-4 text-success" aria-hidden="true" /> : <X className="size-4 text-destructive" aria-hidden="true" />}
                    <span className={c.ok ? '' : 'text-destructive'}>{c.label}</span>
                  </li>
                ))}
                <li className="flex items-center gap-2 text-muted-foreground">
                  <Check className="size-4" aria-hidden="true" /> Overlap check runs on confirm
                </li>
              </ul>
              <div className="flex items-center justify-between border-t border-border pt-4 text-sm">
                <span className="text-muted-foreground">Selected slot</span>
                <span className="font-medium">{selected ? `${formatDate(selected.start)}, ${formatTime(selected.start)}` : 'None'}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Balance after booking</span>
                <span className="font-semibold tabular-nums">{balance - offer.credits} credits</span>
              </div>
              <Button className="h-11" disabled={!selected || own} onClick={confirm}>
                Confirm &amp; pay {offer.credits} credits
              </Button>
              {!selected && !own && <p className="text-xs text-muted-foreground">Select an available slot to continue.</p>}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Select an offer to see the summary.</p>
          )}
        </Panel>
      </div>
    </>
  )
}
