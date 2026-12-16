import { Bell, CircleAlert } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'

import { IconTile, StaggerItem } from '@/components/ui'
import { getCategory } from '@/features/transactions'
import { today as getToday } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { dueOccurrences, getReminders } from '@/lib/recurring'
import { useFinanceStore } from '@/store'

import { ConfirmChargeSheet, type PendingCharge } from './ConfirmChargeSheet'

function when(days: number) {
  if (days === 0) return 'Hoy'
  if (days === 1) return 'Mañana'
  return `En ${days} días`
}

/** Avisos del Inicio: cobros que llegan pronto y cobros pendientes de confirmar. */
export function ChargeNotices() {
  const recurring = useFinanceStore((s) => s.recurring)
  const [confirming, setConfirming] = useState<PendingCharge | null>(null)
  const today = getToday()

  const { pending, reminders } = useMemo(() => {
    const pendingCharges = recurring
      .filter((r) => !r.autoAdd)
      .flatMap((r) => {
        const first = dueOccurrences(r, today)[0]
        return first ? [{ recurring: r, date: first }] : []
      })
    const pendingIds = new Set(pendingCharges.map((p) => p.recurring.id))
    return {
      pending: pendingCharges,
      reminders: getReminders(recurring, today).filter((r) => !pendingIds.has(r.recurring.id)),
    }
  }, [recurring, today])

  if (pending.length === 0 && reminders.length === 0) return null

  return (
    <StaggerItem className="space-y-2.5">
      {pending.map((charge) => {
        const category = getCategory(charge.recurring.categoryId)
        return (
          <button
            key={charge.recurring.id}
            type="button"
            onClick={() => {
              setConfirming(charge)
            }}
            className="flex w-full cursor-pointer items-center gap-3 rounded-[20px] bg-surface px-4 py-3.5 text-left shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent)_28%,transparent)] transition-transform duration-200 ease-ios active:scale-[0.98]"
          >
            <IconTile icon={category.icon} color={category.color} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold">
                ¿Se ha cobrado {charge.recurring.name}?
              </p>
              <p className="mt-0.5 text-footnote text-label-2">
                Confirma el importe para apuntarlo
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-accent/11 px-3 py-1.5 text-[13px] font-semibold text-accent">
              Revisar
            </span>
          </button>
        )
      })}
      {reminders.slice(0, 2).map(({ recurring: r, days }) => (
        <Link
          key={r.id}
          to={`/planes/recurrentes/${r.id}`}
          className="flex items-center gap-3 rounded-[20px] bg-orange/8 px-4 py-3.5 shadow-[0_0_0_1px_color-mix(in_oklab,var(--orange)_22%,transparent)] transition-transform duration-200 ease-ios active:scale-[0.98]"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-orange/14 text-orange">
            {days === 0 ? (
              <CircleAlert className="size-5" strokeWidth={2} />
            ) : (
              <Bell className="size-5" strokeWidth={2} />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold">
              {when(days)} se cobra {r.name}
            </p>
            <p className="mt-0.5 text-footnote text-label-2">
              {formatMoney(r.amount)} ·{' '}
              {r.autoAdd ? 'se apuntará automáticamente' : 'te pediremos confirmarlo'}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-orange/14 px-3 py-1.5 text-[13px] font-semibold text-orange">
            Ver
          </span>
        </Link>
      ))}
      <ConfirmChargeSheet
        charge={confirming}
        onOpenChange={(open) => {
          if (!open) setConfirming(null)
        }}
      />
    </StaggerItem>
  )
}
