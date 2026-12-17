import {
  CalendarClock,
  ChevronLeft,
  Coins,
  Minus,
  Pause,
  Pencil,
  Play,
  Plus,
  Tag,
  Trash2,
  TrendingUp,
} from 'lucide-react'
import { type ReactNode, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'

import { PageHeader } from '@/components/layout'
import {
  Button,
  Card,
  EmptyState,
  HeroMoney,
  ListGroup,
  ListRow,
  SectionHeader,
  Stagger,
  StaggerItem,
  StatTile,
  toast,
} from '@/components/ui'
import {
  AllocationCard,
  BulkPriceSheet,
  DividendsCard,
  type DueContribution,
  HoldingsCard,
  InsightsCard,
  InvestmentSheet,
  OperationHistory,
  OperationSheet,
  PerformanceCard,
  PlanSheet,
  PortfolioChart,
  PortfolioNotices,
  PriceSheet,
  RebalanceCard,
  TargetsSheet,
  TaxReportView,
} from '@/features/portfolio'
import { cn } from '@/lib/cn'
import { formatDayHeading, formatShortDate, today as getToday } from '@/lib/dates'
import { formatPercent } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import {
  ASSET_LABEL,
  type AllocationKey,
  annualReturn,
  contributionsByMonth,
  cutSeries,
  dividendYield,
  dueContributions,
  formatQuantity,
  formatReturn,
  getValueSeries,
  nextContribution,
  type Period,
  type Position,
  stalePositions,
  totalFees,
  type ValuePoint,
} from '@/lib/portfolio'
import { ruleSentence } from '@/lib/recurring'
import { useFinanceStore, usePortfolio } from '@/store'
import {
  type InvestmentOperation,
  type InvestmentPlan,
  type InvestmentPrice,
  type OperationKind,
} from '@/types/models'

type SheetState =
  | {
      kind: 'operation'
      preset: OperationKind
      operation?: InvestmentOperation
      /** Aportación periódica que se está apuntando. */
      due?: DueContribution
    }
  | { kind: 'price' }
  | { kind: 'prices' }
  | { kind: 'targets' }
  | { kind: 'edit' }
  | { kind: 'plan' }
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
  const prices = useFinanceStore((s) => s.prices)
  const plans = useFinanceStore((s) => s.plans)
  const markPlanProcessed = useFinanceStore((s) => s.markPlanProcessed)
  const portfolio = usePortfolio()
  const [params, setParams] = useSearchParams()
  const [period, setPeriod] = useState<Period>('Todo')
  const [hover, setHover] = useState<ValuePoint | null>(null)
  const [focus, setFocus] = useState<AllocationKey | null>(null)
  const [sheet, setSheet] = useState<SheetState>(null)
  const today = getToday()

  const view = params.get('vista')
  const selectedId = params.get('inversion')
  const selected = portfolio.positions.find((p) => p.investment.id === selectedId) ?? null

  const go = (next: Record<string, string>) => {
    setHover(null)
    setParams(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const select = (id: string | null) => {
    go(id ? { inversion: id } : {})
  }

  const series = useMemo(
    () => getValueSeries(investments, operations, today, selected?.investment.id, prices),
    [investments, operations, today, selected?.investment.id, prices],
  )
  const shown = useMemo(() => cutSeries(series, period, today), [series, period, today])

  const due = useMemo<DueContribution[]>(() => {
    const byId = new Map(investments.map((i) => [i.id, i]))
    return plans.flatMap((plan) => {
      const investment = byId.get(plan.investmentId)
      const date = dueContributions(plan, today)[0]
      return investment && date ? [{ plan, investment, date }] : []
    })
  }, [plans, investments, today])
  const stale = useMemo(() => stalePositions(portfolio.held, today), [portfolio.held, today])

  const closeSheet = (open: boolean) => {
    if (!open) setSheet(null)
  }
  const editOperation = (op: InvestmentOperation) => {
    setSheet({ kind: 'operation', preset: op.kind, operation: op })
  }

  const operationSheet = (
    <OperationSheet
      open={sheet?.kind === 'operation'}
      onOpenChange={closeSheet}
      investment={
        sheet?.kind === 'operation' && sheet.due
          ? sheet.due.investment
          : (selected?.investment ?? null)
      }
      kind={sheet?.kind === 'operation' ? sheet.preset : 'buy'}
      operation={sheet?.kind === 'operation' ? (sheet.operation ?? null) : null}
      prefill={
        sheet?.kind === 'operation' && sheet.due
          ? { amount: sheet.due.plan.amount, date: sheet.due.date }
          : null
      }
      onSaved={() => {
        if (sheet?.kind === 'operation' && sheet.due)
          markPlanProcessed(sheet.due.plan.id, sheet.due.date)
      }}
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
              description="Apunta tus compras de acciones, ETFs, fondos o cripto. Velto calcula el precio medio, la rentabilidad, los dividendos y lo que tienes que declarar."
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

  if (view === 'renta') {
    return (
      <TaxReportView
        investments={investments}
        operations={operations}
        today={today}
        onBack={() => {
          go({})
        }}
      />
    )
  }

  const notices = (
    <PortfolioNotices
      due={due}
      staleCount={stale.length}
      onApply={(item) => {
        setSheet({ kind: 'operation', preset: 'buy', due: item })
      }}
      onSkip={(item) => {
        markPlanProcessed(item.plan.id, item.date)
        toast('Aportación omitida')
      }}
      onUpdatePrices={() => {
        setSheet({ kind: 'prices' })
      }}
    />
  )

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
          today={today}
          operations={operations}
          prices={prices.filter((p) => p.investmentId === selected.investment.id)}
          plan={plans.find((p) => p.investmentId === selected.investment.id) ?? null}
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
            if (action === 'price') setSheet({ kind: 'price' })
            else if (action === 'plan') setSheet({ kind: 'plan' })
            else if (action === 'edit') setSheet({ kind: 'edit' })
            else setSheet({ kind: 'operation', preset: action })
          }}
        />
      ) : (
        <>
          {(due.length > 0 || stale.length > 0) && (
            <StaggerItem className="mb-8">{notices}</StaggerItem>
          )}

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

          <Overview
            portfolio={portfolio}
            operations={operations}
            investments={investments}
            today={today}
            focus={focus}
            onFocus={setFocus}
            onSelect={select}
            onEditOperation={editOperation}
            onSetTargets={() => {
              setSheet({ kind: 'targets' })
            }}
            onOpenReport={() => {
              go({ vista: 'renta' })
            }}
          />
        </>
      )}

      {operationSheet}
      <BulkPriceSheet
        open={sheet?.kind === 'prices'}
        onOpenChange={closeSheet}
        positions={stale.length > 0 ? stale : portfolio.held}
      />
      <TargetsSheet
        open={sheet?.kind === 'targets'}
        onOpenChange={closeSheet}
        positions={portfolio.held}
      />
      {selected && (
        <>
          <PriceSheet
            open={sheet?.kind === 'price'}
            onOpenChange={closeSheet}
            investment={selected.investment}
          />
          <PlanSheet
            open={sheet?.kind === 'plan'}
            onOpenChange={closeSheet}
            investment={selected.investment}
            plan={plans.find((p) => p.investmentId === selected.investment.id) ?? null}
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

/** Todo lo que va debajo de la gráfica en la vista general. */
function Overview({
  portfolio,
  operations,
  investments,
  today,
  focus,
  onFocus,
  onSelect,
  onEditOperation,
  onSetTargets,
  onOpenReport,
}: {
  portfolio: ReturnType<typeof usePortfolio>
  operations: readonly InvestmentOperation[]
  investments: ReturnType<typeof useFinanceStore.getState>['investments']
  today: string
  focus: AllocationKey | null
  onFocus: (key: AllocationKey | null) => void
  onSelect: (id: string) => void
  onEditOperation: (op: InvestmentOperation) => void
  onSetTargets: () => void
  onOpenReport: () => void
}) {
  const annual = useMemo(
    () => annualReturn(operations, portfolio.value, today, { withCash: true }),
    [operations, portfolio.value, today],
  )
  const byMonth = useMemo(() => contributionsByMonth(operations), [operations])
  const fees = useMemo(() => totalFees(operations), [operations])
  const yieldOnValue = useMemo(() => {
    const gross = portfolio.held.reduce(
      (acc, p) => acc + dividendYield(p, operations, today).last12,
      0,
    )
    return portfolio.holdingsValue > 0 && gross > 0 ? gross / portfolio.holdingsValue : null
  }, [portfolio.held, portfolio.holdingsValue, operations, today])

  const history = (
    <OperationHistory
      operations={operations}
      investments={investments}
      onSelect={onEditOperation}
    />
  )

  return (
    <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
      <div className="space-y-8">
        <StaggerItem>
          <HoldingsCard
            positions={portfolio.positions}
            filter={focus === 'cash' ? null : focus}
            onFilter={onFocus}
            onSelect={onSelect}
          />
        </StaggerItem>
        <StaggerItem>
          <PerformanceCard annual={annual} byMonth={byMonth} fees={fees} />
        </StaggerItem>
        <StaggerItem>
          <DividendsCard
            operations={operations}
            year={today.slice(0, 4)}
            yieldOnValue={yieldOnValue}
            onOpenReport={onOpenReport}
          />
        </StaggerItem>
        <StaggerItem className="hidden lg:block">{history}</StaggerItem>
      </div>
      <div className="space-y-8">
        {portfolio.allocation.length > 0 && (
          <StaggerItem>
            <AllocationCard
              allocation={portfolio.allocation}
              total={portfolio.value}
              focus={focus}
              onFocus={onFocus}
            />
          </StaggerItem>
        )}
        {portfolio.held.length > 0 && (
          <StaggerItem>
            <RebalanceCard positions={portfolio.held} onSetTargets={onSetTargets} />
          </StaggerItem>
        )}
        {portfolio.held.length > 0 && (
          <StaggerItem>
            <InsightsCard portfolio={portfolio} />
          </StaggerItem>
        )}
        {/* En móvil, el historial va al final. */}
        <StaggerItem className="lg:hidden">{history}</StaggerItem>
      </div>
    </div>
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

type DetailAction = 'buy' | 'sell' | 'dividend' | 'price' | 'plan' | 'edit'

const ACTIONS: { action: DetailAction; label: string; icon: typeof Plus }[] = [
  { action: 'buy', label: 'Comprar', icon: Plus },
  { action: 'sell', label: 'Vender', icon: Minus },
  { action: 'dividend', label: 'Dividendo', icon: Coins },
  { action: 'price', label: 'Precio', icon: Tag },
]

const FICHA: { key: 'isin' | 'broker' | 'exchange' | 'sector' | 'country'; label: string }[] = [
  { key: 'isin', label: 'ISIN' },
  { key: 'broker', label: 'Bróker' },
  { key: 'exchange', label: 'Bolsa' },
  { key: 'sector', label: 'Sector' },
  { key: 'country', label: 'País' },
]

function InvestmentDetail({
  position: p,
  hover,
  today,
  operations,
  prices,
  plan,
  chart,
  history,
  onAction,
}: {
  position: Position
  hover: ValuePoint | null
  today: string
  operations: readonly InvestmentOperation[]
  prices: readonly InvestmentPrice[]
  plan: InvestmentPlan | null
  chart: ReactNode
  history: ReactNode
  onAction: (action: DetailAction) => void
}) {
  const deletePrice = useFinanceStore((s) => s.deletePrice)
  const setPlanPaused = useFinanceStore((s) => s.setPlanPaused)
  const own = useMemo(
    () => operations.filter((o) => o.investmentId === p.investment.id),
    [operations, p.investment.id],
  )
  const annual = useMemo(
    () => annualReturn(own, p.value, today, { withCash: false }),
    [own, p.value, today],
  )
  const yields = useMemo(() => dividendYield(p, own, today), [p, own, today])
  const priceHistory = useMemo(
    () => [...prices].sort((a, b) => b.date.localeCompare(a.date)),
    [prices],
  )
  const fichaRows = FICHA.filter((f) => p.investment[f.key] !== '')
  const unit = p.investment.type === 'stock' ? 'acciones' : 'participaciones'
  const value = hover?.value ?? p.value
  const cost = hover?.cost ?? p.cost
  const next = plan ? nextContribution(plan, today) : null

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
            : `Precio ${formatMoney(p.price)}${p.priceDate ? ` · ${p.investment.priceDate === p.priceDate ? 'apuntado' : 'de tu última operación'} ${formatShortDate(p.priceDate).toLowerCase()}` : ''}`}
        </p>
      </StaggerItem>

      <StaggerItem className="mt-8">{chart}</StaggerItem>

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-10 lg:grid-cols-2">
        <div className="space-y-8">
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
            <StatTile
              label="Rentabilidad anual"
              value={
                annual === null ? (
                  <span className="text-label-3">—</span>
                ) : (
                  <span className={annual >= 0 ? 'text-income' : 'text-expense'}>
                    {formatReturn(annual)}
                  </span>
                )
              }
              meta={annual === null ? 'Con al menos un mes de datos' : 'TIR, como la TAE'}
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
            {p.dividends > 0 && (
              <StatTile
                label="Dividendos netos"
                cents={p.dividends}
                meta={
                  yields.onValue === null
                    ? undefined
                    : `${formatPercent(yields.onValue, 2)} al año${
                        yields.onCost === null
                          ? ''
                          : ` · ${formatPercent(yields.onCost, 2)} sobre coste`
                      }`
                }
              />
            )}
          </StaggerItem>

          <StaggerItem as="section">
            <SectionHeader title="Aportación periódica" />
            {plan ? (
              <ListGroup>
                <ListRow
                  onClick={() => {
                    onAction('plan')
                  }}
                  title={`${formatMoney(plan.amount)} ${ruleSentence(plan)}`}
                  subtitle={
                    next
                      ? `Próxima: ${formatDayHeading(next).toLowerCase()}`
                      : 'En pausa: no te avisaremos'
                  }
                  chevron
                />
                <ListRow
                  onClick={() => {
                    setPlanPaused(plan.id, plan.pausedAt === null)
                    toast(plan.pausedAt ? 'Aportación reanudada' : 'Aportación en pausa')
                  }}
                  leading={
                    <span className="flex size-8 items-center justify-center rounded-[10px] bg-fill text-label-2">
                      {plan.pausedAt ? <Play className="size-4" /> : <Pause className="size-4" />}
                    </span>
                  }
                  title={plan.pausedAt ? 'Reanudar' : 'Pausar'}
                />
              </ListGroup>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onAction('plan')
                }}
                className="flex w-full cursor-pointer items-center gap-3 rounded-[20px] bg-surface px-4 py-3.5 text-left shadow-card transition-transform duration-200 active:scale-[0.98]"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-accent/11 text-accent">
                  <CalendarClock className="size-5" strokeWidth={2} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold">Invertir cada mes</span>
                  <span className="block text-footnote text-label-2">
                    Una cantidad fija con recordatorio para apuntarla
                  </span>
                </span>
              </button>
            )}
          </StaggerItem>
        </div>

        <div className="space-y-8">
          <StaggerItem as="section">
            <SectionHeader title="Ficha">
              <Button
                variant="plain"
                size="sm"
                onClick={() => {
                  onAction('edit')
                }}
              >
                {fichaRows.length === 0 && !p.investment.notes ? 'Completar' : 'Editar'}
              </Button>
            </SectionHeader>
            <ListGroup>
              {fichaRows.map((f) => (
                <ListRow
                  key={f.key}
                  title={f.label}
                  trailing={<span className="text-label-2">{p.investment[f.key]}</span>}
                />
              ))}
              <ListRow
                title="Objetivo en tu cartera"
                trailing={
                  <span className="text-label-2">
                    {p.investment.targetShare === null
                      ? 'Sin objetivo'
                      : `${p.investment.targetShare.toLocaleString('es-ES')} %`}
                  </span>
                }
              />
            </ListGroup>
            {p.investment.notes && (
              <Card className="mt-3">
                <p className="text-footnote font-medium text-label-2">Notas</p>
                <p className="mt-1.5 text-[15px] text-pretty whitespace-pre-line">
                  {p.investment.notes}
                </p>
              </Card>
            )}
          </StaggerItem>

          <StaggerItem>{history}</StaggerItem>

          {priceHistory.length > 0 && (
            <StaggerItem as="section">
              <SectionHeader title="Precios apuntados" />
              <ListGroup>
                {priceHistory.slice(0, 8).map((pr) => (
                  <ListRow
                    key={pr.id}
                    title={formatMoney(pr.price)}
                    subtitle={formatDayHeading(pr.date)}
                    trailing={
                      <button
                        type="button"
                        aria-label={`Borrar el precio del ${formatShortDate(pr.date)}`}
                        onClick={() => {
                          deletePrice(pr.id)
                          toast('Precio borrado')
                        }}
                        className="flex size-8 cursor-pointer items-center justify-center rounded-full text-label-3 transition-colors hover:bg-fill-2 hover:text-red"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    }
                  />
                ))}
              </ListGroup>
            </StaggerItem>
          )}
        </div>
      </div>
    </>
  )
}
