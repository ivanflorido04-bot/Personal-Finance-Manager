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
  toast,
} from '@/components/ui'
import { formatDayHeading, today } from '@/lib/dates'
import { centsToInput } from '@/lib/money'
import { nextContribution } from '@/lib/portfolio'
import { ruleSentence } from '@/lib/recurring'
import { amountSchema, dateSchema } from '@/lib/validation'
import { useFinanceStore } from '@/store'
import { type Investment, type InvestmentPlan, type RecurringFrequency } from '@/types/models'

const schema = z.object({
  amount: amountSchema,
  frequency: z.enum(['weekly', 'monthly', 'yearly']),
  anchorDate: dateSchema.refine((d) => d >= today(), 'Elige hoy o una fecha futura'),
})

interface PlanSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  investment: Investment
  plan?: InvestmentPlan | null
}

/** Aportación periódica: cuánto invertir y cada cuánto, con aviso para apuntarla. */
export function PlanSheet({ open, onOpenChange, investment, plan = null }: PlanSheetProps) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={plan ? 'Editar aportación periódica' : 'Aportación periódica'}
      description={`Te avisaremos cada vez que toque invertir en ${investment.symbol || investment.name}.`}
    >
      <PlanForm
        investment={investment}
        plan={plan}
        onDone={() => {
          onOpenChange(false)
        }}
      />
    </Sheet>
  )
}

function PlanForm({
  investment,
  plan,
  onDone,
}: {
  investment: Investment
  plan: InvestmentPlan | null
  onDone: () => void
}) {
  const addPlan = useFinanceStore((s) => s.addPlan)
  const updatePlan = useFinanceStore((s) => s.updatePlan)
  const deletePlan = useFinanceStore((s) => s.deletePlan)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const next = plan ? nextContribution(plan, today()) : null
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      amount: plan ? centsToInput(plan.amount) : '',
      frequency: plan?.frequency ?? 'monthly',
      anchorDate: next ?? today(),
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
        void handleSubmit((v) => {
          if (plan) {
            // Si no se ha tocado la fecha, se conserva el calendario original.
            const keep = v.anchorDate === next && v.frequency === plan.frequency
            updatePlan(plan.id, {
              ...v,
              investmentId: investment.id,
              anchorDate: keep ? plan.anchorDate : v.anchorDate,
            })
            toast('Aportación actualizada')
          } else {
            addPlan({ ...v, investmentId: investment.id })
            toast('Aportación periódica creada')
          }
          onDone()
        })(e)
      }
    >
      <Field label="Importe" error={errors.amount?.message}>
        {(props) => <AmountInput {...props} {...register('amount')} />}
      </Field>
      <div>
        <p className="mb-1.5 px-1 text-footnote font-medium text-label-2">Cada</p>
        <Controller
          control={control}
          name="frequency"
          render={({ field }) => (
            <SegmentedControl<RecurringFrequency>
              label="Frecuencia"
              value={field.value}
              onChange={field.onChange}
              options={[
                { value: 'weekly', label: 'Semana' },
                { value: 'monthly', label: 'Mes' },
                { value: 'yearly', label: 'Año' },
              ]}
            />
          )}
        />
      </div>
      <Field
        label="Próxima aportación"
        error={errors.anchorDate?.message}
        hint={
          validDate
            ? `${formatDayHeading(anchorDate)}. Se repetirá ${ruleSentence({ frequency, anchorDate })}.`
            : undefined
        }
      >
        {(props) => <Input type="date" min={today()} {...props} {...register('anchorDate')} />}
      </Field>
      <p className="px-1 text-footnote text-pretty text-label-2">
        Velto no compra nada por ti: el día que toque te pedirá apuntar la compra con el precio
        real.
      </p>
      <div className="flex gap-2 pt-1">
        {plan && (
          <Button
            variant="destructive-tinted"
            size="lg"
            aria-label="Eliminar aportación"
            onClick={() => {
              setConfirmDelete(true)
            }}
          >
            <Trash2 />
          </Button>
        )}
        <Button type="submit" size="lg" fullWidth>
          {plan ? 'Guardar cambios' : 'Crear aportación'}
        </Button>
      </div>
      {plan && (
        <ConfirmSheet
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title="¿Eliminar la aportación periódica?"
          description="Dejaremos de avisarte. Las compras ya apuntadas se quedan."
          confirmLabel="Eliminar"
          onConfirm={() => {
            deletePlan(plan.id)
            toast('Aportación eliminada')
            onDone()
          }}
        />
      )}
    </form>
  )
}
