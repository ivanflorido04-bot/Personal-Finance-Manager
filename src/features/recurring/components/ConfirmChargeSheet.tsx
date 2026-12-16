import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { AmountInput, Button, Field, Sheet, toast } from '@/components/ui'
import { formatDayHeading } from '@/lib/dates'
import { centsToInput, formatMoney } from '@/lib/money'
import { amountSchema } from '@/lib/validation'
import { useFinanceStore } from '@/store'
import { type RecurringExpense } from '@/types/models'

export interface PendingCharge {
  recurring: RecurringExpense
  date: string
}

const schema = z.object({ amount: amountSchema })

/** Confirma un cobro de un gasto que no se apunta solo (p. ej. la luz, que varía). */
export function ConfirmChargeSheet({
  charge,
  onOpenChange,
}: {
  charge: PendingCharge | null
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Sheet
      open={charge !== null}
      onOpenChange={onOpenChange}
      title={charge ? `Cobro de ${charge.recurring.name}` : 'Cobro'}
      description={
        charge ? `${formatDayHeading(charge.date)}. Ajusta el importe si ha cambiado.` : undefined
      }
    >
      {charge && (
        <ConfirmForm
          charge={charge}
          onDone={() => {
            onOpenChange(false)
          }}
        />
      )}
    </Sheet>
  )
}

function ConfirmForm({ charge, onDone }: { charge: PendingCharge; onDone: () => void }) {
  const confirmCharge = useFinanceStore((s) => s.confirmCharge)
  const skipCharge = useFinanceStore((s) => s.skipCharge)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { amount: centsToInput(charge.recurring.amount) },
  })

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) =>
        void handleSubmit(({ amount }) => {
          confirmCharge(charge.recurring.id, charge.date, amount)
          toast(`${charge.recurring.name} apuntado · −${formatMoney(amount)}`)
          onDone()
        })(e)
      }
    >
      <Field label="Importe" error={errors.amount?.message}>
        {(props) => <AmountInput {...props} {...register('amount')} />}
      </Field>
      <div className="flex flex-col gap-2">
        <Button type="submit" size="lg" fullWidth>
          Apuntar gasto
        </Button>
        <Button
          variant="secondary"
          size="lg"
          fullWidth
          onClick={() => {
            skipCharge(charge.recurring.id, charge.date)
            toast('Cobro omitido')
            onDone()
          }}
        >
          Este mes no se ha cobrado
        </Button>
      </div>
    </form>
  )
}
