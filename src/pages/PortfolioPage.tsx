import { ChevronLeft, Coins, Minus, Pencil, Plus, Tag, TrendingUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'

import { PageHeader } from '@/components/layout'
import {
  Button,
  Card,
  EmptyState,
  HeroMoney,
  ListGroup,
  ListRow,
  Money,
  SectionHeader,
  Stagger,
  StaggerItem,
  StatTile,
} from '@/components/ui'
import {
  AllocationCard,
  InvestmentRow,
  InvestmentSheet,
  OperationSheet,
  PortfolioChart,
  PriceSheet,
} from '@/features/portfolio'
import { cn } from '@/lib/cn'
import { formatDayHeading, formatShortDate, today as getToday } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import {
  ASSET_LABEL,
  cutSeries,
  formatQuantity,
  formatReturn,
  getValueSeries,
  type Period,
  type ValuePoint,
} from '@/lib/portfolio'
import { useFinanceStore, usePortfolio } from '@/store'
import { type AssetType, type InvestmentOperation, type OperationKind } from '@/types/models'

const MONTHS = ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']

const opLabel: Record<OperationKind, string> = {
  buy: 'Compra',
  sell: 'Venta',
  dividend: 'Dividendo',
}

type SheetState =
  | { kind: 'operation'; preset: OperationKind; operation?: InvestmentOperation }
  | { kind: 'price' }
  | { kind: 'edit' }
  | null

export function PortfolioPage() {
  const investments = useFinanceStore((s) => s.investments)
  const operations = useFinanceStore((s) => s.operations)
  const portfolio = usePortfolio()
  const [params, setParams] = useSearchParams()
  const [period, setPeriod] = useState<Period>('Todo')
  const [hover, setHover] = useState<ValuePoint | null>(null)
  const [focus, setFocus] = useState<AssetType | null>(null)
  const [sheet, setSheet] = useState<SheetState>(null)
  const today = getToday()

  const selectedId = params.get('inversion')
  const selected = portfolio.positions.find((p) => p.investment.id === selectedId) ?? null

  const select = (id: string | null) => {
    setHover(null)
    setParams(id ? { inversion: id } : {}, { replace: false })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const series = useMemo(
    () => getValueSeries(investments, operations, today, selected?.investment.id),
    [investments, operations, today, selected?.investment.id],
  )
  const shown = useMemo(() => cutSeries(series, period, today), [series, period, today])

  const trends = useMemo(() => {
    const map = new Map<string, number[]>()
    for (const inv of investments) {
      map.set(
        inv.id,
        getValueSeries(investments, operations, today, inv.id).map((p) => p.value),
      )
    }
    return map
  }, [investments, operations, today])

  const year = today.slice(0, 4)
  const dividendsByMonth = useMemo(() => {
    const months = Array.from({ length: 12 }, () => 0)
    for (const op of operations) {
      if (op.kind !== 'dividend' || !op.date.startsWith(year)) continue
      const m = Number(op.date.slice(5, 7)) - 1
      months[m] = (months[m] ?? 0) + op.amount - op.fee
    }
    return months
  }, [operations, year])
  const dividendsYear = dividendsByMonth.reduce((a, b) => a + b, 0)

  const history = useMemo(
    () =>
      selected
        ? operations
            .filter((o) => o.investmentId === selected.investment.id)
            .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
        : [],
    [operations, selected],
  )

  const openNew = (preset: OperationKind = 'buy') => {
    setSheet({ kind: 'operation', preset })
  }

  const actions = (
    <Button
      size="icon"
      aria-label="Nueva operación"
      onClick={() => {
        openNew()
      }}
    >
      <Plus strokeWidth={2.5} />
    </Button>
  )

  if (investments.length === 0) {
    return (
      <Stagger>
        <StaggerItem>
          <PageHeader title="Cartera" actions={actions} />
        </StaggerItem>
        <StaggerItem>
          <Card>
            <EmptyState
              icon={TrendingUp}
              color="green"
              title="Empieza tu cartera"
              description="Apunta tus compras de ETFs, acciones, fondos o cripto. Velto calcula el precio medio, la ganancia y el reparto."
              action={
                <Button
                  onClick={() => {
                    openNew()
                  }}
                >
                  <Plus /> Añadir una compra
                </Button>
              }
            />
          </Card>
        </StaggerItem>
        <OperationSheet
          open={sheet?.kind === 'operation'}
          onOpenChange={(open) => {
            if (!open) setSheet(null)
          }}
        />
      </Stagger>
    )
  }

  // Cifra grande: el valor de ahora o el del punto bajo el cursor.
  const current = selected
    ? { value: selected.value, cost: selected.cost }
    : { value: portfolio.value, cost: portfolio.cost }
  const point = hover ?? current
  const gain = point.value - point.cost
  const ratio = point.cost > 0 ? point.value / point.cost - 1 : null

  const best = [...portfolio.positions]
    .filter((p) => p.returnRatio !== null && p.quantity > 0)
    .sort((a, b) => (b.returnRatio ?? 0) - (a.returnRatio ?? 0))[0]

  return (
    <Stagger>
      <StaggerItem>
        {selected ? (
          <button
            type="button"
            onClick={() => {
              select(null)
            }}
            className="mb-3 -ml-1 inline-flex cursor-pointer items-center text-[17px] text-accent transition-opacity hover:opacity-70"
          >
            <ChevronLeft className="size-5" strokeWidth={2.5} /> Mi cartera
          </button>
        ) : null}
        <PageHeader
          title={selected ? selected.investment.name : 'Cartera'}
          eyebrow={
            selected
              ? `${selected.investment.symbol ? `${selected.investment.symbol} · ` : ''}${ASSET_LABEL[selected.investment.type].one}`
              : undefined
          }
          actions={
            selected ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSheet({ kind: 'edit' })
                }}
              >
                <Pencil /> Editar
              </Button>
            ) : (
              actions
            )
          }
        />
      </StaggerItem>

      <StaggerItem as="section" aria-label="Valor">
        <HeroMoney
          cents={point.value}
          className="text-[46px] leading-none tracking-[-0.05em] md:text-[60px]"
        />
        <p className="mt-3 flex flex-wrap items-baseline gap-x-2.5 text-[15px]">
          <span className={cn('font-semibold tabular', gain >= 0 ? 'text-income' : 'text-expense')}>
            {formatMoney(gain, { sign: true })}
            {ratio !== null && ` (${formatReturn(ratio)})`}
          </span>
          <span className="text-label-2">
            {hover ? `ganancia el ${formatShortDate(hover.date)}` : 'desde que empezaste'}
          </span>
        </p>
      </StaggerItem>

      <StaggerItem className="mt-6">
        <PortfolioChart
          points={shown}
          period={period}
          onPeriodChange={setPeriod}
          onHover={setHover}
          label={`Evolución del valor de ${selected ? selected.investment.name : 'tu cartera'}`}
        />
        {series.length < 4 && (
          <p className="mt-3 text-center text-footnote text-pretty text-label-3">
            La gráfica usa los precios de tus operaciones y el último precio que apuntes.
          </p>
        )}
      </StaggerItem>

      {selected ? (
        <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-10 lg:grid-cols-2">
          <div className="space-y-4">
            <StaggerItem className="grid grid-cols-4 gap-2">
              {(
                [
                  {
                    label: 'Comprar',
                    icon: Plus,
                    onClick: () => {
                      setSheet({ kind: 'operation', preset: 'buy' })
                    },
                  },
                  {
                    label: 'Vender',
                    icon: Minus,
                    onClick: () => {
                      setSheet({ kind: 'operation', preset: 'sell' })
                    },
                  },
                  {
                    label: 'Dividendo',
                    icon: Coins,
                    onClick: () => {
                      setSheet({ kind: 'operation', preset: 'dividend' })
                    },
                  },
                  {
                    label: 'Precio',
                    icon: Tag,
                    onClick: () => {
                      setSheet({ kind: 'price' })
                    },
                  },
                ] as const
              ).map(({ label, icon: Icon, onClick }) => (
                <button
                  key={label}
                  type="button"
                  onClick={onClick}
                  className="flex cursor-pointer flex-col items-center gap-1.5 rounded-[18px] bg-surface py-3.5 text-[12.5px] font-medium shadow-card transition-transform duration-200 active:scale-95"
                >
                  <span className="flex size-9 items-center justify-center rounded-full bg-accent/11 text-accent">
                    <Icon className="size-[18px]" strokeWidth={2.2} />
                  </span>
                  {label}
                </button>
              ))}
            </StaggerItem>

            <StaggerItem className="grid grid-cols-2 gap-3">
              <StatTile
                label="Tienes"
                value={formatQuantity(selected.quantity)}
                meta={selected.investment.type === 'stock' ? 'acciones' : 'participaciones'}
              />
              <StatTile
                label="Precio medio"
                value={selected.averagePrice === null ? '—' : formatMoney(selected.averagePrice)}
                meta={
                  selected.price === null
                    ? 'Sin precio actual'
                    : `Ahora ${formatMoney(selected.price)}`
                }
              />
              <StatTile label="Invertido" cents={selected.cost} />
              <StatTile
                label="Ganancia sin vender"
                value={
                  <span className={selected.unrealized >= 0 ? 'text-income' : 'text-expense'}>
                    {formatMoney(selected.unrealized, { sign: true })}
                  </span>
                }
              />
              {selected.realized !== 0 && (
                <StatTile label="Ganancia de ventas" cents={selected.realized} />
              )}
              {selected.dividends > 0 && <StatTile label="Dividendos" cents={selected.dividends} />}
            </StaggerItem>

            <StaggerItem>
              <p className="px-1 text-footnote text-pretty text-label-2">
                {selected.investment.priceDate
                  ? `Precio apuntado ${formatDayHeading(selected.investment.priceDate).toLowerCase()}.`
                  : 'Aún no has apuntado el precio actual: se usa el de tu última operación.'}{' '}
                Pronto se actualizará solo con datos de bolsa.
              </p>
            </StaggerItem>
          </div>

          <StaggerItem as="section">
            <SectionHeader title="Operaciones" />
            <ListGroup>
              {history.map((op) => (
                <ListRow
                  key={op.id}
                  onClick={() => {
                    setSheet({ kind: 'operation', preset: op.kind, operation: op })
                  }}
                  title={opLabel[op.kind]}
                  subtitle={
                    op.kind === 'dividend'
                      ? formatDayHeading(op.date)
                      : `${formatDayHeading(op.date)} · ${formatQuantity(op.quantity)} × ${formatMoney(Math.round(op.amount / op.quantity))}`
                  }
                  trailing={
                    <Money
                      cents={op.kind === 'buy' ? -(op.amount + op.fee) : op.amount - op.fee}
                      sign
                      tone={op.kind !== 'buy'}
                      className="font-semibold"
                    />
                  }
                  chevron
                />
              ))}
            </ListGroup>
          </StaggerItem>
        </div>
      ) : (
        <>
          <StaggerItem as="section" className="mt-10">
            <Card className="p-2">
              <h2 className="px-3 pt-3 pb-1 text-headline font-semibold">Tus inversiones</h2>
              <ul>
                {portfolio.positions.map((p) => (
                  <InvestmentRow
                    key={p.investment.id}
                    position={p}
                    trend={trends.get(p.investment.id) ?? []}
                    dimmed={focus !== null && p.investment.type !== focus}
                    onSelect={() => {
                      select(p.investment.id)
                    }}
                  />
                ))}
              </ul>
            </Card>
          </StaggerItem>

          <StaggerItem as="section" className="mt-10">
            <SectionHeader title="Resumen" />
            <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-3">
              <Card>
                <p className="text-footnote font-semibold text-accent">Rentabilidad</p>
                <p className="mt-2 text-[17px] leading-snug font-semibold text-pretty">
                  {portfolio.returnRatio === null
                    ? 'Aún sin datos suficientes.'
                    : `Tu cartera ${portfolio.unrealized >= 0 ? 'gana' : 'pierde'} un ${formatReturn(Math.abs(portfolio.returnRatio)).replace('+', '')} sobre lo invertido.`}
                </p>
                <p className="mt-1.5 text-footnote text-label-2">
                  Invertido: {formatMoney(portfolio.cost)}
                </p>
              </Card>
              <Card>
                <p className="text-footnote font-semibold text-green">Dividendos</p>
                <p className="mt-2 text-[17px] leading-snug font-semibold text-pretty">
                  {dividendsYear > 0
                    ? `Este año has cobrado ${formatMoney(dividendsYear)}.`
                    : 'Este año aún no has cobrado dividendos.'}
                </p>
                <p className="mt-1.5 text-footnote text-pretty text-label-2">
                  Los ETFs y fondos de acumulación no reparten: reinvierten solos.
                </p>
              </Card>
              <Card>
                <p className="text-footnote font-semibold text-orange">Mejor inversión</p>
                <p className="mt-2 text-[17px] leading-snug font-semibold text-pretty">
                  {best && best.returnRatio !== null
                    ? `${best.investment.symbol || best.investment.name} va a la cabeza, con un ${formatReturn(best.returnRatio)}.`
                    : 'Apunta el precio actual para comparar.'}
                </p>
              </Card>
            </div>
          </StaggerItem>

          <StaggerItem className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-5">
            <div className="md:col-span-3">
              <AllocationCard allocation={portfolio.allocation} focus={focus} onFocus={setFocus} />
            </div>
            <Card className="p-5 md:col-span-2 md:p-6">
              <h3 className="text-headline font-semibold">Dividendos</h3>
              <p className="mt-1.5 text-[28px] leading-none font-semibold tracking-[-0.03em]">
                <Money cents={dividendsYear} />
                <span className="text-[14px] font-medium tracking-normal text-label-2">
                  {' '}
                  en {year}
                </span>
              </p>
              <div
                role="img"
                aria-label={`Dividendos por mes en ${year}`}
                className="mt-4 flex h-12 items-end gap-1"
              >
                {dividendsByMonth.map((v, i) => {
                  const max = Math.max(...dividendsByMonth, 1)
                  return (
                    <span
                      key={i}
                      title={`${MONTHS[i] ?? ''}: ${formatMoney(v)}`}
                      className={cn(
                        'min-h-[3px] flex-1 rounded-[3px]',
                        v > 0 ? 'bg-green' : 'bg-fill',
                      )}
                      style={{ height: `${(v / max) * 100}%` }}
                    />
                  )
                })}
              </div>
              <div className="mt-1.5 flex gap-1 text-[10px] text-label-3">
                {MONTHS.map((m, i) => (
                  <span key={i} className="flex-1 text-center">
                    {m}
                  </span>
                ))}
              </div>
            </Card>
          </StaggerItem>
        </>
      )}

      <OperationSheet
        open={sheet?.kind === 'operation'}
        onOpenChange={(open) => {
          if (!open) setSheet(null)
        }}
        investment={selected?.investment ?? null}
        kind={sheet?.kind === 'operation' ? sheet.preset : 'buy'}
        operation={sheet?.kind === 'operation' ? (sheet.operation ?? null) : null}
      />
      {selected && (
        <>
          <PriceSheet
            open={sheet?.kind === 'price'}
            onOpenChange={(open) => {
              if (!open) setSheet(null)
            }}
            investment={selected.investment}
          />
          <InvestmentSheet
            open={sheet?.kind === 'edit'}
            onOpenChange={(open) => {
              if (!open) setSheet(null)
            }}
            investment={selected.investment}
            onDeleted={() => {
              select(null)
            }}
          />
        </>
      )}
    </Stagger>
  )
}
