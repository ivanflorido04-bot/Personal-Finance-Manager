import { zodResolver } from '@hookform/resolvers/zod'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'

import {
  AmountInput,
  Button,
  ConfirmSheet,
  Field,
  Input,
  SegmentedControl,
  Sheet,
  toast,
} from '@/components/ui'
import { GoalSelect } from '@/features/goals'
import { CategoryPicker } from '@/features/transactions'
import { centsToInput } from '@/lib/money'
import { amountSchema, optionalDateSchema } from '@/lib/validation'
import { useFinanceStore } from '@/store'
import { type PlannedPurchase } from '@/types/models'

const schema = z.object({
  name: z.string().trim().min(1, 'Ponle un nombre').max(50, 'Máximo 50 caracteres'),
  amount: amountSchema,
  categoryId: z.string().min(1, 'Elige una categoría'),
  priority: z.enum(['need', 'want']),
  date: optionalDateSchema,
  goalId: z.string().transform((v) => (v === '' ? null : v)),
})

interface PlannedSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  purchase?: PlannedPurchase | null
}

export function PlannedSheet({ open, onOpenChange, purchase = null }: PlannedSheetProps) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={purchase ? 'Editar compra' : 'Planificar compra'}
    >
      <PlannedForm
        purchase={purchase}
        onDone={() => {
          onOpenChange(false)
        }}
      />
    </Sheet>
  )
}

function PlannedForm({
  purchase,
  onDone,
}: {
  purchase: PlannedPurchase | null
  onDone: () => void
}) {
  const goals = useFinanceStore((s) => s.goals)
  const addPlanned = useFinanceStore((s) => s.addPlanned)
  const updatePlanned = useFinanceStore((s) => s.updatePlanned)
  const deletePlanned = useFinanceStore((s) => s.deletePlanned)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: purchase?.name ?? '',
      amount: purchase ? centsToInput(purchase.amount) : '',
      categoryId: purchase?.categoryId ?? '',
      priority: purchase?.priority ?? 'want',
      date: purchase?.date ?? '',
      goalId: purchase?.goalId ?? '',
    },
  })

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) =>
        void handleSubmit((values) => {
          if (purchase) updatePlanned(purchase.id, values)
          else addPlanned(values)
          toast(purchase ? 'Cambios guardados' : 'Compra planificada')
          onDone()
        })(e)
      }
    >
      <Field label="¿Qué quieres comprar?" error={errors.name?.message}>
        {(props) => (
          <Input
            placeholder="Ej.: Zapatillas, matrícula, regalo…"
            {...props}
            {...register('name')}
          />
        )}
      </Field>

      <Field label="Precio estimado" error={errors.amount?.message}>
        {(props) => <AmountInput {...props} {...register('amount')} />}
      </Field>

      <Controller
        control={control}
        name="priority"
        render={({ field }) => (
          <SegmentedControl
            label="Prioridad"
            value={field.value}
            onChange={field.onChange}
            options={[
              { value: 'need', label: 'Necesario' },
              { value: 'want', label: 'Capricho' },
            ]}
          />
        )}
      />

      <Field label="Categoría" error={errors.categoryId?.message}>
        {({ id }) => (
          <Controller
            control={control}
            name="categoryId"
            render={({ field }) => (
              <CategoryPicker
                id={id}
                type="expense"
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        )}
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Fecha prevista (opcional)" error={errors.date?.message}>
          {(props) => <Input type="date" {...props} {...register('date')} />}
        </Field>
        <Field
          label="Pagar con un objetivo (opcional)"
          hint={goals.length === 0 ? 'Aún no tienes objetivos' : undefined}
        >
          {(props) => (
            <GoalSelect
              goals={goals}
              emptyLabel="Ninguno"
              disabled={goals.length === 0}
              {...props}
              {...register('goalId')}
            />
          )}
        </Field>
      </div>

      <div className="flex gap-2 pt-1">
        {purchase && (
          <Button
            variant="destructive-tinted"
            size="lg"
            aria-label="Eliminar compra"
            onClick={() => {
              setConfirmDelete(true)
            }}
          >
            <Trash2 />
          </Button>
        )}
        <Button type="submit" size="lg" fullWidth>
          {purchase ? 'Guardar cambios' : 'Añadir a mis planes'}
        </Button>
      </div>

      {purchase && (
        <ConfirmSheet
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title={`¿Eliminar «${purchase.name}»?`}
          description={
            purchase.status === 'done'
              ? 'Se quita de tus planes. El gasto registrado se mantiene en Movimientos.'
              : 'Esta acción no se puede deshacer.'
          }
          confirmLabel="Eliminar"
          onConfirm={() => {
            deletePlanned(purchase.id)
            toast('Compra eliminada')
            onDone()
          }}
        />
      )}
    </form>
  )
}
