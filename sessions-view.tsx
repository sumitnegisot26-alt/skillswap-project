'use client'

import { useState } from 'react'
import { Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { cancelBooking, memberName, rateBooking, refundFor } from '@/lib/skillswap/logic'
import type { Booking, BookingStatus } from '@/lib/skillswap/types'
import { useSkillSwap } from './store'
import { CreditChip, EmptyState, Modal, PageHeader, Panel, StatusBadge, formatDate, formatTime } from './ui'
import type { TabId } from './app-shell'

const FILTERS: Array<'All' | BookingStatus> = ['All', 'Booked', 'Completed', 'Cancelled']

export function SessionsView({ onNavigate }: { onNavigate: (tab: TabId) => void }) {
  const { data, now, currentMember, run } = useSkillSwap()
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All')
  const [cancelling, setCancelling] = useState<Booking | null>(null)
  const [rating, setRating] = useState<Booking | null>(null)
  const [stars, setStars] = useState(0)

  const mine = data.bookings
    .filter((b) => b.learnerId === currentMember.id)
    .sort((a, b) => b.start.localeCompare(a.start))
  const shown = mine.filter((b) => filter === 'All' || b.status === filter)
  const title = (b: Booking) => data.offers.find((o) => o.id === b.offerId)?.title ?? 'Removed offer'

  return (
    <>
      <PageHeader title="My Sessions" description="Sessions you booked as a learner. Cancel upcoming ones or rate completed ones.">
        <Button className="h-10 px-4" onClick={() => onNavigate('marketplace')}>Book another session</Button>
      </PageHeader>

      <div role="tablist" aria-label="Filter sessions by status" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={filter === f}
            onClick={() => setFilter(f)}
            className={cn(
              'rounded-full border px-4 py-1.5 text-sm font-medium transition-colors',
              filter === f ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:border-primary/40',
            )}
          >
            {f} ({f === 'All' ? mine.length : mine.filter((b) => b.status === f).length})
          </button>
        ))}
      </div>

      <Panel className="p-0">
        {shown.length === 0 ? (
          <div className="p-5"><EmptyState title="No sessions here" description="Book a skill from the marketplace to get started." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[52rem] text-sm">
              <thead className="border-b border-border bg-muted text-left text-muted-foreground">
                <tr>
                  {['Booking ID', 'Skill', 'Mentor', 'Date', 'Time', 'Credits', 'Status', 'Actions'].map((h) => (
                    <th key={h} scope="col" className="px-4 py-2.5 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((b) => {
                  const started = new Date(b.start).getTime() <= now
                  return (
                    <tr key={b.id} className="border-b border-border last:border-0">
                      <td className="px-4 py-3 font-mono text-xs">{b.id}</td>
                      <td className="px-4 py-3 font-medium">{title(b)}</td>
                      <td className="px-4 py-3">{memberName(data, b.mentorId)}</td>
                      <td className="whitespace-nowrap px-4 py-3">{formatDate(b.start)}</td>
                      <td className="whitespace-nowrap px-4 py-3">{formatTime(b.start)}</td>
                      <td className="px-4 py-3">
                        <CreditChip amount={b.credits} />
                        {b.status === 'Cancelled' && <span className="ml-1 text-xs text-muted-foreground">refunded {b.refund ?? 0}</span>}
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                      <td className="px-4 py-3">
                        {b.status === 'Booked' && !started && (
                          <Button variant="destructive" className="h-8 px-3" onClick={() => setCancelling(b)}>Cancel</Button>
                        )}
                        {b.status === 'Booked' && started && <span className="text-xs text-muted-foreground">Awaiting mentor completion</span>}
                        {b.status === 'Completed' && typeof b.rating !== 'number' && (
                          <Button variant="secondary" className="h-8 px-3" onClick={() => { setRating(b); setStars(0) }}>Rate session</Button>
                        )}
                        {b.status === 'Completed' && typeof b.rating === 'number' && (
                          <span className="inline-flex items-center gap-1 text-sm">
                            <Star className="size-4 fill-brand-purple text-brand-purple" aria-hidden="true" /> You rated {b.rating}/5
                          </span>
                        )}
                        {b.status === 'Cancelled' && <span className="text-xs text-muted-foreground">Slot released</span>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Modal open={!!cancelling} onClose={() => setCancelling(null)} title="Cancel this session?">
        {cancelling && (() => {
          const refund = refundFor(cancelling, Date.now())
          const full = refund === cancelling.credits
          return (
            <>
              <p className="leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground">{title(cancelling)}</span> on {formatDate(cancelling.start)} at {formatTime(cancelling.start)}.
              </p>
              <div className={cn('rounded-xl p-4 text-sm leading-relaxed', full ? 'bg-success/10' : 'bg-destructive/10')}>
                {full
                  ? `Cancelling at least 2 hours before start: full refund of ${refund} credits.`
                  : `Less than 2 hours before start: 50% refund (rounded down) of ${refund} of ${cancelling.credits} credits.`}
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" className="h-10 px-4" onClick={() => setCancelling(null)}>Keep session</Button>
                <Button
                  variant="destructive"
                  className="h-10 px-4"
                  onClick={() => {
                    run((d, t) => cancelBooking(d, currentMember.id, cancelling.id, t))
                    setCancelling(null)
                  }}
                >
                  Cancel &amp; refund {refund}
                </Button>
              </div>
            </>
          )
        })()}
      </Modal>

      <Modal open={!!rating} onClose={() => setRating(null)} title="Rate your session">
        {rating && (
          <>
            <p className="text-muted-foreground">How was <span className="font-semibold text-foreground">{title(rating)}</span> with {memberName(data, rating.mentorId)}?</p>
            <fieldset>
              <legend className="sr-only">Rating from 1 to 5</legend>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setStars(n)}
                    aria-pressed={stars === n}
                    aria-label={`${n} star${n > 1 ? 's' : ''}`}
                    className="rounded-md p-1 hover:bg-muted"
                  >
                    <Star className={cn('size-8', n <= stars ? 'fill-brand-purple text-brand-purple' : 'text-border')} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="flex justify-end gap-2">
              <Button variant="outline" className="h-10 px-4" onClick={() => setRating(null)}>Not now</Button>
              <Button
                className="h-10 px-4"
                disabled={stars < 1}
                onClick={() => {
                  if (run((d) => rateBooking(d, currentMember.id, rating.id, stars))) setRating(null)
                }}
              >
                Submit {stars > 0 ? `${stars}/5` : 'rating'}
              </Button>
            </div>
          </>
        )}
      </Modal>
    </>
  )
}
