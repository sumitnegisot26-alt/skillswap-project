'use client'

import Image from 'next/image'
import { ArrowRight, CalendarCheck, CalendarPlus, GraduationCap, Store, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { activeBookingsAsLearner, balanceOf } from '@/lib/skillswap/logic'
import { useSkillSwap } from './store'
import { Panel } from './ui'
import type { TabId } from './app-shell'

const MODULES: { id: TabId; title: string; text: string; icon: typeof Store }[] = [
  { id: 'marketplace', title: 'Skill Marketplace', text: 'Search, filter and sort skill offers from fellow students.', icon: Store },
  { id: 'booking', title: 'Session Booking', text: 'Pick an open time slot in the next 7 days and pay in credits.', icon: CalendarPlus },
  { id: 'wallet', title: 'Credit Wallet', text: 'Your balance and a full ledger of every credit movement.', icon: Wallet },
  { id: 'sessions', title: 'My Sessions', text: 'Track, cancel and rate the sessions you have booked.', icon: CalendarCheck },
  { id: 'mentor', title: 'Mentor Desk', text: 'Publish offers, see your learners and complete sessions.', icon: GraduationCap },
]

export function HomeView({ onNavigate }: { onNavigate: (tab: TabId) => void }) {
  const { data, currentMember } = useSkillSwap()
  const balance = balanceOf(data, currentMember.id)
  const active = activeBookingsAsLearner(data, currentMember.id).length
  const toComplete = data.bookings.filter((b) => b.mentorId === currentMember.id && b.status === 'Booked').length
  const myOffers = data.offers.filter((o) => o.mentorId === currentMember.id).length

  return (
    <>
      <section className="overflow-hidden rounded-3xl bg-primary text-primary-foreground">
        <div className="grid gap-0 md:grid-cols-2">
          <div className="flex flex-col justify-center gap-5 p-6 md:p-10">
            <p className="inline-flex w-fit items-center rounded-full bg-primary-foreground/15 px-4 py-1.5 font-heading text-base font-bold tracking-wide">
              Roll Number: 2601030170
            </p>
            <h1 className="text-balance font-heading text-3xl font-bold leading-tight md:text-5xl">
              SkillSwap — Peer Skill Exchange &amp; Time-Credit Platform
            </h1>
            <p className="text-pretty leading-relaxed text-primary-foreground/85">
              Teach what you know, learn what you don&apos;t. One hour of help earns you credits you can spend learning from any other student.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => onNavigate('marketplace')} className="h-11 bg-primary-foreground px-5 text-primary hover:bg-primary-foreground/90">
                Browse skills <ArrowRight />
              </Button>
              <Button onClick={() => onNavigate('mentor')} variant="outline" className="h-11 border-primary-foreground/40 bg-transparent px-5 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
                Offer a skill
              </Button>
            </div>
          </div>
          <div className="relative min-h-56 md:min-h-full">
            <Image
              src="/images/skillswap-hero.png"
              alt="Three students at a library table teaching each other coding, guitar and sketching"
              fill
              priority
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      <section aria-label={`Summary for ${currentMember.name}`} className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Credit balance', value: balance, tab: 'wallet' as TabId },
          { label: 'Active bookings', value: `${active} / 3`, tab: 'sessions' as TabId },
          { label: 'Sessions to teach', value: toComplete, tab: 'mentor' as TabId },
          { label: 'My skill offers', value: myOffers, tab: 'mentor' as TabId },
        ].map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => onNavigate(s.tab)}
            className="flex flex-col gap-1 rounded-2xl border border-border bg-card p-4 text-left shadow-sm transition-colors hover:border-primary/40"
          >
            <span className="text-sm text-muted-foreground">{s.label}</span>
            <span className="font-heading text-2xl font-bold tabular-nums">{s.value}</span>
          </button>
        ))}
      </section>

      <Panel>
        <h2 className="mb-4 text-lg font-bold">Modules</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map(({ id, title, text, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              className="group flex items-start gap-3 rounded-xl border border-border p-4 text-left transition-colors hover:border-brand-purple/50 hover:bg-brand-purple-soft"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-purple-soft text-brand-purple group-hover:bg-card">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="font-semibold">{title}</span>
                <span className="text-sm leading-relaxed text-muted-foreground">{text}</span>
              </span>
            </button>
          ))}
        </div>
      </Panel>
    </>
  )
}
