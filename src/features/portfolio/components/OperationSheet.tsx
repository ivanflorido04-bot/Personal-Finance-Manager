import { zodResolver } from '@hookform/resolvers/zod'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'

import {
  Button,
  ConfirmSheet,
  DecimalInput,
  Field,
  Input,
  SegmentedControl,
  Select,
  Sheet,
  toast,
} from '@/components/ui'
import { today } from '@/lib/dates'
import { centsToInput, formatMoney, parseMoney } from '@/lib/money'
import {
  ASSET_LABEL,
  ASSET_TYPES,
  DEFAULT_WITHHOLDING,
  formatQuantity,
  getBrokerCash,
  getPosition,
  parseQuantity,
} from '@/lib/portfolio'
import { dateSchema } from '@/lib/validation'
import { useFinanceStore } from '@/store'
import {
  type AssetType,
  type Investment,
  type InvestmentOperation,
  type MoneySource,
  type OperationKind,
} from '@/types/models'

const NEW = '__new'

/** Lo que se elige arriba: las tres operaciones de una inversión o efectivo. */
type Mode = 'buy' | 'sell' | 'dividend' | 'cash'
type CashDirection = 'deposit' | 'withdrawal'

const toMode = (kind: OperationKind): Mode =>
  kind === 'deposit' || kind === 'withdrawal' ? 'cash' : kind

const quantityToInput = (q: number) => String(q).replace('.', ',')

const schema = z
  .object({
    investmentId: z.string(),
    name: z.string().trim().max(60, 'Máximo 60 caracteres'),
    symbol: z.string().trim().max(16, 'Máximo 16 caracteres'),
    type: z.enum(['etf', 'stock', 'fund', 'crypto']),
    mode: z.enum(['buy', 'sell', 'dividend', 'cash']),
    direction: z.enum(['deposit', 'withdrawal']),
    quantity: z.string(),
    price: z.string(),
    amount: z.string(),
    tax: z.string(),
    fee: z.string(),
    date: dateSchema.refine((d) => d <= today(), 'La fecha no puede ser futura'),
    source: z.enum(['available', 'broker', 'external']),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) => {
      ctx.addIssue({ code: 'custom', path: [path], message })
    }
    if (v.mode !== 'cash') {
      if (v.investmentId === '') issue('investmentId', 'Elige una inversión')
      if (v.investmentId === NEW && v.name === '') issue('name', 'Ponle un nombre')
    }
    if (v.mode === 'dividend' || v.mode === 'cash') {
      const amount = parseMoney(v.amount)
      if (amount === null || amount <= 0) issue('amount', 'Introduce un importe mayor que 0')
    } else {
      if (parseQuantity(v.quantity) === null) issue('quantity', 'Introduce las participaciones')
      const price = parseMoney(v.price)
      if (price === null || price <= 0) issue('price', 'Introduce el precio')
    }
    if (v.fee.trim() !== '' && parseMoney(v.fee) === null) issue('fee', 'Comisión no válida')
    if (v.mode === 'dividend' && v.tax.trim() !== '') {
      const tax = parseMoney(v.tax)
      if (tax === null) issue('tax', 'Retención no válida')
      else if (tax > (parseMoney(v.amount) ?? 0)) issue('tax', 'No puede ser mayor que el bruto')
    }
  })

type Values = z.output<typeof schema>

interface OperationSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Inversión ya elegida (desde su detalle). */
  investment?: Investment | null
  kind?: OperationKind
  /** Operación a editar. */
  operation?: InvestmentOperation | null
  /** Datos de partida (p. ej. una aportación periódica): importe a invertir y fecha. */
  prefill?: { amount: number; date: string } | null
  /** Se llama al guardar una operación nueva. */
  onSaved?: () => void
}

const titles: Record<OperationKind, string> = {
  buy: 'Nueva compra',
  sell: 'Nueva venta',
  dividend: 'Nuevo dividendo',
  deposit: 'Ingresar efectivo',
  withdrawal: 'Retirar efectivo',
}

export function OperationSheet({
  open,
  onOpenChange,
  investment = null,
  kind = 'buy',
  operation = null,
  prefill = null,
  onSaved,
}: OperationSheetProps) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={operation ? 'Editar operación' : investment ? titles[kind] : 'Nueva operación'}
      description={
        operation || investment
          ? investment?.name
          : 'Una compra, una venta, un dividendo o un movimiento de efectivo.'
      }
    >
      <OperationForm
        investment={investment}
        kind={operation?.kind ?? kind}
        operation={operation}
        prefill={prefill}
        onDone={(saved) => {
          if (saved && !operation) onSaved?.()
          onOpenChange(false)
        }}
      />
    </Sheet>
  )
}

/** Opciones de origen/destino: el efectivo solo entra o sale de tu disponible o de fuera. */
function sourceOptions(mode: Mode) {
  if (mode === 'cash') {
    return [
      { value: 'available' as const, label: 'Mi disponible' },
      { value: 'external' as const, label: 'Fuera de Velto' },
    ]
  }
  return [
    { value: 'available' as const, label: 'Disponible' },
    { value: 'broker' as const, label: 'Bróker' },
    { value: 'external' as const, label: 'Fuera' },
  ]
}

function sourceHint(mode: Mode, direction: CashDirection, source: MoneySource) {
  const out = mode === 'buy' || (mode === 'cash' && direction === 'deposit')
  if (source === 'available')
    return out ? 'Se resta de tu dinero disponible.' : 'Se suma a tu dinero disponible.'
  if (source === 'broker')
    return out
      ? 'Se paga con el efectivo que tienes en el bróker.'
      : 'Se queda como efectivo en el bróker.'
  return out
    ? 'Dinero que no apuntas en Velto: tu disponible no cambia.'
    : 'Va a una cuenta que no apuntas en Velto: tu disponible no cambia.'
}

function OperationForm({
  investment,
  kind,
  operation,
  prefill,
  onDone,
}: {
  investment: Investment | null
  kind: OperationKind
  operation: InvestmentOperation | null
  prefill: { amount: number; date: string } | null
  onDone: (saved: boolean) => void
}) {
  const investments = useFinanceStore((s) => s.investments)
  const operations = useFinanceStore((s) => s.operations)
  const addInvestment = useFinanceStore((s) => s.addInvestment)
  const addOperation = useFinanceStore((s) => s.addOperation)
  const updateOperation = useFinanceStore((s) => s.updateOperation)
  const deleteOperation = useFinanceStore((s) => s.deleteOperation)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const isTrade = operation ? operation.kind === 'buy' || operation.kind === 'sell' : false
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    getFieldState,
    formState: { errors },
  } = useForm<z.input<typeof schema>, unknown, Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      investmentId:
        investment?.id ?? operation?.investmentId ?? (investments.length === 0 ? NEW : ''),
      name: '',
      symbol: '',
      type: 'etf',
      mode: toMode(kind),
      direction: kind === 'withdrawal' ? 'withdrawal' : 'deposit',
      quantity:
        operation && isTrade
          ? quantityToInput(operation.quantity)
          : prefill && investment?.price
            ? quantityToInput(Math.round((prefill.amount / investment.price) * 1e6) / 1e6)
            : '',
      price:
        operation && isTrade && operation.quantity > 0
          ? centsToInput(Math.round(operation.amount / operation.quantity))
          : prefill && investment?.price
            ? centsToInput(investment.price)
            : '',
      amount: operation && !isTrade ? centsToInput(operation.amount) : '',
      tax: operation && operation.tax > 0 ? centsToInput(operation.tax) : '',
      fee: operation && operation.fee > 0 ? centsToInput(operation.fee) : '',
      date: operation?.date ?? prefill?.date ?? today(),
      source: operation?.source ?? 'available',
    },
  })

  const values = useWatch({ control })
  const mode = values.mode ?? 'buy'
  const direction = values.direction ?? 'deposit'
  const source = values.source ?? 'available'
  const isNew = values.investmentId === NEW
  const qty = parseQuantity(values.quantity ?? '')
  const price = parseMoney(values.price ?? '')
  const fee = parseMoney(values.fee ?? '') ?? 0
  const gross = qty !== null && price !== null ? Math.round(qty * price) : null

  // Lo que hay ahora, sin contar la operación que se edita.
  const others = operations.filter((o) => o.id !== operation?.id)
  const brokerCash = getBrokerCash(others)
  const selectedInvestment = investments.find((i) => i.id === values.investmentId)
  const held = selectedInvestment ? getPosition(selectedInvestment, others).quantity : 0

  const submit = (v: Values) => {
    const kindOut: OperationKind = v.mode === 'cash' ? v.direction : v.mode
    const quantity = v.mode === 'buy' || v.mode === 'sell' ? (parseQuantity(v.quantity) ?? 0) : 0
    const amount =
      v.mode === 'buy' || v.mode === 'sell'
        ? Math.round(quantity * (parseMoney(v.price) ?? 0))
        : (parseMoney(v.amount) ?? 0)
    const feeOut = parseMoney(v.fee) ?? 0
    const taxOut = kindOut === 'dividend' ? (parseMoney(v.tax) ?? 0) : 0
    // Efectivo: solo disponible o fuera.
    const sourceOut: MoneySource =
      v.mode === 'cash' && v.source === 'broker' ? 'available' : v.source

    if (kindOut === 'sell' && quantity > held) {
      setError('quantity', {
        message: held > 0 ? `Solo tienes ${formatQuantity(held)}` : 'Aún no tienes participaciones',
      })
      return
    }
    if (kindOut === 'withdrawal' && amount > brokerCash) {
      setError('amount', { message: `En el bróker tienes ${formatMoney(Math.max(0, brokerCash))}` })
      return
    }
    if (kindOut === 'buy' && sourceOut === 'broker' && amount + feeOut > brokerCash) {
      setError('source', {
        message: `En el bróker tienes ${formatMoney(Math.max(0, brokerCash))}`,
      })
      return
    }

    const investmentId =
      kindOut === 'deposit' || kindOut === 'withdrawal'
        ? null
        : v.investmentId === NEW
          ? addInvestment({ name: v.name, symbol: v.symbol.toUpperCase(), type: v.type })
          : v.investmentId
    const input = {
      investmentId,
      kind: kindOut,
      date: v.date,
      quantity,
      amount,
      fee: kindOut === 'deposit' || kindOut === 'withdrawal' ? 0 : feeOut,
      tax: taxOut,
      source: sourceOut,
      note: operation?.note ?? '',
    }
    if (operation) {
      updateOperation(operation.id, input)
      toast('Operación actualizada')
    } else {
      addOperation(input)
      toast(
        {
          buy: 'Compra apuntada',
          sell: 'Venta apuntada',
          dividend: 'Dividendo apuntado',
          deposit: 'Ingreso apuntado',
          withdrawal: 'Retirada apuntada',
        }[kindOut],
      )
    }
    onDone(true)
  }

  const dividendGross = parseMoney(values.amount ?? '')
  const total =
    mode === 'buy' && gross !== null
      ? gross + fee
      : mode === 'sell' && gross !== null
        ? gross - fee
        : mode === 'dividend' && dividendGross !== null
          ? dividendGross - fee - (parseMoney(values.tax ?? '') ?? 0)
          : null
  const showInvestment = !investment && !operation && mode !== 'cash'
  const sourceLabel =
    mode === 'buy' || (mode === 'cash' && direction === 'deposit')
      ? 'El dinero sale de'
      : 'El dinero va a'
  const options = sourceOptions(mode)

  return (
    <form noValidate className="space-y-5" onSubmit={(e) => void handleSubmit(submit)(e)}>
      {!operation && (
        <Controller
          control={control}
          name="mode"
          render={({ field }) => (
            <SegmentedControl<Mode>
              label="Operación"
              value={field.value}
              onChange={(m) => {
                field.onChange(m)
                if (m === 'cash' && source === 'broker') setValue('source', 'available')
              }}
              options={[
                { value: 'buy', label: 'Compra' },
                { value: 'sell', label: 'Venta' },
                { value: 'dividend', label: 'Dividendo' },
                ...(investment ? [] : [{ value: 'cash' as const, label: 'Efectivo' }]),
              ]}
            />
          )}
        />
      )}

      {mode === 'cash' && !operation && (
        <Controller
          control={control}
          name="direction"
          render={({ field }) => (
            <SegmentedControl<CashDirection>
              label="Movimiento de efectivo"
              value={field.value}
              onChange={field.onChange}
              options={[
                { value: 'deposit', label: 'Ingresar en el bróker' },
                { value: 'withdrawal', label: 'Retirar del bróker' },
              ]}
            />
          )}
        />
      )}

      {showInvestment && (
        <Field label="Inversión" error={errors.investmentId?.message}>
          {(props) => (
            <Select
              {...props}
              {...register('investmentId')}
              placeholder="Elegir inversión…"
              options={[
                ...investments.map((i) => ({
                  value: i.id,
                  label: i.symbol ? `${i.symbol} · ${i.name}` : i.name,
                })),
                { value: NEW, label: '＋ Nueva inversión' },
              ]}
            />
          )}
        </Field>
      )}

      {showInvestment && isNew && (
        <div className="space-y-5 rounded-[20px] bg-fill-2 p-4">
          <Field label="Nombre" error={errors.name?.message}>
            {(props) => (
              <Input placeholder="Ej.: Vanguard FTSE All-World" {...props} {...register('name')} />
            )}
          </Field>
          <Field
            label="Ticker (opcional)"
            error={errors.symbol?.message}
            hint="Ej.: VWCE, AAPL, BTC"
          >
            {(props) => (
              <Input
                autoCapitalize="characters"
                placeholder="VWCE"
                {...props}
                {...register('symbol')}
              />
            )}
          </Field>
          <div>
            <p className="mb-1.5 px-1 text-footnote font-medium text-label-2">Tipo</p>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <SegmentedControl<AssetType>
                  label="Tipo"
                  value={field.value}
                  onChange={field.onChange}
                  options={ASSET_TYPES.map((t) => ({
                    value: t,
                    label: t === 'fund' ? 'Fondo' : ASSET_LABEL[t].one,
                  }))}
                />
              )}
            />
          </div>
        </div>
      )}

      {mode === 'dividend' || mode === 'cash' ? (
        <Field
          label={mode === 'dividend' ? 'Dividendo bruto' : 'Importe'}
          error={errors.amount?.message}
          hint={
            mode === 'cash' && direction === 'withdrawal'
              ? `En el bróker tienes ${formatMoney(Math.max(0, brokerCash))}`
              : mode === 'dividend'
                ? 'Antes de impuestos: lo que anuncia la empresa por tus acciones.'
                : undefined
          }
        >
          {(props) => (
            <DecimalInput
              placeholder="0,00 €"
              {...props}
              {...register('amount', {
                onChange: (e: { target: { value: string } }) => {
                  // La retención se propone sola (19 %) mientras no la toques.
                  if (mode !== 'dividend' || getFieldState('tax').isDirty) return
                  const gross = parseMoney(e.target.value)
                  setValue(
                    'tax',
                    gross ? centsToInput(Math.round(gross * DEFAULT_WITHHOLDING)) : '',
                  )
                },
              })}
            />
          )}
        </Field>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Participaciones"
            error={errors.quantity?.message}
            hint={mode === 'sell' && held > 0 ? `Tienes ${formatQuantity(held)}` : undefined}
          >
            {(props) => (
              <Input
                inputMode="decimal"
                autoComplete="off"
                placeholder="0"
                {...props}
                {...register('quantity')}
              />
            )}
          </Field>
          <Field label="Precio por unidad" error={errors.price?.message}>
            {(props) => <DecimalInput placeholder="0,00 €" {...props} {...register('price')} />}
          </Field>
        </div>
      )}

      {mode === 'dividend' && (
        <Field
          label="Retención"
          error={errors.tax?.message}
          hint="En España se retiene el 19 %. En valores extranjeros puede haber también retención en origen."
        >
          {(props) => <DecimalInput placeholder="0,00 €" {...props} {...register('tax')} />}
        </Field>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-3">
        {mode !== 'cash' && (
          <Field label="Comisión (opcional)" error={errors.fee?.message}>
            {(props) => <DecimalInput placeholder="0,00 €" {...props} {...register('fee')} />}
          </Field>
        )}
        <Field
          label="Fecha"
          error={errors.date?.message}
          className={mode === 'cash' ? 'sm:col-span-2' : ''}
        >
          {(props) => <Input type="date" max={today()} {...props} {...register('date')} />}
        </Field>
      </div>

      {total !== null && (
        <p className="flex items-baseline justify-between rounded-[16px] bg-fill-2 px-4 py-3 text-[15px]">
          <span className="text-label-2">
            {mode === 'buy'
              ? 'Total pagado'
              : mode === 'dividend'
                ? 'Neto cobrado'
                : 'Total recibido'}
          </span>
          <span className="font-semibold tabular">{formatMoney(total)}</span>
        </p>
      )}

      <div>
        <p className="mb-1.5 px-1 text-footnote font-medium text-label-2">{sourceLabel}</p>
        <Controller
          control={control}
          name="source"
          render={({ field }) => (
            <SegmentedControl<MoneySource>
              label={sourceLabel}
              value={mode === 'cash' && field.value === 'broker' ? 'available' : field.value}
              onChange={field.onChange}
              options={options}
            />
          )}
        />
        <p
          className={
            errors.source
              ? 'mt-1.5 px-1 text-footnote font-medium text-red'
              : 'mt-1.5 px-1 text-footnote text-pretty text-label-2'
          }
        >
          {errors.source?.message ??
            `${sourceHint(mode, direction, source)}${mode === 'buy' && source === 'broker' ? ` Tienes ${formatMoney(Math.max(0, brokerCash))}.` : ''}`}
        </p>
      </div>

      <div className="flex gap-2 pt-1">
        {operation && (
          <Button
            variant="destructive-tinted"
            size="lg"
            aria-label="Eliminar operación"
            onClick={() => {
              setConfirmDelete(true)
            }}
          >
            <Trash2 />
          </Button>
        )}
        <Button type="submit" size="lg" fullWidth>
          {operation ? 'Guardar cambios' : 'Guardar'}
        </Button>
      </div>

      {operation && (
        <ConfirmSheet
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title="¿Eliminar esta operación?"
          description="Se recalcularán tus participaciones, el precio medio, el efectivo y el disponible."
          confirmLabel="Eliminar"
          onConfirm={() => {
            deleteOperation(operation.id)
            toast('Operación eliminada')
            onDone(false)
          }}
        />
      )}
    </form>
  )
}
