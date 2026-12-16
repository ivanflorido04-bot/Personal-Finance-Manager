import { zodResolver } from '@hookform/resolvers/zod'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'

import {
  AmountInput,
  Button,
  ConfirmSheet,
  Field,
  Input,
  SegmentedControl,
  Sheet,
  Switch,
  toast,
} from '@/components/ui'
import { CategoryPicker } from '@/features/transactions'
import { formatDayHeading, today } from '@/lib/dates'
import { centsToInput } from '@/lib/money'
import { nextCharge, ruleSentence } from '@/lib/recurring'
import { amountSchema, dateSchema } from '@/lib/validation'
import { useFinanceStore } from '@/store'
import { type RecurringExpense, type RecurringFrequency } from '@/types/models'

const schema = z.object({
  name: z.string().trim().min(1, 'Ponle un nombre').max(60, 'Máximo 60 caracteres'),
  amount: amountSchema,
  categoryId: z.string().min(1, 'Elige una categoría'),
  frequency: z.enum(['weekly', 'monthly', 'yearly']),
  anchorDate: dateSchema.refine((d) => d >= today(), 'Elige hoy o una fecha futura'),
  reminderDays: z.enum(['0', '1', '3']),
  autoAdd: z.boolean(),
})

interface RecurringSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  recurring?: RecurringExpense | null
  onDeleted?: () => void
}

export function RecurringSheet({
  open,
  onOpenChange,
  recurring = null,
  onDeleted,
}: RecurringSheetProps) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={recurring ? 'Editar gasto recurrente' : 'Nuevo gasto recurrente'}
      description={recurring ? undefined : 'Se apuntará solo cada vez que toque.'}
    >
      <RecurringForm
        recurring={recurring}
        onDone={() => {
          onOpenChange(false)
        }}
        onDeleted={() => {
          onOpenChange(false)
          onDeleted?.()
        }}
      />
    </Sheet>
  )
}

function RecurringForm({
  recurring,
  onDone,
  onDeleted,
}: {
  recurring: RecurringExpense | null
  onDone: () => void
  onDeleted: () => void
}) {
  const addRecurring = useFinanceStore((s) => s.addRecurring)
  const updateRecurring = useFinanceStore((s) => s.updateRecurring)
  const deleteRecurring = useFinanceStore((s) => s.deleteRecurring)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: recurring?.name ?? '',
      amount: recurring ? centsToInput(recurring.amount) : '',
      categoryId: recurring?.categoryId ?? '',
      frequency: recurring?.frequency ?? 'monthly',
      // Al editar se muestra el próximo cobro: cambiarlo reprograma desde esa fecha.
      anchorDate: recurring ? (nextCharge(recurring, today()) ?? today()) : today(),
      reminderDays: String(recurring?.reminderDays ?? 1) as '0' | '1' | '3',
      autoAdd: recurring?.autoAdd ?? true,
    },
  })

  const frequency = useWatch({ control, name: 'frequency' })
  const anchorDate = useWatch({ control, name: 'anchorDate' })
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(anchorDate)

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) =>
        void handleSubmit((values) => {
          const input = {
            ...values,
            reminderDays: Number(values.reminderDays) as 0 | 1 | 3,
          }
          if (recurring) {
            const unchangedDate = input.anchorDate === nextCharge(recurring, today())
            updateRecurring(recurring.id, {
              ...input,
              // Si no se ha tocado la fecha, se conserva el calendario original.
              anchorDate:
                unchangedDate && input.frequency === recurring.frequency
                  ? recurring.anchorDate
                  : input.anchorDate,
            })
            toast('Gasto recurrente actualizado')
          } else {
            addRecurring(input)
            toast('Gasto recurrente añadido')
          }
          onDone()
        })(e)
      }
    >
      <Field label="Nombre" error={errors.name?.message}>
        {(props) => (
          <Input placeholder="Ej.: Spotify, abono, gimnasio…" {...props} {...register('name')} />
        )}
      </Field>

      <Field label="Importe" error={errors.amount?.message}>
        {(props) => <AmountInput {...props} {...register('amount')} />}
      </Field>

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

      <div>
        <p className="mb-1.5 px-1 text-footnote font-medium text-label-2">Se repite</p>
        <Controller
          control={control}
          name="frequency"
          render={({ field }) => (
            <SegmentedControl<RecurringFrequency>
              label="Se repite"
              value={field.value}
              onChange={field.onChange}
              options={[
                { value: 'weekly', label: 'Cada semana' },
                { value: 'monthly', label: 'Cada mes' },
                { value: 'yearly', label: 'Cada año' },
              ]}
            />
          )}
        />
      </div>

      <Field
        label="Próximo cobro"
        error={errors.anchorDate?.message}
        hint={
          validDate
            ? `${formatDayHeading(anchorDate)}. Se repetirá ${ruleSentence({ frequency, anchorDate })}.`
            : undefined
        }
      >
        {(props) => <Input type="date" min={today()} {...props} {...register('anchorDate')} />}
      </Field>

      <div>
        <p className="mb-1.5 px-1 text-footnote font-medium text-label-2">Avisarme</p>
        <Controller
          control={control}
          name="reminderDays"
          render={({ field }) => (
            <SegmentedControl<'0' | '1' | '3'>
              label="Avisarme"
              value={field.value}
              onChange={field.onChange}
              options={[
                { value: '0', label: 'No' },
                { value: '1', label: '1 día antes' },
                { value: '3', label: '3 días antes' },
              ]}
            />
          )}
        />
      </div>

      <Controller
        control={control}
        name="autoAdd"
        render={({ field }) => (
          <div className="flex items-center gap-4 rounded-[18px] bg-surface px-4 py-3.5 shadow-card">
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-medium">Apuntarlo automáticamente</p>
              <p className="mt-0.5 text-footnote text-pretty text-label-2">
                Se añade como gasto el día del cobro. Si lo desactivas, te preguntaremos antes para
                que confirmes el importe.
              </p>
            </div>
            <Switch
              checked={field.value}
              onChange={field.onChange}
              label="Apuntarlo automáticamente"
            />
          </div>
        )}
      />

      <div className="flex gap-2 pt-1">
        {recurring && (
          <Button
            variant="destructive-tinted"
            size="lg"
            aria-label="Eliminar gasto recurrente"
            onClick={() => {
              setConfirmDelete(true)
            }}
          >
            <Trash2 />
          </Button>
        )}
        <Button type="submit" size="lg" fullWidth>
          {recurring ? 'Guardar cambios' : 'Guardar gasto recurrente'}
        </Button>
      </div>

      {recurring && (
        <ConfirmSheet
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title={`¿Eliminar «${recurring.name}»?`}
          description="Dejará de apuntarse. Los cobros ya apuntados se quedan en Movimientos."
          confirmLabel="Eliminar"
          onConfirm={() => {
            deleteRecurring(recurring.id)
            onDeleted()
          }}
        />
      )}
    </form>
  )
}
