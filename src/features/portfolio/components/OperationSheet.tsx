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
  Switch,
  toast,
} from '@/components/ui'
import { today } from '@/lib/dates'
import { centsToInput, formatMoney, parseMoney } from '@/lib/money'
import {
  ASSET_LABEL,
  ASSET_TYPES,
  formatQuantity,
  getPosition,
  parseQuantity,
} from '@/lib/portfolio'
import { dateSchema } from '@/lib/validation'
import { useFinanceStore } from '@/store'
import {
  type AssetType,
  type Investment,
  type InvestmentOperation,
  type OperationKind,
} from '@/types/models'

const NEW = '__new'

const quantityToInput = (q: number) => String(q).replace('.', ',')

const schema = z
  .object({
    investmentId: z.string(),
    name: z.string().trim().max(60, 'Máximo 60 caracteres'),
    symbol: z.string().trim().max(16, 'Máximo 16 caracteres'),
    type: z.enum(['etf', 'stock', 'fund', 'crypto']),
    kind: z.enum(['buy', 'sell', 'dividend']),
    quantity: z.string(),
    price: z.string(),
    amount: z.string(),
    fee: z.string(),
    date: dateSchema.refine((d) => d <= today(), 'La fecha no puede ser futura'),
    affectsBalance: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.investmentId === '')
      ctx.addIssue({ code: 'custom', path: ['investmentId'], message: 'Elige una inversión' })
    if (v.investmentId === NEW && v.name === '')
      ctx.addIssue({ code: 'custom', path: ['name'], message: 'Ponle un nombre' })
    if (v.kind === 'dividend') {
      const amount = parseMoney(v.amount)
      if (amount === null || amount <= 0)
        ctx.addIssue({
          code: 'custom',
          path: ['amount'],
          message: 'Introduce un importe mayor que 0',
        })
    } else {
      if (parseQuantity(v.quantity) === null)
        ctx.addIssue({
          code: 'custom',
          path: ['quantity'],
          message: 'Introduce las participaciones',
        })
      const price = parseMoney(v.price)
      if (price === null || price <= 0)
        ctx.addIssue({ code: 'custom', path: ['price'], message: 'Introduce el precio' })
    }
    if (v.fee.trim() !== '' && parseMoney(v.fee) === null)
      ctx.addIssue({ code: 'custom', path: ['fee'], message: 'Comisión no válida' })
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
}

const titles: Record<OperationKind, string> = {
  buy: 'Nueva compra',
  sell: 'Nueva venta',
  dividend: 'Nuevo dividendo',
}

export function OperationSheet({
  open,
  onOpenChange,
  investment = null,
  kind = 'buy',
  operation = null,
}: OperationSheetProps) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={operation ? 'Editar operación' : investment ? titles[kind] : 'Nueva operación'}
      description={
        operation || investment ? investment?.name : 'Apunta una compra, una venta o un dividendo.'
      }
    >
      <OperationForm
        investment={investment}
        kind={operation?.kind ?? kind}
        operation={operation}
        onDone={() => {
          onOpenChange(false)
        }}
      />
    </Sheet>
  )
}

function OperationForm({
  investment,
  kind,
  operation,
  onDone,
}: {
  investment: Investment | null
  kind: OperationKind
  operation: InvestmentOperation | null
  onDone: () => void
}) {
  const investments = useFinanceStore((s) => s.investments)
  const operations = useFinanceStore((s) => s.operations)
  const addInvestment = useFinanceStore((s) => s.addInvestment)
  const addOperation = useFinanceStore((s) => s.addOperation)
  const updateOperation = useFinanceStore((s) => s.updateOperation)
  const deleteOperation = useFinanceStore((s) => s.deleteOperation)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const fixed = investment ?? null

  const isTrade = operation ? operation.kind !== 'dividend' : true
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<z.input<typeof schema>, unknown, Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      investmentId: fixed?.id ?? (investments.length === 0 ? NEW : ''),
      name: '',
      symbol: '',
      type: 'etf',
      kind,
      quantity: operation && isTrade ? quantityToInput(operation.quantity) : '',
      price:
        operation && isTrade && operation.quantity > 0
          ? centsToInput(Math.round(operation.amount / operation.quantity))
          : '',
      amount: operation && !isTrade ? centsToInput(operation.amount) : '',
      fee: operation && operation.fee > 0 ? centsToInput(operation.fee) : '',
      date: operation?.date ?? today(),
      affectsBalance: operation?.affectsBalance ?? true,
    },
  })

  const values = useWatch({ control })
  const currentKind = values.kind ?? 'buy'
  const isNew = values.investmentId === NEW
  const qty = parseQuantity(values.quantity ?? '')
  const price = parseMoney(values.price ?? '')
  const fee = parseMoney(values.fee ?? '') ?? 0
  const gross = qty !== null && price !== null ? Math.round(qty * price) : null

  const held =
    values.investmentId && values.investmentId !== NEW
      ? (() => {
          const inv = investments.find((i) => i.id === values.investmentId)
          return inv
            ? getPosition(
                inv,
                operations.filter((o) => o.id !== operation?.id),
              ).quantity
            : 0
        })()
      : 0

  const submit = (v: Values) => {
    const quantity = v.kind === 'dividend' ? 0 : (parseQuantity(v.quantity) ?? 0)
    if (v.kind === 'sell' && quantity > held) {
      setError('quantity', {
        message: held > 0 ? `Solo tienes ${formatQuantity(held)}` : 'Aún no tienes participaciones',
      })
      return
    }
    const amount =
      v.kind === 'dividend'
        ? (parseMoney(v.amount) ?? 0)
        : Math.round(quantity * (parseMoney(v.price) ?? 0))
    const investmentId =
      v.investmentId === NEW
        ? addInvestment({ name: v.name, symbol: v.symbol.toUpperCase(), type: v.type })
        : v.investmentId
    const input = {
      investmentId,
      kind: v.kind,
      date: v.date,
      quantity,
      amount,
      fee: parseMoney(v.fee) ?? 0,
      affectsBalance: v.affectsBalance,
      note: operation?.note ?? '',
    }
    if (operation) {
      updateOperation(operation.id, input)
      toast('Operación actualizada')
    } else {
      addOperation(input)
      toast(
        v.kind === 'buy'
          ? 'Compra apuntada'
          : v.kind === 'sell'
            ? 'Venta apuntada'
            : 'Dividendo apuntado',
      )
    }
    onDone()
  }

  const total =
    currentKind === 'dividend'
      ? null
      : gross === null
        ? null
        : currentKind === 'buy'
          ? gross + fee
          : gross - fee

  return (
    <form noValidate className="space-y-5" onSubmit={(e) => void handleSubmit(submit)(e)}>
      {!fixed && !operation && (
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

      {isNew && !operation && (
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

      {!operation && (
        <Controller
          control={control}
          name="kind"
          render={({ field }) => (
            <SegmentedControl<OperationKind>
              label="Operación"
              value={field.value}
              onChange={field.onChange}
              options={[
                { value: 'buy', label: 'Compra' },
                { value: 'sell', label: 'Venta' },
                { value: 'dividend', label: 'Dividendo' },
              ]}
            />
          )}
        />
      )}

      {currentKind === 'dividend' ? (
        <Field
          label="Importe cobrado"
          error={errors.amount?.message}
          hint="Lo que te llegó a la cuenta."
        >
          {(props) => <DecimalInput placeholder="0,00 €" {...props} {...register('amount')} />}
        </Field>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Participaciones"
            error={errors.quantity?.message}
            hint={currentKind === 'sell' && held > 0 ? `Tienes ${formatQuantity(held)}` : undefined}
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

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-3">
        <Field label="Comisión (opcional)" error={errors.fee?.message}>
          {(props) => <DecimalInput placeholder="0,00 €" {...props} {...register('fee')} />}
        </Field>
        <Field label="Fecha" error={errors.date?.message}>
          {(props) => <Input type="date" max={today()} {...props} {...register('date')} />}
        </Field>
      </div>

      {total !== null && (
        <p className="flex items-baseline justify-between rounded-[16px] bg-fill-2 px-4 py-3 text-[15px]">
          <span className="text-label-2">
            {currentKind === 'buy' ? 'Total pagado' : 'Total recibido'}
          </span>
          <span className="font-semibold tabular">{formatMoney(total)}</span>
        </p>
      )}

      <Controller
        control={control}
        name="affectsBalance"
        render={({ field }) => (
          <div className="flex items-center gap-4 rounded-[18px] bg-surface px-4 py-3.5 shadow-card">
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-medium">
                {currentKind === 'buy' ? 'Restar de mi disponible' : 'Sumar a mi disponible'}
              </p>
              <p className="mt-0.5 text-footnote text-pretty text-label-2">
                {currentKind === 'buy'
                  ? 'Desactívalo si lo pagaste con dinero que no apuntas en Velto.'
                  : 'Desactívalo si el dinero se queda en el bróker.'}
              </p>
            </div>
            <Switch checked={field.value} onChange={field.onChange} label="Afecta al disponible" />
          </div>
        )}
      />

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
          description="Se recalcularán tus participaciones, el precio medio y el disponible."
          confirmLabel="Eliminar"
          onConfirm={() => {
            deleteOperation(operation.id)
            toast('Operación eliminada')
            onDone()
          }}
        />
      )}
    </form>
  )
}
