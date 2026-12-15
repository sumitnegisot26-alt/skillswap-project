'use client'

import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { availableSlots, completeBooking, createOffer, MAX_COST, MIN_COST, memberName, offerRating } from '@/lib/skillswap/logic'
import { CATEGORIES, LEVELS } from '@/lib/skillswap/types'
import { useSkillSwap } from './store'
import { Badge, CreditChip, EmptyState, PageHeader, Panel, Stars, StatusBadge, formatDate, formatTime, inputClass, labelClass } from './ui'

function toLocalInput(ms: number) {
  const d = new Date(ms)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function defaultSlot(dayOffset: number) {
  const d = new Date()
  d.setDate(d.getDate() + dayOffset)
  d.setHours(18, 0, 0, 0)
  return toLocalInput(d.getTime())
}

const emptyForm = () => ({
  title: '',
  category: '',
  level: '',
  durationMin: '60',
  credits: '2',
  description: '',
  slots: [defaultSlot(1)],
})

export function MentorDeskView() {
  const { data, now, currentMember, run } = useSkillSwap()
  const [form, setForm] = useState(emptyForm)
  const set = <K extends keyof ReturnType<typeof emptyForm>>(key: K, value: ReturnType<typeof emptyForm>[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  const myBookings = data.bookings
    .filter((b) => b.mentorId === currentMember.id)
    .sort((a, b) => b.start.localeCompare(a.start))
  const myOffers = data.offers.filter((o) => o.mentorId === currentMember.id)
  const title = (offerId: string) => data.offers.find((o) => o.id === offerId)?.title ?? 'Removed offer'

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const ok = run((d, t) =>
      createOffer(
        d,
        currentMember.id,
        {
          title: form.title,
          category: form.category,
          level: form.level,
          durationMin: Number(form.durationMin),
          credits: Number(form.credits),
          description: form.description,
          slotStarts: form.slots,
        },
        t,
      ),
    )
    if (ok) setForm(emptyForm())
  }

  return (
    <>
      <PageHeader title="Mentor Desk" description={`Teach as ${currentMember.name}. Credits reach your wallet only when you complete a session.`} />

      <div className="grid gap-6 xl:grid-cols-[1fr_1.25fr]">
        <Panel>
          <h2 className="mb-4 text-lg font-bold">Create a skill offer</h2>
          <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="of-title" className={labelClass}>Title *</label>
              <input id="of-title" value={form.title} onChange={(e) => set('title', e.target.value)} maxLength={80} placeholder="e.g. Intro to Watercolour" className={inputClass} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="of-category" className={labelClass}>Category *</label>
                <select id="of-category" value={form.category} onChange={(e) => set('category', e.target.value)} className={inputClass}>
                  <option value="">Choose…</option>
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="of-level" className={labelClass}>Level *</label>
                <select id="of-level" value={form.level} onChange={(e) => set('level', e.target.value)} className={inputClass}>
                  <option value="">Choose…</option>
                  {LEVELS.map((l) => <option key={l}>{l}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="of-duration" className={labelClass}>Duration (minutes) *</label>
                <input id="of-duration" type="number" min={15} max={240} step={15} value={form.durationMin} onChange={(e) => set('durationMin', e.target.value)} className={inputClass} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="of-credits" className={labelClass}>Credit cost ({MIN_COST}-{MAX_COST}) *</label>
                <input id="of-credits" type="number" min={MIN_COST} max={MAX_COST} step={1} value={form.credits} onChange={(e) => set('credits', e.target.value)} className={inputClass} />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="of-desc" className={labelClass}>Short description</label>
              <textarea id="of-desc" value={form.description} onChange={(e) => set('description', e.target.value)} maxLength={240} rows={2} className={`${inputClass} h-auto py-2 leading-relaxed`} />
            </div>
            <fieldset className="flex flex-col gap-2">
              <legend className={`${labelClass} mb-1.5`}>Time slots * (at least one, in the future)</legend>
              {form.slots.map((s, i) => (
                <div key={i} className="flex gap-2">
                  <label htmlFor={`of-slot-${i}`} className="sr-only">Slot {i + 1}</label>
                  <input
                    id={`of-slot-${i}`}
                    type="datetime-local"
                    value={s}
                    min={toLocalInput(now)}
                    onChange={(e) => set('slots', form.slots.map((v, j) => (j === i ? e.target.value : v)))}
                    className={inputClass}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    className="size-10"
                    disabled={form.slots.length === 1}
                    aria-label={`Remove slot ${i + 1}`}
                    onClick={() => set('slots', form.slots.filter((_, j) => j !== i))}
                  >
                    <Trash2 />
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                className="h-9 w-fit px-3"
                disabled={form.slots.length >= 8}
                onClick={() => set('slots', [...form.slots, defaultSlot(form.slots.length + 1)])}
              >
                <Plus /> Add slot
              </Button>
            </fieldset>
            <Button type="submit" className="h-11">Publish offer</Button>
          </form>
        </Panel>

        <div className="flex flex-col gap-6">
          <Panel className="p-0">
            <h2 className="p-5 pb-3 text-lg font-bold">Bookings for my offers</h2>
            {myBookings.length === 0 ? (
              <div className="p-5 pt-0"><EmptyState title="No bookings yet" description="When learners book your offers they appear here." /></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[40rem] text-sm">
                  <thead className="border-y border-border bg-muted text-left text-muted-foreground">
                    <tr>
                      {['Booking ID', 'Skill', 'Learner', 'When', 'Credits', 'Status', 'Action'].map((h) => (
                        <th key={h} scope="col" className="px-4 py-2.5 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {myBookings.map((b) => {
                      const started = new Date(b.start).getTime() <= now
                      return (
                        <tr key={b.id} className="border-b border-border last:border-0">
                          <td className="px-4 py-3 font-mono text-xs">{b.id}</td>
                          <td className="px-4 py-3 font-medium">{title(b.offerId)}</td>
                          <td className="px-4 py-3">{memberName(data, b.learnerId)}</td>
                          <td className="whitespace-nowrap px-4 py-3">{formatDate(b.start)}, {formatTime(b.start)}</td>
                          <td className="px-4 py-3"><CreditChip amount={b.credits} /></td>
                          <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                          <td className="px-4 py-3">
                            {b.status === 'Booked' && started && (
                              <Button className="h-8 px-3" onClick={() => run((d, t) => completeBooking(d, currentMember.id, b.id, t))}>
                                Mark complete
                              </Button>
                            )}
                            {b.status === 'Booked' && !started && <span className="text-xs text-muted-foreground">Can complete after start</span>}
                            {b.status === 'Completed' && <span className="text-xs text-success">Earned {b.credits}</span>}
                            {b.status === 'Cancelled' && <span className="text-xs text-muted-foreground">Cancelled by learner</span>}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel>
            <h2 className="mb-4 text-lg font-bold">My skill offers ({myOffers.length})</h2>
            {myOffers.length === 0 ? (
              <EmptyState title="No offers yet" description="Create your first offer with the form." />
            ) : (
              <ul className="flex flex-col gap-3">
                {myOffers.map((o) => {
                  const open = availableSlots(data, o, now).length
                  const r = offerRating(data, o)
                  return (
                    <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3">
                      <div className="flex flex-col gap-1">
                        <span className="font-semibold">{o.title}</span>
                        <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <Badge>{o.category}</Badge> {o.level} · {o.durationMin} min
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Stars value={r.avg} count={r.count} />
                        <span className={`text-sm ${open === 0 ? 'font-semibold text-destructive' : 'text-muted-foreground'}`}>
                          {open === 0 ? 'Fully Booked' : `${open}/${o.slots.length} open`}
                        </span>
                        <CreditChip amount={o.credits} />
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </>
  )
}
