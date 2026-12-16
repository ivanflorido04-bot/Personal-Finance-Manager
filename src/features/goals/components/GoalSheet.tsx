import { zodResolver } from '@hookform/resolvers/zod'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'

import {
  Button,
  ChoiceGroup,
  ChoiceOption,
  ConfirmSheet,
  DecimalInput,
  Field,
  Input,
  Sheet,
  toast,
} from '@/components/ui'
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
            toast('Objetivo actualizado')
            onDone()
          } else {
            const id = addGoal(values)
            toast('Objetivo creado')
            onDone(id)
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Meta (opcional)"
          error={errors.target?.message}
          hint="Sin meta, funciona como una hucha"
        >
          {(props) => <DecimalInput placeholder="0 €" {...props} {...register('target')} />}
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
              <ChoiceGroup
                id={id}
                label="Icono"
                value={field.value}
                onChange={field.onChange}
                radius={16}
                tint={`var(--${color})`}
                className="grid grid-cols-5 gap-2 sm:grid-cols-8"
              >
                {Object.entries(goalIcons).map(([key, Icon]) => (
                  <ChoiceOption
                    key={key}
                    value={key}
                    aria-label={key}
                    style={tintStyle(color)}
                    className="flex aspect-square items-center justify-center rounded-[16px] bg-surface text-label-2 shadow-card transition-[color,box-shadow,transform] duration-200 ease-ios not-data-highlighted:not-data-glass-dragging:hover:text-label not-data-highlighted:not-data-glass-dragging:hover:shadow-card-hover active:scale-95 data-highlighted:text-(--tint)"
                  >
                    {(highlighted) => (
                      <Icon className="size-5" strokeWidth={highlighted ? 2.2 : 1.9} />
                    )}
                  </ChoiceOption>
                ))}
              </ChoiceGroup>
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
              <ChoiceGroup
                id={id}
                label="Color"
                value={field.value}
                onChange={field.onChange}
                outset={5}
                tint={`var(--${field.value})`}
                className="flex flex-wrap gap-3 px-1"
              >
                {goalColors.map((c) => (
                  <ChoiceOption
                    key={c}
                    value={c}
                    aria-label={c}
                    className="size-8 rounded-full shadow-[inset_0_1px_0_rgb(255_255_255/0.25)] transition-transform duration-200 ease-ios not-aria-checked:not-data-glass-dragging:hover:scale-110 active:scale-90"
                    style={{ ...tintStyle(c), background: `var(--${c})` }}
                  />
                ))}
              </ChoiceGroup>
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
            toast('Objetivo eliminado')
            onDeleted()
          }}
        />
      )}
    </form>
  )
}
