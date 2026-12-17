import { ArrowDownToLine, ArrowUpFromLine, Coins, History, Minus, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'

import {
  Button,
  EmptyState,
  IconTile,
  ListGroup,
  ListRow,
  Money,
  SectionHeader,
  Select,
} from '@/components/ui'
import { formatShortDate } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { byDate, cashFlow, formatQuantity, isCashOp } from '@/lib/portfolio'
import { type Investment, type InvestmentOperation, type OperationKind } from '@/types/models'

const KIND: Record<
  OperationKind,
  { label: string; icon: typeof Plus; color: 'accent' | 'orange' | 'green' | 'teal' | 'gray' }
> = {
  buy: { label: 'Compra', icon: Plus, color: 'accent' },
  sell: { label: 'Venta', icon: Minus, color: 'orange' },
  dividend: { label: 'Dividendo', icon: Coins, color: 'green' },
  deposit: { label: 'Ingreso de efectivo', icon: ArrowDownToLine, color: 'teal' },
  withdrawal: { label: 'Retirada de efectivo', icon: ArrowUpFromLine, color: 'gray' },
}

const SOURCE_TEXT = {
  in: { available: 'a tu disponible', broker: 'al bróker', external: 'fuera de Velto' },
  out: {
    available: 'desde tu disponible',
    broker: 'con efectivo del bróker',
    external: 'con dinero de fuera',
  },
} as const

type Filter = 'all' | 'buy' | 'sell' | 'dividend' | 'cash'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'buy', label: 'Compras' },
  { value: 'sell', label: 'Ventas' },
  { value: 'dividend', label: 'Dividendos' },
  { value: 'cash', label: 'Efectivo' },
]

const PAGE = 8

interface OperationHistoryProps {
  operations: readonly InvestmentOperation[]
  investments: readonly Investment[]
  onSelect: (op: InvestmentOperation) => void
  /** En el detalle de una inversión no hace falta repetir su nombre ni filtrar efectivo. */
  single?: boolean
}

export function OperationHistory({
  operations,
  investments,
  onSelect,
  single = false,
}: OperationHistoryProps) {
  const [filter, setFilter] = useState<Filter>('all')
  const [limit, setLimit] = useState(PAGE)
  const byId = useMemo(() => new Map(investments.map((i) => [i.id, i])), [investments])

  const list = useMemo(
    () =>
      [...operations]
        .filter((o) =>
          filter === 'all' ? true : filter === 'cash' ? isCashOp(o) : o.kind === filter,
        )
        .sort((a, b) => byDate(b, a)),
    [operations, filter],
  )

  return (
    <section>
      <SectionHeader title={single ? 'Operaciones' : 'Historial'}>
        {operations.length > 0 && (
          <Select
            size="sm"
            aria-label="Filtrar operaciones"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value as Filter)
              setLimit(PAGE)
            }}
            options={single ? FILTERS.filter((f) => f.value !== 'cash') : FILTERS}
          />
        )}
      </SectionHeader>
      <ListGroup>
        {list.length === 0 ? (
          <EmptyState
            compact
            icon={History}
            color="gray"
            title="Sin operaciones"
            description="Aquí aparecerán tus compras, ventas, dividendos y movimientos de efectivo."
          />
        ) : (
          list.slice(0, limit).map((op) => {
            const meta = KIND[op.kind]
            const inv = op.investmentId ? byId.get(op.investmentId) : undefined
            const flow = cashFlow(op)
            const where =
              op.kind === 'deposit'
                ? op.source === 'available'
                  ? 'desde tu disponible'
                  : 'dinero de fuera'
                : op.kind === 'withdrawal'
                  ? op.source === 'available'
                    ? 'a tu disponible'
                    : 'fuera de Velto'
                  : SOURCE_TEXT[flow >= 0 ? 'in' : 'out'][op.source]
            const detail =
              op.kind === 'buy' || op.kind === 'sell'
                ? `${formatQuantity(op.quantity)} × ${formatMoney(Math.round(op.amount / op.quantity))}`
                : null
            return (
              <ListRow
                key={op.id}
                onClick={() => {
                  onSelect(op)
                }}
                leading={<IconTile icon={meta.icon} color={meta.color} size="sm" />}
                title={single || !inv ? meta.label : `${meta.label} · ${inv.symbol || inv.name}`}
                subtitle={[formatShortDate(op.date), detail, where].filter(Boolean).join(' · ')}
                trailing={<Money cents={flow} sign tone={flow > 0} className="font-semibold" />}
              />
            )
          })
        )}
      </ListGroup>
      {list.length > limit && (
        <Button
          variant="plain"
          size="sm"
          className="mx-auto mt-2 flex"
          onClick={() => {
            setLimit((l) => l + PAGE * 2)
          }}
        >
          Ver más ({list.length - limit})
        </Button>
      )}
    </section>
  )
}
