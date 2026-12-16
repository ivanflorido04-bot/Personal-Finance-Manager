import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { Button, Field, StaggerItem, toast } from '@/components/ui'
import { supabase } from '@/lib/supabase'

import { authErrorMessage } from '../authErrors'
import { finishRecovery } from '../useAuthStore'
import { AuthShell } from './AuthShell'
import { FormError } from './FormError'
import { PasswordInput } from './PasswordInput'

const schema = z
  .object({
    password: z.string().min(8, 'Mínimo 8 caracteres'),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    path: ['confirm'],
    error: 'Las contraseñas no coinciden',
  })

/** Se abre desde el enlace del correo de recuperación. */
export function ResetPasswordScreen() {
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { password: '', confirm: '' },
  })

  return (
    <AuthShell
      title="Nueva contraseña"
      subtitle="Elige una contraseña que no uses en otros sitios."
    >
      <StaggerItem>
        <form
          noValidate
          className="mt-8 space-y-5"
          onSubmit={(e) =>
            void handleSubmit(async ({ password }) => {
              setError(null)
              const { error: updateError } = await supabase.auth.updateUser({ password })
              if (updateError) {
                setError(authErrorMessage(updateError))
                return
              }
              toast('Contraseña actualizada')
              finishRecovery()
            })(e)
          }
        >
          <Field label="Nueva contraseña" error={errors.password?.message}>
            {(props) => (
              <PasswordInput
                autoComplete="new-password"
                placeholder="Mínimo 8 caracteres"
                {...props}
                {...register('password')}
              />
            )}
          </Field>
          <Field label="Repite la contraseña" error={errors.confirm?.message}>
            {(props) => (
              <PasswordInput autoComplete="new-password" {...props} {...register('confirm')} />
            )}
          </Field>
          <FormError message={error} />
          <Button type="submit" size="lg" fullWidth disabled={isSubmitting}>
            {isSubmitting ? 'Guardando…' : 'Guardar contraseña'}
          </Button>
        </form>
      </StaggerItem>
    </AuthShell>
  )
}
