import { Search } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Card, Select } from '@/components/ui'
import { cn } from '@/lib/cn'
import { formatMoney } from '@/lib/money'
import {
  ALLOCATION_LABEL,
  ASSET_COLOR,
  formatQuantity,
  formatReturn,
  type Position,
} from '@/lib/portfolio'
import { type AssetType } from '@/types/models'

import { AssetBadge } from './AssetBadge'

type SortKey = 'value' | 'return' | 'gain' | 'name'

const SORTS: { value: SortKey; label: string }[] = [
  { value: 'value', label: 'Valor' },
  { value: 'return', label: 'Rentabilidad' },
  { value: 'gain', label: 'Ganancia' },
  { value: 'name', label: 'Nombre' },
]

const unitLabel = (p: Position) =>
  p.investment.type === 'stock' ? (p.quantity === 1 ? 'acción' : 'acciones') : 'part.'

interface HoldingsCardProps {
  positions: readonly Position[]
  /** Tipo resaltado (también desde el reparto). */
  filter: AssetType | null
  onFilter: (type: AssetType | null) => void
  onSelect: (id: string) => void
}

/** Posiciones con búsqueda, filtro por tipo y orden. Tabla en escritorio, filas en móvil. */
export function HoldingsCard({ positions, filter, onFilter, onSelect }: HoldingsCardProps) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortKey>('value')

  const types = useMemo(() => [...new Set(positions.map((p) => p.investment.type))], [positions])

  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = positions.filter(
      (p) =>
        (!filter || p.investment.type === filter) &&
        (!q ||
          p.investment.name.toLowerCase().includes(q) ||
          p.investment.symbol.toLowerCase().includes(q)),
    )
    const compare: Record<SortKey, (a: Position, b: Position) => number> = {
      value: (a, b) => b.value - a.value,
      return: (a, b) => (b.returnRatio ?? -Infinity) - (a.returnRatio ?? -Infinity),
      gain: (a, b) => b.unrealized - a.unrealized,
      name: (a, b) =>
        (a.investment.symbol || a.investment.name).localeCompare(
          b.investment.symbol || b.investment.name,
          'es',
        ),
    }
    // Las vendidas del todo siempre al final.
    return [...filtered].sort(
      (a, b) => Number(b.quantity > 0) - Number(a.quantity > 0) || compare[sort](a, b),
    )
  }, [positions, filter, query, sort])

  return (
    <Card className="p-0">
      <div className="flex flex-wrap items-center gap-3 px-5 pt-5 pb-3 md:px-6">
        <h2 className="mr-auto text-headline font-semibold">Posiciones</h2>
        <label className="relative flex h-[38px] min-w-0 flex-1 basis-40 items-center sm:max-w-[220px] sm:flex-none">
          <span className="sr-only">Buscar inversión</span>
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 size-4 text-label-3"
            strokeWidth={2.2}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
            }}
            placeholder="Buscar"
            className="h-full w-full field rounded-[12px] pr-3 pl-9 text-[14px] text-label placeholder:text-label-3"
          />
        </label>
        <Select
          size="sm"
          aria-label="Ordenar por"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value as SortKey)
          }}
          options={SORTS}
        />
      </div>

      {types.length > 1 && (
        <div className="flex gap-2 overflow-x-auto px-5 pb-3 md:px-6 [&::-webkit-scrollbar]:hidden">
          {[null, ...types].map((t) => (
            <button
              key={t ?? 'all'}
              type="button"
              aria-pressed={filter === t}
              onClick={() => {
                onFilter(t)
              }}
              className={cn(
                'inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-full px-3 text-[13px] font-medium transition-colors duration-200',
                filter === t ? 'bg-label text-bg' : 'bg-fill-2 text-label hover:bg-fill',
              )}
            >
              {t && (
                <span
                  aria-hidden
                  className="size-2 rounded-full"
                  style={{ background: ASSET_COLOR[t] }}
                />
              )}
              {t ? ALLOCATION_LABEL[t] : 'Todas'}
            </button>
          ))}
        </div>
      )}

      {/* Cabecera de la tabla (solo escritorio). */}
      <div
        aria-hidden
        className="hidden grid-cols-[minmax(0,1fr)_76px_108px_104px_104px] gap-3 border-t border-separator px-6 py-2.5 text-[12px] font-medium text-label-3 md:grid"
      >
        <span>Activo</span>
        <span className="text-right">Unidades</span>
        <span className="text-right">Precio · medio</span>
        <span className="text-right">Valor</span>
        <span className="text-right">Ganancia</span>
      </div>

      {list.length === 0 ? (
        <p className="border-t border-separator px-6 py-8 text-center text-footnote text-label-2">
          Ninguna inversión coincide con la búsqueda.
        </p>
      ) : (
        <ul className="border-t border-separator pb-2">
          {list.map((p) => (
            <HoldingRow
              key={p.investment.id}
              position={p}
              onSelect={() => {
                onSelect(p.investment.id)
              }}
            />
          ))}
        </ul>
      )}
    </Card>
  )
}

function HoldingRow({ position: p, onSelect }: { position: Position; onSelect: () => void }) {
  const sold = p.quantity === 0
  const up = p.unrealized >= 0
  const tone = up ? 'text-income' : 'text-expense'
  const name = p.investment.symbol || p.investment.name
  return (
    <li className="group/row">
      <button
        type="button"
        onClick={onSelect}
        className={cn(
          'w-full cursor-pointer px-3 text-left transition-colors duration-200 hover:bg-fill-2 active:bg-fill md:px-3',
          sold && 'opacity-55',
        )}
      >
        {/* Móvil: tres líneas cortas a cada lado, sin cortar ninguna cifra. */}
        <div className="flex items-start gap-3 border-b border-separator px-2 py-3 group-last/row:border-b-0 md:hidden">
          <AssetBadge investment={p.investment} />
          <div className="min-w-0 flex-1 text-footnote tabular">
            <p className="flex items-baseline justify-between gap-3">
              <span className="truncate text-[15px] font-semibold tracking-[-0.012em]">{name}</span>
              <span className="shrink-0 text-[15px] font-semibold">{formatMoney(p.value)}</span>
            </p>
            {sold ? (
              <p className="mt-0.5 text-label-2">Vendida</p>
            ) : (
              <>
                <p className="mt-0.5 flex justify-between gap-3">
                  <span className="truncate text-label-2">
                    {formatQuantity(p.quantity)} {unitLabel(p)}
                    {p.price !== null && ` · ${formatMoney(p.price)}`}
                  </span>
                  {p.returnRatio !== null && (
                    <span className={cn('shrink-0 font-semibold', tone)}>
                      {formatReturn(p.returnRatio)}
                    </span>
                  )}
                </p>
                <p className="mt-0.5 flex justify-between gap-3">
                  <span className="truncate text-label-3">
                    Medio {p.averagePrice === null ? '—' : formatMoney(p.averagePrice)}
                  </span>
                  <span className={cn('shrink-0 font-medium', tone)}>
                    {formatMoney(p.unrealized, { sign: true })}
                  </span>
                </p>
              </>
            )}
          </div>
        </div>

        {/* Escritorio */}
        <div className="hidden grid-cols-[minmax(0,1fr)_76px_108px_104px_104px] items-center gap-3 border-b border-separator px-3 py-3 text-[14px] tabular group-last/row:border-b-0 md:grid">
          <span className="flex min-w-0 items-center gap-3">
            <AssetBadge investment={p.investment} />
            <span className="min-w-0">
              <span className="block truncate text-[15px] font-semibold tracking-[-0.012em]">
                {name}
              </span>
              <span className="block truncate text-footnote text-label-2">
                {p.investment.symbol ? p.investment.name : ALLOCATION_LABEL[p.investment.type]}
              </span>
            </span>
          </span>
          <span className="text-right text-label-2">
            {sold ? 'Vendida' : formatQuantity(p.quantity)}
          </span>
          <span className="text-right">
            {p.price === null ? '—' : formatMoney(p.price)}
            <span className="block text-footnote text-label-2">
              {p.averagePrice === null ? '—' : formatMoney(p.averagePrice)}
            </span>
          </span>
          <span className="text-right font-semibold">{formatMoney(p.value)}</span>
          <span className={cn('text-right font-medium', sold ? 'text-label-3' : tone)}>
            {sold ? (
              '—'
            ) : (
              <>
                {formatMoney(p.unrealized, { sign: true })}
                {p.returnRatio !== null && (
                  <span className="block text-footnote">{formatReturn(p.returnRatio)}</span>
                )}
              </>
            )}
          </span>
        </div>
      </button>
    </li>
  )
}
