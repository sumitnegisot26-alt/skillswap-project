'use client'

import { useState } from 'react'
import { CalendarPlus, CalendarCheck, CheckCircle2, GraduationCap, Home, RotateCcw, Store, Wallet, XCircle, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { balanceOf } from '@/lib/skillswap/logic'
import { SkillSwapProvider, useSkillSwap } from './store'
import { CreditChip, Modal } from './ui'
import { HomeView } from './home-view'
import { MarketplaceView } from './marketplace-view'
import { BookingView } from './booking-view'
import { WalletView } from './wallet-view'
import { SessionsView } from './sessions-view'
import { MentorDeskView } from './mentor-desk-view'

export type TabId = 'home' | 'marketplace' | 'booking' | 'wallet' | 'sessions' | 'mentor'

const NAV: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Overview', icon: Home },
  { id: 'marketplace', label: 'Skill Marketplace', icon: Store },
  { id: 'booking', label: 'Session Booking', icon: CalendarPlus },
  { id: 'wallet', label: 'Credit Wallet', icon: Wallet },
  { id: 'sessions', label: 'My Sessions', icon: CalendarCheck },
  { id: 'mentor', label: 'Mentor Desk', icon: GraduationCap },
]

export function SkillSwapApp() {
  return (
    <SkillSwapProvider>
      <Shell />
    </SkillSwapProvider>
  )
}

function Shell() {
  const { data, currentMember, switchMember, resetDemo } = useSkillSwap()
  const [tab, setTab] = useState<TabId>('home')
  const [bookingOfferId, setBookingOfferId] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const balance = balanceOf(data, currentMember.id)

  const goBook = (offerId: string) => {
    setBookingOfferId(offerId)
    setTab('booking')
  }

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="flex flex-col gap-4 bg-sidebar p-4 text-sidebar-foreground lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:shrink-0 lg:gap-6 lg:p-6">
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={() => setTab('home')} className="flex items-center gap-2 text-left">
            <span className="flex size-9 items-center justify-center rounded-xl bg-sidebar-primary font-heading text-lg font-bold text-sidebar-primary-foreground">
              S
            </span>
            <span className="flex flex-col leading-tight">
              <span className="font-heading text-lg font-bold">SkillSwap</span>
              <span className="text-xs text-sidebar-foreground/70">Peer skill exchange</span>
            </span>
          </button>
          <CreditChip amount={balance} className="bg-sidebar-accent text-sidebar-accent-foreground lg:hidden" />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="member-switch" className="text-xs font-medium uppercase tracking-wide text-sidebar-foreground/70">
            Acting as demo member
          </label>
          <select
            id="member-switch"
            value={currentMember.id}
            onChange={(e) => switchMember(e.target.value)}
            className="h-10 rounded-lg border border-sidebar-border bg-sidebar-accent px-3 text-sm text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          >
            {data.members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} — {balanceOf(data, m.id)} credits
              </option>
            ))}
          </select>
          <p className="text-xs text-sidebar-foreground/70">{currentMember.program}</p>
        </div>

        <nav aria-label="Modules" className="-mx-1 overflow-x-auto lg:mx-0 lg:overflow-visible">
          <ul className="flex gap-1 px-1 lg:flex-col lg:px-0">
            {NAV.map(({ id, label, icon: Icon }) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => setTab(id)}
                  aria-current={tab === id ? 'page' : undefined}
                  className={cn(
                    'flex w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    tab === id
                      ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                      : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-auto hidden flex-col gap-3 lg:flex">
          <div className="rounded-xl bg-sidebar-accent p-4">
            <p className="text-xs text-sidebar-foreground/70">Wallet balance</p>
            <p className="font-heading text-3xl font-bold text-sidebar-accent-foreground tabular-nums">{balance} credits</p>
          </div>
          <Button variant="outline" onClick={() => setConfirmReset(true)} className="h-10 border-sidebar-border bg-transparent text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
            <RotateCcw /> Reset Demo Data
          </Button>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-6">
          {tab === 'home' && <HomeView onNavigate={setTab} />}
          {tab === 'marketplace' && <MarketplaceView onBook={goBook} />}
          {tab === 'booking' && <BookingView offerId={bookingOfferId} onOfferChange={setBookingOfferId} onNavigate={setTab} />}
          {tab === 'wallet' && <WalletView />}
          {tab === 'sessions' && <SessionsView onNavigate={setTab} />}
          {tab === 'mentor' && <MentorDeskView />}

          <div className="flex justify-center border-t border-border pt-6 lg:hidden">
            <Button variant="outline" onClick={() => setConfirmReset(true)} className="h-10 px-4">
              <RotateCcw /> Reset Demo Data
            </Button>
          </div>
        </div>
      </main>

      <Modal open={confirmReset} onClose={() => setConfirmReset(false)} title="Reset demo data?">
        <p className="leading-relaxed text-muted-foreground">
          This restores all members, offers, bookings and wallets to the original sample data. Anything you created will be removed.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" className="h-10 px-4" onClick={() => setConfirmReset(false)}>
            Keep my data
          </Button>
          <Button
            className="h-10 px-4"
            onClick={() => {
              resetDemo()
              setConfirmReset(false)
              setTab('home')
            }}
          >
            Reset data
          </Button>
        </div>
      </Modal>

      <Toasts />
    </div>
  )
}

function Toasts() {
  const { toasts, dismissToast } = useSkillSwap()
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2 md:left-auto md:w-96">
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.kind === 'error' ? 'alert' : 'status'}
          className={cn(
            'pointer-events-auto flex w-full items-start gap-3 rounded-xl border bg-card p-4 text-sm shadow-lg animate-in slide-in-from-bottom-2',
            t.kind === 'error' ? 'border-destructive/40' : 'border-success/40',
          )}
        >
          {t.kind === 'error' ? (
            <XCircle className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
          )}
          <p className="flex-1 leading-relaxed">{t.message}</p>
          <button type="button" onClick={() => dismissToast(t.id)} className="text-muted-foreground hover:text-foreground" aria-label="Dismiss message">
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  )
}
