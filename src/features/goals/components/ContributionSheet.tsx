import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'

import { AmountInput, Button, Field, Input, Money, Sheet, toast } from '@/components/ui'
import { today } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { amountSchema, dateSchema } from '@/lib/validation'
import { useBalances, useFinanceStore, useSavedByGoal } from '@/store'

import { GoalSelect } from './GoalSelect'

export type ContributionMode = 'deposit' | 'withdraw'

interface ContributionSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: ContributionMode
  /** Si no se pasa, el usuario elige el objetivo en el formulario. */
  goalId?: string | null
}

export function ContributionSheet({
  open,
  onOpenChange,
  mode,
  goalId = null,
}: ContributionSheetProps) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={mode === 'deposit' ? 'Apartar dinero' : 'Retirar dinero'}
      description={
        mode === 'deposit'
          ? 'Se resta de tu disponible y se guarda en el objetivo.'
          : 'Sale del objetivo y vuelve a tu disponible.'
      }
    >
      <ContributionForm
        mode={mode}
        goalId={goalId}
        onDone={() => {
          onOpenChange(false)
        }}
      />
    </Sheet>
  )
}

function ContributionForm({
  mode,
  goalId,
  onDone,
}: {
  mode: ContributionMode
  goalId: string | null
  onDone: () => void
}) {
  const goals = useFinanceStore((s) => s.goals)
  const addContribution = useFinanceStore((s) => s.addContribution)
  const { available } = useBalances()
  const savedByGoal = useSavedByGoal()

  const schema = z
    .object({
      goalId: z.string().min(1, 'Elige un objetivo'),
      amount: amountSchema,
      date: dateSchema,
    })
    .superRefine((values, ctx) => {
      if (mode === 'deposit' && values.amount > available) {
        ctx.addIssue({
          code: 'custom',
          path: ['amount'],
          message: 'No tienes tanto dinero disponible',
        })
      }
      const saved = savedByGoal.get(values.goalId) ?? 0
      if (mode === 'withdraw' && values.amount > saved) {
        ctx.addIssue({
          code: 'custom',
          path: ['amount'],
          message: 'El objetivo no tiene tanto dinero',
        })
      }
    })

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { goalId: goalId ?? goals[0]?.id ?? '', amount: '', date: today() },
  })

  const selectedSaved = savedByGoal.get(useWatch({ control, name: 'goalId' })) ?? 0

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) =>
        void handleSubmit((values) => {
          addContribution(
            values.goalId,
            mode === 'deposit' ? values.amount : -values.amount,
            values.date,
          )
          toast(
            mode === 'deposit'
              ? `${formatMoney(values.amount)} apartados`
              : `${formatMoney(values.amount)} retirados`,
          )
          onDone()
        })(e)
      }
    >
      {!goalId && (
        <Field label="Objetivo" error={errors.goalId?.message}>
          {(props) => <GoalSelect goals={goals} {...props} {...register('goalId')} />}
        </Field>
      )}

      <Field label="Importe" error={errors.amount?.message} hint={undefined}>
        {(props) => <AmountInput {...props} {...register('amount')} />}
      </Field>

      <p className="-mt-2 px-1 text-[13px] text-label-2">
        {mode === 'deposit' ? (
          <>
            Disponible: <Money cents={available} />
          </>
        ) : (
          <>
            En el objetivo: <Money cents={selectedSaved} />
          </>
        )}
      </p>

      <Field label="Fecha" error={errors.date?.message}>
        {(props) => <Input type="date" {...props} {...register('date')} />}
      </Field>

      <Button type="submit" size="lg" fullWidth>
        {mode === 'deposit' ? 'Apartar' : 'Retirar'}
      </Button>
    </form>
  )
}
