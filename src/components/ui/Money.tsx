import { useAnimatedNumber } from '@/hooks/useAnimatedNumber'
import { cn } from '@/lib/cn'
import { formatMoney, splitMoney, type Cents } from '@/lib/money'

interface MoneyProps {
  cents: Cents
  sign?: boolean
  /** Colorea en verde/rojo según el signo. */
  tone?: boolean
  /** Anima la cifra al aparecer y cuando cambia. */
  animate?: boolean
  className?: string
}

export function Money({
  cents,
  sign = false,
  tone = false,
  animate = false,
  className,
}: MoneyProps) {
  const classes = cn(
    'tabular',
    tone && cents > 0 && 'text-income',
    tone && cents < 0 && 'text-expense',
    className,
  )
  if (!animate) return <span className={classes}>{formatMoney(cents, { sign })}</span>
  return <AnimatedMoney cents={cents} sign={sign} className={classes} />
}

function AnimatedMoney({
  cents,
  sign,
  className,
}: {
  cents: Cents
  sign: boolean
  className: string
}) {
  const display = useAnimatedNumber(cents)
  return (
    <span className={className} aria-label={formatMoney(cents, { sign })}>
      <span aria-hidden>{formatMoney(display, { sign })}</span>
    </span>
  )
}

/** Cifra grande con los decimales más pequeños, como en Apple Wallet. Cuenta hasta el valor. */
export function HeroMoney({ cents, className }: { cents: Cents; className?: string }) {
  const display = useAnimatedNumber(cents)
  const { negative, main, decimals } = splitMoney(display)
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
      <span
        aria-hidden
        className="ml-0.5 text-[0.48em] font-medium tracking-[-0.01em] text-label-3"
      >
        {decimals}
      </span>
    </span>
  )
}
