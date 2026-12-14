import { ArrowDownLeft, ArrowUpRight, PiggyBank } from 'lucide-react'
import { type ReactNode } from 'react'

import { Card, HeroMoney, Money } from '@/components/ui'
import { tintStyle } from '@/lib/tint'
import { type ColorKey } from '@/types/models'
import { useBalances, useFreeToSpend } from '@/store'

interface BalanceCardProps {
  onIncome: () => void
  onExpense: () => void
  onSave: () => void
}

function QuickAction({
  label,
  icon,
  color,
  onClick,
}: {
  label: string
  icon: ReactNode
  color: ColorKey
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={tintStyle(color)}
      className="flex flex-1 cursor-pointer flex-col items-center gap-1.5 rounded-2xl bg-fill-2 py-3 text-[13px] font-semibold transition-all duration-200 ease-ios hover:bg-fill active:scale-95"
    >
      <span className="flex size-9 items-center justify-center rounded-full tinted [&_svg]:size-5">
        {icon}
      </span>
      {label}
    </button>
  )
}

export function BalanceCard({ onIncome, onExpense, onSave }: BalanceCardProps) {
  const { available } = useBalances()
  const { free, reserved, upcomingCount } = useFreeToSpend()

  return (
    <Card className="p-6">
      <p className="text-[15px] font-medium text-label-2">Dinero disponible</p>
      <HeroMoney
        cents={available}
        className="mt-1 text-[48px] leading-none tracking-[-0.03em] md:text-[56px]"
      />
      {upcomingCount > 0 && (
        <p className="mt-3 text-[14px] text-label-2">
          <Money cents={free} className="font-semibold text-label" /> libres tras reservar{' '}
          <Money cents={reserved} /> para{' '}
          {upcomingCount === 1 ? 'una compra próxima' : `${upcomingCount} compras próximas`}
        </p>
      )}
      <div className="mt-6 flex gap-2.5">
        <QuickAction
          label="Ingreso"
          icon={<ArrowDownLeft strokeWidth={2.25} />}
          color="green"
          onClick={onIncome}
        />
        <QuickAction
          label="Gasto"
          icon={<ArrowUpRight strokeWidth={2.25} />}
          color="red"
          onClick={onExpense}
        />
        <QuickAction
          label="Ahorrar"
          icon={<PiggyBank strokeWidth={2} />}
          color="accent"
          onClick={onSave}
        />
      </div>
    </Card>
  )
}
