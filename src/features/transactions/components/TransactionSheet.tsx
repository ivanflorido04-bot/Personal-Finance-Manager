import { zodResolver } from '@hookform/resolvers/zod'
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'

import {
  AmountInput,
  Button,
  ConfirmSheet,
  Field,
  Input,
  SegmentedControl,
  Sheet,
  toast,
} from '@/components/ui'
import { today } from '@/lib/dates'
import { centsToInput } from '@/lib/money'
import { amountSchema, dateSchema } from '@/lib/validation'
import { useFinanceStore } from '@/store'
import { type Transaction, type TransactionType } from '@/types/models'

import { categoriesFor, INITIAL_BALANCE_CATEGORY } from '../categories'
import { CategoryPicker } from './CategoryPicker'

const schema = z.object({
  type: z.enum(['income', 'expense']),
  amount: amountSchema,
  categoryId: z.string().min(1, 'Elige una categoría'),
  date: dateSchema,
  note: z.string().max(80, 'Máximo 80 caracteres'),
})

type FormInput = z.input<typeof schema>
type FormOutput = z.output<typeof schema>

interface TransactionSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Si se pasa, el formulario edita ese movimiento. */
  transaction?: Transaction | null
  defaultType?: TransactionType
}

export function TransactionSheet({
  open,
  onOpenChange,
  transaction,
  defaultType = 'expense',
}: TransactionSheetProps) {
  const editing = Boolean(transaction)
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? 'Editar movimiento' : 'Nuevo movimiento'}
    >
      <TransactionForm
        transaction={transaction ?? null}
        defaultType={defaultType}
        onDone={() => {
          onOpenChange(false)
        }}
      />
    </Sheet>
  )
}

function TransactionForm({
  transaction,
  defaultType,
  onDone,
}: {
  transaction: Transaction | null
  defaultType: TransactionType
  onDone: () => void
}) {
  const addTransaction = useFinanceStore((s) => s.addTransaction)
  const updateTransaction = useFinanceStore((s) => s.updateTransaction)
  const deleteTransaction = useFinanceStore((s) => s.deleteTransaction)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const isInitial = transaction?.categoryId === INITIAL_BALANCE_CATEGORY

  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: transaction?.type ?? defaultType,
      amount: transaction ? centsToInput(transaction.amount) : '',
      categoryId: transaction?.categoryId ?? '',
      date: transaction?.date ?? today(),
      note: transaction?.note ?? '',
    },
  })

  const type = useWatch({ control, name: 'type' })

  const onSubmit = (values: FormOutput) => {
    if (transaction) updateTransaction(transaction.id, values)
    else addTransaction(values)
    toast(
      transaction
        ? 'Cambios guardados'
        : values.type === 'income'
          ? 'Ingreso añadido'
          : 'Gasto añadido',
    )
    onDone()
  }

  return (
    <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-5" noValidate>
      {!isInitial && (
        <Controller
          control={control}
          name="type"
          render={({ field }) => (
            <SegmentedControl
              label="Tipo de movimiento"
              value={field.value}
              onChange={(value) => {
                field.onChange(value)
                const current = getValues('categoryId')
                if (!categoriesFor(value).some((c) => c.id === current)) setValue('categoryId', '')
              }}
              options={[
                { value: 'expense', label: 'Gasto' },
                { value: 'income', label: 'Ingreso' },
              ]}
            />
          )}
        />
      )}

      <Field label="Importe" error={errors.amount?.message}>
        {(props) => <AmountInput {...props} {...register('amount')} />}
      </Field>

      {!isInitial && (
        <Field label="Categoría" error={errors.categoryId?.message}>
          {({ id }) => (
            <Controller
              control={control}
              name="categoryId"
              render={({ field }) => (
                <CategoryPicker id={id} type={type} value={field.value} onChange={field.onChange} />
              )}
            />
          )}
        </Field>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Fecha" error={errors.date?.message}>
          {(props) => <Input type="date" {...props} {...register('date')} />}
        </Field>
        <Field label="Nota (opcional)" error={errors.note?.message}>
          {(props) => (
            <Input
              placeholder={type === 'income' ? 'Ej.: Clases particulares' : 'Ej.: Cena con amigos'}
              {...props}
              {...register('note')}
            />
          )}
        </Field>
      </div>

      <div className="flex gap-2 pt-1">
        {transaction && (
          <Button
            variant="destructive-tinted"
            size="lg"
            aria-label="Eliminar movimiento"
            onClick={() => {
              setConfirmDelete(true)
            }}
          >
            <Trash2 />
          </Button>
        )}
        <Button type="submit" size="lg" fullWidth>
          {transaction ? 'Guardar cambios' : type === 'income' ? 'Añadir ingreso' : 'Añadir gasto'}
        </Button>
      </div>

      {transaction && (
        <ConfirmSheet
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title="¿Eliminar movimiento?"
          description="Esta acción no se puede deshacer."
          confirmLabel="Eliminar"
          onConfirm={() => {
            deleteTransaction(transaction.id)
            toast('Movimiento eliminado')
            onDone()
          }}
        />
      )}
    </form>
  )
}
