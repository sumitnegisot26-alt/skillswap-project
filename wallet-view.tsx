'use client'

import { ShieldCheck } from 'lucide-react'
import { balanceOf } from '@/lib/skillswap/logic'
import type { TransactionType } from '@/lib/skillswap/types'
import { useSkillSwap } from './store'
import { Badge, CreditChip, EmptyState, PageHeader, Panel, formatDateTime } from './ui'

const TYPES: TransactionType[] = ['Starting Credits', 'Booking Deduction', 'Refund', 'Mentor Earning']

export function WalletView() {
  const { data, currentMember } = useSkillSwap()
  const balance = balanceOf(data, currentMember.id)

  const chronological = data.transactions
    .filter((t) => t.memberId === currentMember.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  let running = 0
  const rows = chronological.map((t) => ({ ...t, running: (running += t.amount) })).reverse()
  const ledgerTotal = running

  const totals = TYPES.map((type) => ({
    type,
    total: chronological.filter((t) => t.type === type).reduce((s, t) => s + t.amount, 0),
  }))

  return (
    <>
      <PageHeader title="Credit Wallet" description={`Balance and full transaction history for ${currentMember.name}.`} />

      <div className="grid gap-4 md:grid-cols-[1.2fr_2fr]">
        <section className="flex flex-col justify-between gap-6 rounded-2xl bg-brand-purple p-6 text-brand-purple-foreground shadow-sm">
          <div className="flex flex-col gap-1">
            <p className="text-sm text-brand-purple-foreground/80">Current balance</p>
            <p className="font-heading text-5xl font-bold tabular-nums">{balance}</p>
            <p className="text-sm text-brand-purple-foreground/80">time credits</p>
          </div>
          <p className="inline-flex items-center gap-2 text-sm">
            <ShieldCheck className="size-4" aria-hidden="true" />
            {ledgerTotal === balance ? `Verified: matches ${chronological.length} ledger entries` : 'Ledger mismatch detected'}
          </p>
        </section>
        <Panel className="grid grid-cols-2 gap-4">
          {totals.map(({ type, total }) => (
            <div key={type} className="flex flex-col gap-1">
              <span className="text-sm text-muted-foreground">{type}</span>
              <CreditChip amount={total} signed className="w-fit" />
            </div>
          ))}
        </Panel>
      </div>

      <Panel className="p-0">
        <h2 className="p-5 pb-3 text-lg font-bold">Transaction history</h2>
        {rows.length === 0 ? (
          <div className="p-5 pt-0"><EmptyState title="No transactions" description="Credit movements will appear here." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-sm">
              <thead className="border-y border-border bg-muted text-left text-muted-foreground">
                <tr>
                  <th scope="col" className="px-5 py-2.5 font-medium">Date</th>
                  <th scope="col" className="px-5 py-2.5 font-medium">Type</th>
                  <th scope="col" className="px-5 py-2.5 font-medium">Description</th>
                  <th scope="col" className="px-5 py-2.5 font-medium">Booking ID</th>
                  <th scope="col" className="px-5 py-2.5 text-right font-medium">Amount</th>
                  <th scope="col" className="px-5 py-2.5 text-right font-medium">Balance</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t.id} className="border-b border-border last:border-0">
                    <td className="whitespace-nowrap px-5 py-3 text-muted-foreground">{formatDateTime(t.createdAt)}</td>
                    <td className="px-5 py-3"><Badge>{t.type}</Badge></td>
                    <td className="px-5 py-3">{t.description}</td>
                    <td className="px-5 py-3 font-mono text-xs">{t.bookingId ?? '—'}</td>
                    <td className="px-5 py-3 text-right"><CreditChip amount={t.amount} signed /></td>
                    <td className="px-5 py-3 text-right font-semibold tabular-nums">{t.running}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  )
}
