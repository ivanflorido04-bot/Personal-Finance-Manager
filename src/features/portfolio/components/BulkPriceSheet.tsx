import { useState } from 'react'

import { Button, DecimalInput, Sheet, toast } from '@/components/ui'
import { formatShortDate, today } from '@/lib/dates'
import { centsToInput, parseMoney } from '@/lib/money'
import { type Position } from '@/lib/portfolio'
import { useFinanceStore } from '@/store'

import { AssetBadge } from './AssetBadge'

interface BulkPriceSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  positions: readonly Position[]
}

/** Actualiza de una vez el precio de todo lo que tienes (queda en el historial de hoy). */
export function BulkPriceSheet({ open, onOpenChange, positions }: BulkPriceSheetProps) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Actualizar precios"
      description="Copia el precio de cada una desde tu bróker. Se guardan con la fecha de hoy."
    >
      <BulkPriceForm
        positions={positions}
        onDone={() => {
          onOpenChange(false)
        }}
      />
    </Sheet>
  )
}

function BulkPriceForm({
  positions,
  onDone,
}: {
  positions: readonly Position[]
  onDone: () => void
}) {
  const setInvestmentPrice = useFinanceStore((s) => s.setInvestmentPrice)
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      positions.map((p) => [p.investment.id, p.price === null ? '' : centsToInput(p.price)]),
    ),
  )
  const [error, setError] = useState<string | null>(null)

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault()
        const updates: [string, number][] = []
        for (const p of positions) {
          const raw = values[p.investment.id] ?? ''
          if (raw.trim() === '') continue
          const cents = parseMoney(raw)
          if (cents === null || cents <= 0) {
            setError(`Revisa el precio de ${p.investment.symbol || p.investment.name}`)
            return
          }
          // Solo se guarda si es nuevo o si cambia.
          if (cents !== p.price || p.investment.priceDate !== today())
            updates.push([p.investment.id, cents])
        }
        for (const [id, cents] of updates) setInvestmentPrice(id, cents)
        toast(
          updates.length === 1
            ? 'Precio actualizado'
            : `${String(updates.length)} precios actualizados`,
        )
        onDone()
      }}
    >
      <ul className="overflow-hidden rounded-[20px] bg-surface shadow-card">
        {positions.map((p) => (
          <li
            key={p.investment.id}
            className="flex items-center gap-3 border-b border-separator px-4 py-3 last:border-b-0"
          >
            <AssetBadge investment={p.investment} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold">
                {p.investment.symbol || p.investment.name}
              </p>
              <p className="truncate text-footnote text-label-2">
                {p.investment.priceDate
                  ? `Último: ${formatShortDate(p.investment.priceDate)}`
                  : 'Sin precio apuntado'}
              </p>
            </div>
            <DecimalInput
              aria-label={`Precio de ${p.investment.name}`}
              className="w-[120px] text-right"
              placeholder="0,00 €"
              value={values[p.investment.id] ?? ''}
              onChange={(e) => {
                setError(null)
                setValues((v) => ({ ...v, [p.investment.id]: e.target.value }))
              }}
            />
          </li>
        ))}
      </ul>
      {error && <p className="px-1 text-footnote font-medium text-red">{error}</p>}
      <Button type="submit" size="lg" fullWidth>
        Guardar precios
      </Button>
    </form>
  )
}
