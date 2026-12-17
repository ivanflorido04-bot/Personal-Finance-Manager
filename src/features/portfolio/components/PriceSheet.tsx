import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { AmountInput, Button, Field, Sheet, toast } from '@/components/ui'
import { centsToInput } from '@/lib/money'
import { amountSchema } from '@/lib/validation'
import { useFinanceStore } from '@/store'
import { type Investment } from '@/types/models'

const schema = z.object({ price: amountSchema })

interface PriceSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  investment: Investment
}

/** Precio actual a mano (hasta conectar los datos de bolsa, y siempre para los fondos). */
export function PriceSheet({ open, onOpenChange, investment }: PriceSheetProps) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Actualizar precio"
      description={`Precio actual de una participación de ${investment.name}.`}
    >
      <PriceForm
        investment={investment}
        onDone={() => {
          onOpenChange(false)
        }}
      />
    </Sheet>
  )
}

function PriceForm({ investment, onDone }: { investment: Investment; onDone: () => void }) {
  const setInvestmentPrice = useFinanceStore((s) => s.setInvestmentPrice)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { price: investment.price === null ? '' : centsToInput(investment.price) },
  })
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) =>
        void handleSubmit(({ price }) => {
          setInvestmentPrice(investment.id, price)
          toast('Precio actualizado')
          onDone()
        })(e)
      }
    >
      <Field label="Precio por participación" error={errors.price?.message}>
        {(props) => <AmountInput {...props} {...register('price')} />}
      </Field>
      <Button type="submit" size="lg" fullWidth>
        Guardar precio
      </Button>
    </form>
  )
}
