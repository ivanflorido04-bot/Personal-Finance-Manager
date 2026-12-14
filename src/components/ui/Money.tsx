import { cn } from '@/lib/cn'
import { formatMoney, splitMoney, type Cents } from '@/lib/money'

interface MoneyProps {
  cents: Cents
  sign?: boolean
  /** Colorea en verde/rojo según el signo. */
  tone?: boolean
  className?: string
}

export function Money({ cents, sign = false, tone = false, className }: MoneyProps) {
  return (
    <span
      className={cn(
        'tabular',
        tone && cents > 0 && 'text-income',
        tone && cents < 0 && 'text-expense',
        className,
      )}
    >
      {formatMoney(cents, { sign })}
    </span>
  )
}

/** Cifra grande con los decimales más pequeños, como en Apple Wallet. */
export function HeroMoney({ cents, className }: { cents: Cents; className?: string }) {
  const { negative, main, decimals } = splitMoney(cents)
  return (
    <span
      className={cn(
        'inline-flex items-baseline font-semibold tabular',
        negative && 'text-expense',
        className,
      )}
      aria-label={formatMoney(cents)}
    >
      <span aria-hidden>
        {negative && '−'}
        {main}
      </span>
      <span aria-hidden className="ml-px text-[0.5em] font-semibold text-label-2">
        {decimals}
      </span>
    </span>
  )
}
