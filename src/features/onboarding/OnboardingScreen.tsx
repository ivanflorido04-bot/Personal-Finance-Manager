import { zodResolver } from '@hookform/resolvers/zod'
import { PiggyBank, Target, Wallet } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { BrandMark } from '@/components/layout'
import { AmountInput, Button, Field, IconTile, Input, Stagger, StaggerItem } from '@/components/ui'
import { APP_NAME } from '@/lib/brand'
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
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', initialBalance: '' },
  })

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden px-5 py-12">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(60%_60%_at_50%_0%,color-mix(in_oklab,var(--accent)_12%,transparent),transparent)]"
      />
      <Stagger className="relative w-full max-w-md">
        <StaggerItem>
          <div className="mb-8 flex items-center gap-3">
            <BrandMark className="size-12 rounded-[14px] [&_svg]:size-6" />
            <span className="text-[22px] font-semibold tracking-[-0.03em]">{APP_NAME}</span>
          </div>
          <h1 className="text-[36px] leading-[1.05] font-semibold tracking-[-0.04em] text-balance">
            Tu dinero, claro y sencillo
          </h1>
          <p className="mt-3 text-[17px] text-pretty text-label-2">
            Empieza con lo que tienes hoy. Se guardará en tu cuenta y lo verás en todos tus
            dispositivos.
          </p>
        </StaggerItem>

        <StaggerItem>
          <ul className="mt-8 space-y-3">
            {highlights.map(({ icon, color, text }) => (
              <li key={text} className="flex items-center gap-3.5 text-[15px]">
                <IconTile icon={icon} color={color} size="sm" />
                {text}
              </li>
            ))}
          </ul>
        </StaggerItem>

        <StaggerItem>
          <form
            noValidate
            className="mt-10 space-y-5"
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
        </StaggerItem>
      </Stagger>
    </div>
  )
}
