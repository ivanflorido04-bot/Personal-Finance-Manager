import { zodResolver } from '@hookform/resolvers/zod'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'

import { Button, ConfirmSheet, Field, Input, Sheet } from '@/components/ui'
import { cn } from '@/lib/cn'
import { tintStyle } from '@/lib/tint'
import { centsToInput, formatMoney } from '@/lib/money'
import { optionalAmountSchema, optionalDateSchema } from '@/lib/validation'
import { useFinanceStore, useSavedByGoal } from '@/store'
import { type ColorKey, type Goal } from '@/types/models'

import { goalColors, goalIcons } from '../appearance'

const schema = z.object({
  name: z.string().trim().min(1, 'Ponle un nombre').max(40, 'Máximo 40 caracteres'),
  target: optionalAmountSchema,
  deadline: optionalDateSchema,
  icon: z.string(),
  color: z.custom<ColorKey>(),
})

interface GoalSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  goal?: Goal | null
  onCreated?: (id: string) => void
  onDeleted?: () => void
}

export function GoalSheet({
  open,
  onOpenChange,
  goal = null,
  onCreated,
  onDeleted,
}: GoalSheetProps) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={goal ? 'Editar objetivo' : 'Nuevo objetivo'}
    >
      <GoalForm
        goal={goal}
        onDone={(id) => {
          onOpenChange(false)
          if (id) onCreated?.(id)
        }}
        onDeleted={() => {
          onOpenChange(false)
          onDeleted?.()
        }}
      />
    </Sheet>
  )
}

function GoalForm({
  goal,
  onDone,
  onDeleted,
}: {
  goal: Goal | null
  onDone: (createdId?: string) => void
  onDeleted: () => void
}) {
  const addGoal = useFinanceStore((s) => s.addGoal)
  const updateGoal = useFinanceStore((s) => s.updateGoal)
  const deleteGoal = useFinanceStore((s) => s.deleteGoal)
  const saved = useSavedByGoal().get(goal?.id ?? '') ?? 0
  const [confirmDelete, setConfirmDelete] = useState(false)

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: goal?.name ?? '',
      target: goal?.target ? centsToInput(goal.target) : '',
      deadline: goal?.deadline ?? '',
      icon: goal?.icon ?? 'piggy-bank',
      color: goal?.color ?? 'accent',
    },
  })

  const color = useWatch({ control, name: 'color' })

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) =>
        void handleSubmit((values) => {
          if (goal) {
            updateGoal(goal.id, values)
            onDone()
          } else {
            onDone(addGoal(values))
          }
        })(e)
      }
    >
      <Field label="Nombre" error={errors.name?.message}>
        {(props) => (
          <Input
            placeholder="Ej.: Viaje a Lisboa, Fondo de emergencia…"
            {...props}
            {...register('name')}
          />
        )}
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Meta (opcional)"
          error={errors.target?.message}
          hint="Sin meta, funciona como una hucha"
        >
          {(props) => (
            <Input inputMode="decimal" placeholder="0 €" {...props} {...register('target')} />
          )}
        </Field>
        <Field label="Fecha límite (opcional)" error={errors.deadline?.message}>
          {(props) => <Input type="date" {...props} {...register('deadline')} />}
        </Field>
      </div>

      <Field label="Icono">
        {({ id }) => (
          <Controller
            control={control}
            name="icon"
            render={({ field }) => (
              <div
                id={id}
                role="radiogroup"
                aria-label="Icono"
                className="grid grid-cols-5 gap-2 sm:grid-cols-8"
              >
                {Object.entries(goalIcons).map(([key, Icon]) => {
                  const selected = field.value === key
                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-label={key}
                      onClick={() => {
                        field.onChange(key)
                      }}
                      style={tintStyle(color)}
                      className={cn(
                        'flex aspect-square cursor-pointer items-center justify-center rounded-2xl transition-all duration-200 ease-ios active:scale-95',
                        selected
                          ? 'bg-(--tint) text-white shadow-card'
                          : 'bg-surface text-label-2 shadow-card hover:text-label',
                      )}
                    >
                      <Icon className="size-5" strokeWidth={1.9} />
                    </button>
                  )
                })}
              </div>
            )}
          />
        )}
      </Field>

      <Field label="Color">
        {({ id }) => (
          <Controller
            control={control}
            name="color"
            render={({ field }) => (
              <div
                id={id}
                role="radiogroup"
                aria-label="Color"
                className="flex flex-wrap gap-3 px-1"
              >
                {goalColors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    aria-checked={field.value === c}
                    aria-label={c}
                    onClick={() => {
                      field.onChange(c)
                    }}
                    className={cn(
                      'size-8 cursor-pointer rounded-full transition-transform duration-200 ease-ios active:scale-90',
                      field.value === c && 'ring-2 ring-(--tint) ring-offset-2 ring-offset-bg',
                    )}
                    style={{ ...tintStyle(c), background: `var(--${c})` }}
                  />
                ))}
              </div>
            )}
          />
        )}
      </Field>

      <div className="flex gap-2 pt-1">
        {goal && (
          <Button
            variant="destructive-tinted"
            size="lg"
            aria-label="Eliminar objetivo"
            onClick={() => {
              setConfirmDelete(true)
            }}
          >
            <Trash2 />
          </Button>
        )}
        <Button type="submit" size="lg" fullWidth>
          {goal ? 'Guardar cambios' : 'Crear objetivo'}
        </Button>
      </div>

      {goal && (
        <ConfirmSheet
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title={`¿Eliminar «${goal.name}»?`}
          description={
            saved > 0
              ? `Los ${formatMoney(saved)} apartados volverán a tu dinero disponible.`
              : 'Esta acción no se puede deshacer.'
          }
          confirmLabel="Eliminar objetivo"
          onConfirm={() => {
            deleteGoal(goal.id)
            onDeleted()
          }}
        />
      )}
    </form>
  )
}
