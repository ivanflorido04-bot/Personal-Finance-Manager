import { ChevronLeft, Coins, Minus, Pencil, Plus, Tag, TrendingUp } from 'lucide-react'
import { type ReactNode, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'

import { PageHeader } from '@/components/layout'
import {
  Button,
  Card,
  EmptyState,
  HeroMoney,
  Stagger,
  StaggerItem,
  StatTile,
} from '@/components/ui'
import {
  AllocationCard,
  HoldingsCard,
  InsightsCard,
  InvestmentSheet,
  OperationHistory,
  OperationSheet,
  PortfolioChart,
  PriceSheet,
} from '@/features/portfolio'
import { cn } from '@/lib/cn'
import { formatDayHeading, formatShortDate, today as getToday } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import {
  ASSET_LABEL,
  type AllocationKey,
  cutSeries,
  formatQuantity,
  formatReturn,
  getValueSeries,
  type Period,
  type Position,
  type ValuePoint,
} from '@/lib/portfolio'
import { useFinanceStore, usePortfolio } from '@/store'
import { type InvestmentOperation, type OperationKind } from '@/types/models'

type SheetState =
  | { kind: 'operation'; preset: OperationKind; operation?: InvestmentOperation }
  | { kind: 'price' }
  | { kind: 'edit' }
  | null

/** Cifra secundaria del resumen: etiqueta pequeña y valor, sin tarjeta. */
function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-footnote text-label-2">{label}</dt>
      <dd className="mt-0.5 text-[15px] font-semibold tabular">{children}</dd>
    </div>
  )
}

export function PortfolioPage() {
  const investments = useFinanceStore((s) => s.investments)
  const operations = useFinanceStore((s) => s.operations)
  const portfolio = usePortfolio()
  const [params, setParams] = useSearchParams()
  const [period, setPeriod] = useState<Period>('Todo')
  const [hover, setHover] = useState<ValuePoint | null>(null)
  const [focus, setFocus] = useState<AllocationKey | null>(null)
  const [sheet, setSheet] = useState<SheetState>(null)
  const today = getToday()

  const selectedId = params.get('inversion')
  const selected = portfolio.positions.find((p) => p.investment.id === selectedId) ?? null

  const select = (id: string | null) => {
    setHover(null)
    setParams(id ? { inversion: id } : {})
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const series = useMemo(
    () => getValueSeries(investments, operations, today, selected?.investment.id),
    [investments, operations, today, selected?.investment.id],
  )
  const shown = useMemo(() => cutSeries(series, period, today), [series, period, today])

  const closeSheet = (open: boolean) => {
    if (!open) setSheet(null)
  }

  const operationSheet = (
    <OperationSheet
      open={sheet?.kind === 'operation'}
      onOpenChange={closeSheet}
      investment={selected?.investment ?? null}
      kind={sheet?.kind === 'operation' ? sheet.preset : 'buy'}
      operation={sheet?.kind === 'operation' ? (sheet.operation ?? null) : null}
    />
  )

  const newButton = (
    <Button
      size="icon"
      aria-label="Nueva operación"
      onClick={() => {
        setSheet({ kind: 'operation', preset: 'buy' })
      }}
    >
      <Plus strokeWidth={2.5} />
    </Button>
  )

  if (investments.length === 0 && operations.length === 0) {
    return (
      <Stagger>
        <StaggerItem>
          <PageHeader title="Cartera" actions={newButton} />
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
                    setSheet({ kind: 'operation', preset: 'buy' })
                  }}
                >
                  <Plus /> Añadir una compra
                </Button>
              }
            />
          </Card>
        </StaggerItem>
        {operationSheet}
      </Stagger>
    )
  }

  const editOperation = (op: InvestmentOperation) => {
    setSheet({ kind: 'operation', preset: op.kind, operation: op })
  }

  return (
    <Stagger>
      <StaggerItem>
        {selected && (
          <button
            type="button"
            onClick={() => {
              select(null)
            }}
            className="mb-3 -ml-1 inline-flex cursor-pointer items-center text-[17px] text-accent transition-opacity hover:opacity-70"
          >
            <ChevronLeft className="size-5" strokeWidth={2.5} /> Mi cartera
          </button>
        )}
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
              newButton
            )
          }
        />
      </StaggerItem>

      {selected ? (
        <InvestmentDetail
          position={selected}
          hover={hover}
          chart={
            <PortfolioChart
              points={shown}
              period={period}
              onPeriodChange={setPeriod}
              onHover={setHover}
              label={`Evolución del valor de ${selected.investment.name}`}
            />
          }
          history={
            <OperationHistory
              single
              operations={operations.filter((o) => o.investmentId === selected.investment.id)}
              investments={investments}
              onSelect={editOperation}
            />
          }
          onAction={(action) => {
            setSheet(action === 'price' ? { kind: 'price' } : { kind: 'operation', preset: action })
          }}
        />
      ) : (
        <>
          <StaggerItem as="section" aria-label="Valor de la cartera">
            <Hero
              label="Valor total"
              value={hover?.value ?? portfolio.value}
              gain={
                (hover?.value ?? portfolio.value) -
                (hover?.cash ?? portfolio.cash) -
                (hover?.cost ?? portfolio.cost)
              }
              cost={hover?.cost ?? portfolio.cost}
              caption={hover ? `el ${formatDayHeading(hover.date).toLowerCase()}` : 'sin vender'}
            />
            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 sm:flex sm:flex-wrap sm:gap-x-10">
              <Figure label="Invertido">{formatMoney(portfolio.cost)}</Figure>
              {portfolio.cash > 0 && (
                <Figure label="Efectivo">{formatMoney(portfolio.cash)}</Figure>
              )}
              {portfolio.realized !== 0 && (
                <Figure label="Ganancia de ventas">
                  <span className={portfolio.realized >= 0 ? 'text-income' : 'text-expense'}>
                    {formatMoney(portfolio.realized, { sign: true })}
                  </span>
                </Figure>
              )}
              <Figure label="Dividendos">{formatMoney(portfolio.dividends)}</Figure>
            </dl>
          </StaggerItem>

          <StaggerItem className="mt-8">
            <PortfolioChart
              points={shown}
              period={period}
              onPeriodChange={setPeriod}
              onHover={setHover}
              label="Evolución del valor de tu cartera"
            />
            <p className="mt-3 text-center text-footnote text-pretty text-label-3">
              Con los precios de tus operaciones y los que apuntas. Sin datos inventados.
            </p>
          </StaggerItem>

          <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
            <div className="space-y-8">
              <StaggerItem>
                <HoldingsCard
                  positions={portfolio.positions}
                  filter={focus === 'cash' ? null : focus}
                  onFilter={setFocus}
                  onSelect={select}
                />
              </StaggerItem>
              <StaggerItem className="hidden lg:block">
                <OperationHistory
                  operations={operations}
                  investments={investments}
                  onSelect={editOperation}
                />
              </StaggerItem>
            </div>
            <div className="space-y-8">
              {portfolio.allocation.length > 0 && (
                <StaggerItem>
                  <AllocationCard
                    allocation={portfolio.allocation}
                    total={portfolio.value}
                    focus={focus}
                    onFocus={setFocus}
                  />
                </StaggerItem>
              )}
              {portfolio.held.length > 0 && (
                <StaggerItem>
                  <InsightsCard portfolio={portfolio} />
                </StaggerItem>
              )}
              {/* En móvil, el historial va al final. */}
              <StaggerItem className="lg:hidden">
                <OperationHistory
                  operations={operations}
                  investments={investments}
                  onSelect={editOperation}
                />
              </StaggerItem>
            </div>
          </div>
        </>
      )}

      {operationSheet}
      {selected && (
        <>
          <PriceSheet
            open={sheet?.kind === 'price'}
            onOpenChange={closeSheet}
            investment={selected.investment}
          />
          <InvestmentSheet
            open={sheet?.kind === 'edit'}
            onOpenChange={closeSheet}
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

/** La cifra grande y la ganancia, como en Bolsa. */
function Hero({
  label,
  value,
  gain,
  cost,
  caption,
}: {
  label: string
  value: number
  gain: number
  cost: number
  caption: string
}) {
  const ratio = cost > 0 ? gain / cost : null
  return (
    <div>
      <p className="mb-1.5 text-footnote font-medium text-label-2">{label}</p>
      <HeroMoney
        cents={value}
        className="text-[46px] leading-none tracking-[-0.05em] md:text-[64px]"
      />
      <p className="mt-3 flex flex-wrap items-baseline gap-x-2 text-[15px]">
        <span className={cn('font-semibold tabular', gain >= 0 ? 'text-income' : 'text-expense')}>
          {formatMoney(gain, { sign: true })}
          {ratio !== null && ` (${formatReturn(ratio)})`}
        </span>
        <span className="text-label-2">{caption}</span>
      </p>
    </div>
  )
}

type DetailAction = 'buy' | 'sell' | 'dividend' | 'price'

const ACTIONS: { action: DetailAction; label: string; icon: typeof Plus }[] = [
  { action: 'buy', label: 'Comprar', icon: Plus },
  { action: 'sell', label: 'Vender', icon: Minus },
  { action: 'dividend', label: 'Dividendo', icon: Coins },
  { action: 'price', label: 'Precio', icon: Tag },
]

function InvestmentDetail({
  position: p,
  hover,
  chart,
  history,
  onAction,
}: {
  position: Position
  hover: ValuePoint | null
  chart: ReactNode
  history: ReactNode
  onAction: (action: DetailAction) => void
}) {
  const unit = p.investment.type === 'stock' ? 'acciones' : 'participaciones'
  const value = hover?.value ?? p.value
  const cost = hover?.cost ?? p.cost
  return (
    <>
      <StaggerItem as="section" aria-label="Valor de la inversión">
        <Hero
          label={p.quantity > 0 ? 'Valor de tu posición' : 'Posición cerrada'}
          value={value}
          gain={value - cost}
          cost={cost}
          caption={hover ? `el ${formatDayHeading(hover.date).toLowerCase()}` : 'sin vender'}
        />
        <p className="mt-2 text-footnote text-label-2">
          {p.price === null
            ? 'Sin precio actual'
            : `Precio ${formatMoney(p.price)}${p.priceDate ? ` · ${p.investment.priceDate ? 'apuntado' : 'de tu última operación'} ${formatShortDate(p.priceDate).toLowerCase()}` : ''}`}
        </p>
      </StaggerItem>

      <StaggerItem className="mt-8">{chart}</StaggerItem>

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-10 lg:grid-cols-2">
        <div className="space-y-4">
          <StaggerItem className="grid grid-cols-4 gap-2">
            {ACTIONS.map(({ action, label, icon: Icon }) => (
              <button
                key={action}
                type="button"
                onClick={() => {
                  onAction(action)
                }}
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
            <StatTile label="Tienes" value={formatQuantity(p.quantity)} meta={unit} />
            <StatTile
              label="Precio medio"
              value={p.averagePrice === null ? '—' : formatMoney(p.averagePrice)}
              meta={p.price === null ? 'Sin precio actual' : `Ahora ${formatMoney(p.price)}`}
            />
            <StatTile label="Invertido" cents={p.cost} />
            <StatTile
              label="Ganancia sin vender"
              value={
                <span className={p.unrealized >= 0 ? 'text-income' : 'text-expense'}>
                  {formatMoney(p.unrealized, { sign: true })}
                </span>
              }
              meta={p.returnRatio === null ? undefined : formatReturn(p.returnRatio)}
            />
            {p.realized !== 0 && (
              <StatTile
                label="Ganancia de ventas"
                value={
                  <span className={p.realized >= 0 ? 'text-income' : 'text-expense'}>
                    {formatMoney(p.realized, { sign: true })}
                  </span>
                }
              />
            )}
            {p.dividends > 0 && <StatTile label="Dividendos" cents={p.dividends} />}
          </StaggerItem>

          <StaggerItem>
            <p className="px-1 text-footnote text-pretty text-label-3">
              La gráfica usa los precios de tus operaciones y los que apuntas con «Precio».
            </p>
          </StaggerItem>
        </div>

        <StaggerItem>{history}</StaggerItem>
      </div>
    </>
  )
}
