import { ChevronLeft, FileText } from 'lucide-react'
import { useMemo, useState } from 'react'

import { PageHeader } from '@/components/layout'
import {
  Card,
  EmptyState,
  ListGroup,
  SectionHeader,
  Select,
  Stagger,
  StaggerItem,
  StatTile,
} from '@/components/ui'
import { cn } from '@/lib/cn'
import { formatShortDate } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { formatQuantity, getTaxReport, taxYears } from '@/lib/portfolio'
import { type Investment, type InvestmentOperation } from '@/types/models'

interface TaxReportViewProps {
  investments: readonly Investment[]
  operations: readonly InvestmentOperation[]
  today: string
  onBack: () => void
}

/** Ganancias y pérdidas del año (FIFO) y dividendos, listos para la declaración de la renta. */
export function TaxReportView({ investments, operations, today, onBack }: TaxReportViewProps) {
  const years = useMemo(() => taxYears(operations, today), [operations, today])
  const [year, setYear] = useState(years[0] ?? today.slice(0, 4))
  const report = useMemo(
    () => getTaxReport(investments, operations, year),
    [investments, operations, year],
  )
  const tone = (v: number) => (v > 0 ? 'text-income' : v < 0 ? 'text-expense' : '')

  return (
    <Stagger>
      <StaggerItem>
        <button
          type="button"
          onClick={onBack}
          className="mb-3 -ml-1 inline-flex cursor-pointer items-center text-[17px] text-accent transition-opacity hover:opacity-70"
        >
          <ChevronLeft className="size-5" strokeWidth={2.5} /> Cartera
        </button>
        <PageHeader
          title="Informe para la renta"
          actions={
            <Select
              size="sm"
              aria-label="Año"
              value={year}
              onChange={(e) => {
                setYear(e.target.value)
              }}
              options={years.map((y) => ({ value: y, label: y }))}
            />
          }
        />
      </StaggerItem>

      <StaggerItem className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile
          label="Ganancias"
          value={<span className={tone(report.gains)}>{formatMoney(report.gains)}</span>}
        />
        <StatTile
          label="Pérdidas"
          value={<span className={tone(report.losses)}>{formatMoney(report.losses)}</span>}
        />
        <StatTile
          label="Resultado de ventas"
          value={
            <span className={tone(report.net)}>{formatMoney(report.net, { sign: true })}</span>
          }
          meta={`${String(report.sales.length)} ${report.sales.length === 1 ? 'venta' : 'ventas'}`}
        />
        <StatTile
          label="Dividendos brutos"
          cents={report.dividends?.gross ?? 0}
          meta={`Retenido ${formatMoney(report.dividends?.tax ?? 0)}`}
        />
      </StaggerItem>

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <StaggerItem as="section">
          <SectionHeader title="Ventas" />
          {report.sales.length === 0 ? (
            <ListGroup>
              <EmptyState
                compact
                icon={FileText}
                color="gray"
                title={`Sin ventas en ${year}`}
                description="Las compras no tributan: solo las ventas generan ganancias o pérdidas."
              />
            </ListGroup>
          ) : (
            <Card className="overflow-x-auto p-0">
              <table className="w-full min-w-[520px] text-[14px] tabular">
                <thead>
                  <tr className="border-b border-separator text-left text-[12px] text-label-3">
                    <th className="px-5 py-2.5 font-medium">Venta</th>
                    <th className="px-3 py-2.5 text-right font-medium">Transmisión</th>
                    <th className="px-3 py-2.5 text-right font-medium">Adquisición</th>
                    <th className="px-5 py-2.5 text-right font-medium">Resultado</th>
                  </tr>
                </thead>
                <tbody>
                  {report.sales.map((s) => (
                    <tr key={s.operation.id} className="border-b border-separator last:border-b-0">
                      <td className="px-5 py-3">
                        <p className="font-semibold">
                          {s.investment
                            ? s.investment.symbol || s.investment.name
                            : 'Inversión borrada'}
                        </p>
                        <p className="text-footnote text-label-2">
                          {formatShortDate(s.operation.date)} ·{' '}
                          {formatQuantity(s.operation.quantity)} part.
                        </p>
                      </td>
                      <td className="px-3 py-3 text-right">{formatMoney(s.proceeds)}</td>
                      <td className="px-3 py-3 text-right text-label-2">{formatMoney(s.cost)}</td>
                      <td className={cn('px-5 py-3 text-right font-semibold', tone(s.gain))}>
                        {formatMoney(s.gain, { sign: true })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </StaggerItem>

        <div className="space-y-8">
          <StaggerItem as="section">
            <SectionHeader title="Dividendos" />
            <Card>
              <dl className="space-y-2 text-[15px]">
                <div className="flex justify-between">
                  <dt className="text-label-2">Bruto</dt>
                  <dd className="font-semibold tabular">
                    {formatMoney(report.dividends?.gross ?? 0)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-label-2">Retenciones</dt>
                  <dd className="font-semibold tabular">
                    {formatMoney(report.dividends?.tax ?? 0)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-label-2">Comisiones</dt>
                  <dd className="font-semibold tabular">
                    {formatMoney(report.dividends?.fees ?? 0)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-separator pt-2">
                  <dt className="font-medium">Neto cobrado</dt>
                  <dd className="font-semibold tabular">
                    {formatMoney(report.dividends?.net ?? 0)}
                  </dd>
                </div>
              </dl>
            </Card>
          </StaggerItem>
          <StaggerItem>
            <Card className="bg-fill-2 shadow-none">
              <p className="text-footnote font-semibold">Cómo se calcula</p>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-footnote text-pretty text-label-2">
                <li>
                  Las ventas se emparejan con las compras más antiguas (FIFO). Las comisiones de
                  compra suman al coste y las de venta lo restan de lo recibido.
                </li>
                <li>
                  Las ventas van como ganancias patrimoniales y los dividendos como rendimientos del
                  capital mobiliario.
                </li>
                <li>
                  Si vendes con pérdidas y recompras lo mismo en dos meses, Hacienda no deja
                  compensar esa pérdida todavía. Velto no lo tiene en cuenta.
                </li>
                <li>
                  Los traspasos entre fondos no tributan. Compara siempre con el informe fiscal de
                  tu bróker: esto es una ayuda, no asesoramiento fiscal.
                </li>
              </ul>
            </Card>
          </StaggerItem>
        </div>
      </div>
    </Stagger>
  )
}
