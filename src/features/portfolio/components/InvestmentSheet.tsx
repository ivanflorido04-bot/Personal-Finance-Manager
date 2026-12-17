import { zodResolver } from '@hookform/resolvers/zod'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'

import { Button, ConfirmSheet, Field, Input, SegmentedControl, Sheet, toast } from '@/components/ui'
import { ASSET_LABEL, ASSET_TYPES } from '@/lib/portfolio'
import { useFinanceStore } from '@/store'
import { type AssetType, type Investment } from '@/types/models'

const schema = z.object({
  name: z.string().trim().min(1, 'Ponle un nombre').max(60, 'Máximo 60 caracteres'),
  symbol: z.string().trim().max(16, 'Máximo 16 caracteres'),
  type: z.enum(['etf', 'stock', 'fund', 'crypto']),
})

interface InvestmentSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  investment: Investment
  onDeleted: () => void
}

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
    defaultValues: { name: investment.name, symbol: investment.symbol, type: investment.type },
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
        description="Se borrarán también todas sus operaciones, y tu disponible se recalculará."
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
