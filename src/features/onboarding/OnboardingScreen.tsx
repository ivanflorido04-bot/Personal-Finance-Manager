import { zodResolver } from '@hookform/resolvers/zod'
import { PiggyBank, Target, Wallet } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { AmountInput, Button, Field, IconTile, Input } from '@/components/ui'
import { parseMoney } from '@/lib/money'
import { useFinanceStore } from '@/store'

const schema = z.object({
  name: z.string().trim().min(1, '¿Cómo te llamas?').max(30, 'Máximo 30 caracteres'),
  initialBalance: z.string().transform((value, ctx) => {
    if (value.trim() === '') return 0
    const cents = parseMoney(value)
    if (cents === null) {
      ctx.addIssue({
        code: 'custom',
        message: 'Introduce un importe válido, por ejemplo 250 o 250,50',
      })
      return z.NEVER
    }
    return cents
  }),
})

const highlights = [
  { icon: Wallet, color: 'accent', text: 'Sabe en todo momento cuánto dinero tienes disponible' },
  { icon: Target, color: 'green', text: 'Ahorra para tus objetivos y mira cómo avanzan' },
  { icon: PiggyBank, color: 'orange', text: 'Planifica tus compras antes de hacerlas' },
] as const

/** Primera pantalla: solo pide el nombre y el dinero que tienes hoy. */
export function OnboardingScreen() {
  const completeOnboarding = useFinanceStore((s) => s.completeOnboarding)
  const reduceMotion = useReducedMotion()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', initialBalance: '' },
  })

  return (
    <div className="flex min-h-dvh items-center justify-center px-5 py-10">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.32, 0.72, 0, 1] }}
        className="w-full max-w-md"
      >
        <span className="mb-6 flex size-16 items-center justify-center rounded-[18px] bg-linear-to-br from-accent to-indigo text-white shadow-lg shadow-accent/25">
          <Wallet className="size-8" strokeWidth={1.9} />
        </span>
        <h1 className="text-[34px] leading-tight font-bold tracking-[-0.025em]">
          Tu dinero, claro y sencillo
        </h1>
        <p className="mt-2 text-[17px] text-label-2">
          Empieza con lo que tienes hoy. Todo se guarda solo en este dispositivo.
        </p>

        <ul className="mt-7 space-y-3.5">
          {highlights.map(({ icon, color, text }) => (
            <li key={text} className="flex items-center gap-3.5 text-[15px]">
              <IconTile icon={icon} color={color} size="sm" />
              {text}
            </li>
          ))}
        </ul>

        <form
          noValidate
          className="mt-9 space-y-5"
          onSubmit={(e) =>
            void handleSubmit((values) => {
              completeOnboarding(values)
            })(e)
          }
        >
          <Field label="Tu nombre" error={errors.name?.message}>
            {(props) => (
              <Input
                autoComplete="given-name"
                placeholder="Nombre"
                {...props}
                {...register('name')}
              />
            )}
          </Field>
          <Field
            label="¿Cuánto dinero tienes ahora?"
            error={errors.initialBalance?.message}
            hint="Suma lo que tengas en la cuenta y en efectivo. Puedes dejarlo en 0."
          >
            {(props) => <AmountInput {...props} {...register('initialBalance')} />}
          </Field>
          <Button type="submit" size="lg" fullWidth>
            Empezar
          </Button>
        </form>
      </motion.div>
    </div>
  )
}
