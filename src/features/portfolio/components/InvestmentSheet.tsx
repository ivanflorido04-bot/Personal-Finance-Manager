import { zodResolver } from '@hookform/resolvers/zod'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'

import {
  Button,
  ConfirmSheet,
  Field,
  Input,
  SegmentedControl,
  Sheet,
  Textarea,
  toast,
} from '@/components/ui'
import { ASSET_LABEL, ASSET_TYPES } from '@/lib/portfolio'
import { useFinanceStore } from '@/store'
import { type AssetType, type Investment } from '@/types/models'

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${String(max)} caracteres`)

const schema = z.object({
  name: z.string().trim().min(1, 'Ponle un nombre').max(60, 'Máximo 60 caracteres'),
  symbol: text(16),
  type: z.enum(['etf', 'stock', 'fund', 'crypto']),
  isin: z
    .string()
    .trim()
    .toUpperCase()
    .refine(
      (v) => v === '' || /^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(v),
      'ISIN no válido (12 caracteres)',
    ),
  broker: text(40),
  exchange: text(40),
  sector: text(40),
  country: text(40),
  notes: text(1000),
  targetShare: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === '') return null
      const n = Number(v.replace(',', '.'))
      if (!Number.isFinite(n) || n < 0 || n > 100) {
        ctx.addIssue({ code: 'custom', message: 'Entre 0 y 100' })
        return z.NEVER
      }
      return n === 0 ? null : Math.round(n * 100) / 100
    }),
})

interface InvestmentSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  investment: Investment
  onDeleted: () => void
}

/** Edita la inversión y su ficha (ISIN, bróker, bolsa, sector, país, objetivo y notas). */
export function InvestmentSheet({
  open,
  onOpenChange,
  investment,
  onDeleted,
}: InvestmentSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Editar inversión">
      <InvestmentForm
        investment={investment}
        onDone={() => {
          onOpenChange(false)
        }}
        onDeleted={() => {
          onOpenChange(false)
          onDeleted()
        }}
      />
    </Sheet>
  )
}

function InvestmentForm({
  investment,
  onDone,
  onDeleted,
}: {
  investment: Investment
  onDone: () => void
  onDeleted: () => void
}) {
  const updateInvestment = useFinanceStore((s) => s.updateInvestment)
  const deleteInvestment = useFinanceStore((s) => s.deleteInvestment)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: investment.name,
      symbol: investment.symbol,
      type: investment.type,
      isin: investment.isin,
      broker: investment.broker,
      exchange: investment.exchange,
      sector: investment.sector,
      country: investment.country,
      notes: investment.notes,
      targetShare:
        investment.targetShare === null ? '' : String(investment.targetShare).replace('.', ','),
    },
  })
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) =>
        void handleSubmit((v) => {
          updateInvestment(investment.id, { ...v, symbol: v.symbol.toUpperCase() })
          toast('Inversión actualizada')
          onDone()
        })(e)
      }
    >
      <Field label="Nombre" error={errors.name?.message}>
        {(props) => <Input {...props} {...register('name')} />}
      </Field>
      <Field label="Ticker (opcional)" error={errors.symbol?.message}>
        {(props) => <Input autoCapitalize="characters" {...props} {...register('symbol')} />}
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

      <p className="px-1 pt-2 text-headline font-semibold">Ficha</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label="ISIN" error={errors.isin?.message}>
          {(props) => (
            <Input
              autoCapitalize="characters"
              placeholder="ES0113900J37"
              {...props}
              {...register('isin')}
            />
          )}
        </Field>
        <Field label="Bróker" error={errors.broker?.message}>
          {(props) => <Input placeholder="Ej.: MyInvestor" {...props} {...register('broker')} />}
        </Field>
        <Field label="Bolsa" error={errors.exchange?.message}>
          {(props) => <Input placeholder="Ej.: BME, Xetra" {...props} {...register('exchange')} />}
        </Field>
        <Field label="Sector" error={errors.sector?.message}>
          {(props) => <Input placeholder="Ej.: Banca" {...props} {...register('sector')} />}
        </Field>
        <Field label="País" error={errors.country?.message}>
          {(props) => <Input placeholder="Ej.: España" {...props} {...register('country')} />}
        </Field>
        <Field
          label="Objetivo (%)"
          error={errors.targetShare?.message}
          hint="Peso ideal en tu cartera"
        >
          {(props) => (
            <Input
              inputMode="decimal"
              placeholder="Ej.: 20"
              {...props}
              {...register('targetShare')}
            />
          )}
        </Field>
      </div>
      <Field label="Notas" error={errors.notes?.message}>
        {(props) => (
          <Textarea
            placeholder="Por qué invertiste, tu plan, cuándo revisarla…"
            {...props}
            {...register('notes')}
          />
        )}
      </Field>

      <div className="flex gap-2 pt-1">
        <Button
          variant="destructive-tinted"
          size="lg"
          aria-label="Eliminar inversión"
          onClick={() => {
            setConfirmDelete(true)
          }}
        >
          <Trash2 />
        </Button>
        <Button type="submit" size="lg" fullWidth>
          Guardar cambios
        </Button>
      </div>
      <ConfirmSheet
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`¿Eliminar «${investment.name}»?`}
        description="Se borrarán también sus operaciones, precios y aportaciones, y tu disponible se recalculará."
        confirmLabel="Eliminar"
        onConfirm={() => {
          deleteInvestment(investment.id)
          toast('Inversión eliminada')
          onDeleted()
        }}
      />
    </form>
  )
}
