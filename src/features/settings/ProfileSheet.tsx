import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { Button, Field, Input, Sheet, toast } from '@/components/ui'
import { useFinanceStore } from '@/store'

const schema = z.object({
  name: z.string().trim().min(1, 'Escribe tu nombre').max(30, 'Máximo 30 caracteres'),
})

export function ProfileSheet({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Tu nombre">
      <ProfileForm
        onDone={() => {
          onOpenChange(false)
        }}
      />
    </Sheet>
  )
}

function ProfileForm({ onDone }: { onDone: () => void }) {
  const name = useFinanceStore((s) => s.profile?.name ?? '')
  const updateProfile = useFinanceStore((s) => s.updateProfile)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name },
  })
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) =>
        void handleSubmit((values) => {
          updateProfile(values)
          toast('Nombre actualizado')
          onDone()
        })(e)
      }
    >
      <Field label="Nombre" error={errors.name?.message}>
        {(props) => <Input {...props} {...register('name')} />}
      </Field>
      <Button type="submit" size="lg" fullWidth>
        Guardar
      </Button>
    </form>
  )
}
