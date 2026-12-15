'use client'

import { useMemo, useState } from 'react'
import { Clock, Search, UserRound, CalendarDays } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { availableSlots, memberName, offerRating } from '@/lib/skillswap/logic'
import { CATEGORIES, LEVELS } from '@/lib/skillswap/types'
import { useSkillSwap } from './store'
import { Badge, CreditChip, EmptyState, PageHeader, Stars, inputClass } from './ui'

type SortKey = 'featured' | 'cost-asc' | 'cost-desc' | 'rating-desc' | 'rating-asc'

export function MarketplaceView({ onBook }: { onBook: (offerId: string) => void }) {
  const { data, now, currentMember } = useSkillSwap()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [level, setLevel] = useState('All')
  const [sort, setSort] = useState<SortKey>('featured')

  const offers = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = data.offers
      .map((offer) => ({
        offer,
        mentor: memberName(data, offer.mentorId),
        rating: offerRating(data, offer),
        open: availableSlots(data, offer, now).length,
      }))
      .filter(({ offer, mentor }) => !q || offer.title.toLowerCase().includes(q) || mentor.toLowerCase().includes(q))
      .filter(({ offer }) => category === 'All' || offer.category === category)
      .filter(({ offer }) => level === 'All' || offer.level === level)
    const sorters: Record<SortKey, (a: (typeof list)[number], b: (typeof list)[number]) => number> = {
      featured: () => 0,
      'cost-asc': (a, b) => a.offer.credits - b.offer.credits,
      'cost-desc': (a, b) => b.offer.credits - a.offer.credits,
      'rating-desc': (a, b) => b.rating.avg - a.rating.avg,
      'rating-asc': (a, b) => a.rating.avg - b.rating.avg,
    }
    return [...list].sort(sorters[sort])
  }, [data, now, query, category, level, sort])

  const hasFilters = query || category !== 'All' || level !== 'All' || sort !== 'featured'

  return (
    <>
      <PageHeader title="Skill Marketplace" description={`${data.offers.length} skill offers from your peers. Sessions cost 1-5 credits.`} />

      <div className="grid gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm md:grid-cols-[1fr_auto_auto_auto_auto]">
        <div className="relative">
          <label htmlFor="mk-search" className="sr-only">Search by skill title or mentor</label>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input id="mk-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search skill or mentor…" className={`${inputClass} pl-9`} />
        </div>
        <label className="sr-only" htmlFor="mk-category">Category</label>
        <select id="mk-category" value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
          <option value="All">All categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <label className="sr-only" htmlFor="mk-level">Level</label>
        <select id="mk-level" value={level} onChange={(e) => setLevel(e.target.value)} className={inputClass}>
          <option value="All">All levels</option>
          {LEVELS.map((l) => <option key={l}>{l}</option>)}
        </select>
        <label className="sr-only" htmlFor="mk-sort">Sort</label>
        <select id="mk-sort" value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className={inputClass}>
          <option value="featured">Sort: Featured</option>
          <option value="cost-asc">Credits: low to high</option>
          <option value="cost-desc">Credits: high to low</option>
          <option value="rating-desc">Rating: high to low</option>
          <option value="rating-asc">Rating: low to high</option>
        </select>
        <Button
          variant="ghost"
          className="h-10 px-3"
          disabled={!hasFilters}
          onClick={() => {
            setQuery('')
            setCategory('All')
            setLevel('All')
            setSort('featured')
          }}
        >
          Clear
        </Button>
      </div>

      <p className="text-sm text-muted-foreground" aria-live="polite">Showing {offers.length} of {data.offers.length} offers</p>

      {offers.length === 0 ? (
        <EmptyState title="No offers match" description="Try a different search term or clear the filters." />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {offers.map(({ offer, mentor, rating, open }) => {
            const own = offer.mentorId === currentMember.id
            const full = open === 0
            return (
              <li key={offer.id} className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>{offer.category}</Badge>
                  <Badge className="bg-brand-purple-soft text-accent-foreground">{offer.level}</Badge>
                  {own && <Badge className="bg-muted text-muted-foreground">Your offer</Badge>}
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="text-pretty text-lg font-bold leading-snug">{offer.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{offer.description}</p>
                </div>
                <dl className="grid grid-cols-2 gap-2 text-sm">
                  <div className="flex items-center gap-1.5">
                    <dt><UserRound className="size-4 text-muted-foreground" aria-label="Mentor" /></dt>
                    <dd className="truncate">{mentor}</dd>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <dt><Clock className="size-4 text-muted-foreground" aria-label="Duration" /></dt>
                    <dd>{offer.durationMin} min</dd>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <dt className="sr-only">Average rating</dt>
                    <dd><Stars value={rating.avg} count={rating.count} /></dd>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <dt><CalendarDays className="size-4 text-muted-foreground" aria-label="Available slots" /></dt>
                    <dd className={full ? 'font-semibold text-destructive' : ''}>{full ? 'Fully Booked' : `${open} slot${open === 1 ? '' : 's'} left`}</dd>
                  </div>
                </dl>
                <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
                  <CreditChip amount={offer.credits} />
                  {own ? (
                    <span className="text-sm text-muted-foreground">You can&apos;t book your own offer</span>
                  ) : full ? (
                    <Button disabled className="h-10 px-4">Fully Booked</Button>
                  ) : (
                    <Button className="h-10 px-4" onClick={() => onBook(offer.id)}>Book session</Button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
