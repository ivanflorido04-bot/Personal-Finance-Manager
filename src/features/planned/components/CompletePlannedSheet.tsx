import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'

import { AmountInput, Button, Field, Input, Sheet, toast } from '@/components/ui'
import { today } from '@/lib/dates'
import { parseMoney, centsToInput, formatMoney } from '@/lib/money'
import { amountSchema, dateSchema } from '@/lib/validation'
import { useFinanceStore, useSavedByGoal } from '@/store'
import { type PlannedPurchase } from '@/types/models'

const schema = z.object({ amount: amountSchema, date: dateSchema })

interface CompletePlannedSheetProps {
  purchase: PlannedPurchase | null
  onOpenChange: (open: boolean) => void
}

export function CompletePlannedSheet({ purchase, onOpenChange }: CompletePlannedSheetProps) {
  return (
    <Sheet
      open={purchase !== null}
      onOpenChange={onOpenChange}
      title="Marcar como comprado"
      description="Se añadirá el gasto a tus movimientos."
    >
      {purchase && (
        <CompleteForm
          purchase={purchase}
          onDone={() => {
            onOpenChange(false)
          }}
        />
      )}
    </Sheet>
  )
}

function CompleteForm({ purchase, onDone }: { purchase: PlannedPurchase; onDone: () => void }) {
  const completePlanned = useFinanceStore((s) => s.completePlanned)
  const goal = useFinanceStore((s) => s.goals.find((g) => g.id === purchase.goalId))
  const goalSaved = Math.max(0, useSavedByGoal().get(purchase.goalId ?? '') ?? 0)

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { amount: centsToInput(purchase.amount), date: today() },
  })

  const price = parseMoney(useWatch({ control, name: 'amount' })) ?? 0
  const fromGoal = goal ? Math.min(goalSaved, price) : 0

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) =>
        void handleSubmit((values) => {
          completePlanned(purchase.id, values)
          toast('Compra registrada en movimientos')
          onDone()
        })(e)
      }
    >
      <Field label="Precio final" error={errors.amount?.message}>
        {(props) => <AmountInput {...props} {...register('amount')} />}
      </Field>
      <Field label="Fecha de compra" error={errors.date?.message}>
        {(props) => <Input type="date" {...props} {...register('date')} />}
      </Field>
      {goal && fromGoal > 0 && (
        <p className="rounded-[16px] bg-accent/8 px-4 py-3 text-[14px] text-pretty text-label shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--accent)_18%,transparent)]">
          Se usarán <strong>{formatMoney(fromGoal)}</strong> de «{goal.name}»
          {price > fromGoal && <> y {formatMoney(price - fromGoal)} de tu disponible</>}.
        </p>
      )}
      <Button type="submit" size="lg" fullWidth>
        Confirmar compra
      </Button>
    </form>
  )
}
