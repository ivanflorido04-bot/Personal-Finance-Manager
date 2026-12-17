import { useState } from 'react'

import { Button, Input, Sheet, toast } from '@/components/ui'
import { type Position } from '@/lib/portfolio'
import { useFinanceStore } from '@/store'

import { AssetBadge } from './AssetBadge'

interface TargetsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  positions: readonly Position[]
}

const toInput = (n: number | null) => (n === null ? '' : String(n).replace('.', ','))

/** Objetivo de reparto de todas las inversiones a la vez (deben sumar 100 %). */
export function TargetsSheet({ open, onOpenChange, positions }: TargetsSheetProps) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Objetivo de reparto"
      description="¿Qué peso quieres que tenga cada inversión? Deja vacío lo que no quieras incluir."
    >
      <TargetsForm
        positions={positions}
        onDone={() => {
          onOpenChange(false)
        }}
      />
    </Sheet>
  )
}

function TargetsForm({
  positions,
  onDone,
}: {
  positions: readonly Position[]
  onDone: () => void
}) {
  const updateInvestment = useFinanceStore((s) => s.updateInvestment)
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(positions.map((p) => [p.investment.id, toInput(p.investment.targetShare)])),
  )
  const parsed = positions.map((p) => {
    const raw = (values[p.investment.id] ?? '').trim()
    const n = raw === '' ? null : Number(raw.replace(',', '.'))
    return { id: p.investment.id, n }
  })
  const invalid = parsed.some(
    (x) => x.n !== null && (!Number.isFinite(x.n) || x.n < 0 || x.n > 100),
  )
  const sum = parsed.reduce((acc, x) => acc + (x.n ?? 0), 0)

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault()
        if (invalid) return
        for (const { id, n } of parsed) {
          updateInvestment(id, {
            targetShare: n === null || n === 0 ? null : Math.round(n * 100) / 100,
          })
        }
        toast('Objetivos guardados')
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
            <p className="min-w-0 flex-1 truncate text-[15px] font-semibold">
              {p.investment.symbol || p.investment.name}
            </p>
            <div className="flex items-center gap-1.5">
              <Input
                aria-label={`Objetivo de ${p.investment.name}`}
                inputMode="decimal"
                className="w-[84px] text-right"
                placeholder="0"
                value={values[p.investment.id] ?? ''}
                onChange={(e) => {
                  setValues((v) => ({ ...v, [p.investment.id]: e.target.value }))
                }}
              />
              <span className="text-label-2">%</span>
            </div>
          </li>
        ))}
      </ul>
      <p
        className={
          invalid || (sum > 0 && Math.round(sum) !== 100)
            ? 'px-1 text-footnote font-medium text-orange'
            : 'px-1 text-footnote text-label-2'
        }
      >
        {invalid
          ? 'Cada objetivo debe estar entre 0 y 100.'
          : `Suman ${sum.toLocaleString('es-ES', { maximumFractionDigits: 2 })} %${
              sum > 0 && Math.round(sum) !== 100 ? ': lo ideal es que sumen 100 %.' : '.'
            }`}
      </p>
      <Button type="submit" size="lg" fullWidth disabled={invalid}>
        Guardar objetivos
      </Button>
    </form>
  )
}
