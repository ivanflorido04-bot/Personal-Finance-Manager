import { zodResolver } from '@hookform/resolvers/zod'
import { ChevronLeft, Cloud, MailCheck, ShieldCheck, Smartphone } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import {
  Button,
  Field,
  IconTile,
  Input,
  SegmentedControl,
  StaggerItem,
  toast,
} from '@/components/ui'
import { easeIOS } from '@/lib/motion'
import { supabase } from '@/lib/supabase'

import { authErrorMessage } from '../authErrors'
import { AuthShell } from './AuthShell'
import { FormError } from './FormError'
import { PasswordInput } from './PasswordInput'

type Mode = 'signIn' | 'signUp'
type View =
  | { kind: 'form'; mode: Mode }
  | { kind: 'forgot' }
  | { kind: 'sent'; email: string; reason: 'signup' | 'reset' }

const email = z.email('Escribe un email válido').trim()

const schemas = {
  signIn: z.object({ email, password: z.string().min(1, 'Escribe tu contraseña') }),
  signUp: z.object({ email, password: z.string().min(8, 'Mínimo 8 caracteres') }),
}

const highlights = [
  { icon: Cloud, color: 'accent', text: 'Todo se guarda en tu cuenta, en la nube' },
  {
    icon: Smartphone,
    color: 'green',
    text: 'Entra desde el móvil o el ordenador y lo verás igual',
  },
  { icon: ShieldCheck, color: 'indigo', text: 'Solo tú puedes ver tus datos' },
] as const

const redirectTo = () => window.location.origin

function Swap({ id, children }: { id: string; children: React.ReactNode }) {
  const reduce = Boolean(useReducedMotion())
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={id}
        initial={{ opacity: 0, y: reduce ? 0 : 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: reduce ? 0 : -6 }}
        transition={{ duration: reduce ? 0 : 0.24, ease: easeIOS }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}

/** Pantalla de acceso: iniciar sesión, crear cuenta y recuperar la contraseña. */
export function AuthScreen() {
  const [view, setView] = useState<View>({ kind: 'form', mode: 'signIn' })

  if (view.kind === 'sent') {
    return (
      <SentView
        email={view.email}
        reason={view.reason}
        onBack={() => {
          setView({ kind: 'form', mode: 'signIn' })
        }}
      />
    )
  }

  if (view.kind === 'forgot') {
    return (
      <ForgotView
        onBack={() => {
          setView({ kind: 'form', mode: 'signIn' })
        }}
        onSent={(address) => {
          setView({ kind: 'sent', email: address, reason: 'reset' })
        }}
      />
    )
  }

  const { mode } = view
  return (
    <AuthShell
      title={mode === 'signIn' ? 'Bienvenido de nuevo' : 'Crea tu cuenta'}
      subtitle={
        mode === 'signIn'
          ? 'Entra para ver tu dinero, tus objetivos y tus planes.'
          : 'Así no perderás nada aunque cambies de móvil u ordenador.'
      }
    >
      <StaggerItem>
        <SegmentedControl<Mode>
          label="Acceso"
          value={mode}
          onChange={(next) => {
            setView({ kind: 'form', mode: next })
          }}
          options={[
            { value: 'signIn', label: 'Iniciar sesión' },
            { value: 'signUp', label: 'Crear cuenta' },
          ]}
          className="mt-8"
        />
      </StaggerItem>

      <StaggerItem>
        <Swap id={mode}>
          {mode === 'signUp' && (
            <ul className="mt-7 space-y-3">
              {highlights.map(({ icon, color, text }) => (
                <li key={text} className="flex items-center gap-3.5 text-[15px]">
                  <IconTile icon={icon} color={color} size="sm" />
                  {text}
                </li>
              ))}
            </ul>
          )}
          <CredentialsForm
            mode={mode}
            onSignUpSent={(address) => {
              setView({ kind: 'sent', email: address, reason: 'signup' })
            }}
            onForgot={() => {
              setView({ kind: 'forgot' })
            }}
          />
        </Swap>
      </StaggerItem>
    </AuthShell>
  )
}

function CredentialsForm({
  mode,
  onSignUpSent,
  onForgot,
}: {
  mode: Mode
  onSignUpSent: (email: string) => void
  onForgot: () => void
}) {
  const schema = schemas[mode]
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = async (values: z.output<typeof schema>) => {
    setError(null)
    if (mode === 'signIn') {
      const { error: signInError } = await supabase.auth.signInWithPassword(values)
      if (signInError) setError(authErrorMessage(signInError))
      return
    }
    const { data, error: signUpError } = await supabase.auth.signUp({
      ...values,
      options: { emailRedirectTo: redirectTo() },
    })
    if (signUpError) {
      setError(authErrorMessage(signUpError))
      return
    }
    // Si el proyecto pide confirmar el email, no hay sesión hasta pulsar el enlace.
    if (!data.session) onSignUpSent(values.email)
  }

  return (
    <form noValidate className="mt-8 space-y-5" onSubmit={(e) => void handleSubmit(onSubmit)(e)}>
      <Field label="Email" error={errors.email?.message}>
        {(props) => (
          <Input
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="tu@email.com"
            {...props}
            {...register('email')}
          />
        )}
      </Field>
      <Field
        label="Contraseña"
        error={errors.password?.message}
        hint={mode === 'signUp' ? 'Mínimo 8 caracteres.' : undefined}
      >
        {(props) => (
          <PasswordInput
            autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
            placeholder="Contraseña"
            {...props}
            {...register('password')}
          />
        )}
      </Field>

      <FormError message={error} />

      <Button type="submit" size="lg" fullWidth disabled={isSubmitting}>
        {isSubmitting
          ? mode === 'signIn'
            ? 'Entrando…'
            : 'Creando cuenta…'
          : mode === 'signIn'
            ? 'Iniciar sesión'
            : 'Crear cuenta'}
      </Button>

      {mode === 'signIn' && (
        <div className="text-center">
          <Button variant="plain" size="sm" onClick={onForgot}>
            ¿Has olvidado tu contraseña?
          </Button>
        </div>
      )}
    </form>
  )
}

function ForgotView({ onBack, onSent }: { onBack: () => void; onSent: (email: string) => void }) {
  const schema = z.object({ email })
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  })

  return (
    <AuthShell
      title="Recupera tu contraseña"
      subtitle="Te enviaremos un enlace para que elijas una nueva."
    >
      <StaggerItem>
        <form
          noValidate
          className="mt-8 space-y-5"
          onSubmit={(e) =>
            void handleSubmit(async ({ email: address }) => {
              setError(null)
              const { error: resetError } = await supabase.auth.resetPasswordForEmail(address, {
                redirectTo: redirectTo(),
              })
              if (resetError) setError(authErrorMessage(resetError))
              else onSent(address)
            })(e)
          }
        >
          <Field label="Email" error={errors.email?.message}>
            {(props) => (
              <Input
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="tu@email.com"
                {...props}
                {...register('email')}
              />
            )}
          </Field>
          <FormError message={error} />
          <Button type="submit" size="lg" fullWidth disabled={isSubmitting}>
            {isSubmitting ? 'Enviando…' : 'Enviar enlace'}
          </Button>
          <BackButton onClick={onBack} />
        </form>
      </StaggerItem>
    </AuthShell>
  )
}

function SentView({
  email: address,
  reason,
  onBack,
}: {
  email: string
  reason: 'signup' | 'reset'
  onBack: () => void
}) {
  const [sending, setSending] = useState(false)

  const resend = async () => {
    setSending(true)
    const { error } =
      reason === 'signup'
        ? await supabase.auth.resend({
            type: 'signup',
            email: address,
            options: { emailRedirectTo: redirectTo() },
          })
        : await supabase.auth.resetPasswordForEmail(address, { redirectTo: redirectTo() })
    setSending(false)
    if (error) toast(authErrorMessage(error), 'error')
    else toast('Correo enviado de nuevo')
  }

  return (
    <AuthShell
      title="Revisa tu correo"
      subtitle={
        <>
          Hemos enviado un enlace a <strong className="font-semibold text-label">{address}</strong>.{' '}
          {reason === 'signup'
            ? 'Púlsalo para confirmar tu cuenta y entrar.'
            : 'Púlsalo para elegir una contraseña nueva.'}
        </>
      }
    >
      <StaggerItem>
        <div className="mt-8 flex items-center gap-3.5 rounded-[20px] bg-surface p-4 shadow-card">
          <IconTile icon={MailCheck} color="green" />
          <p className="text-[14px] text-pretty text-label-2">
            Si no lo ves en unos minutos, mira en la carpeta de spam.
          </p>
        </div>
        <div className="mt-6 space-y-3">
          <Button
            variant="secondary"
            size="lg"
            fullWidth
            disabled={sending}
            onClick={() => void resend()}
          >
            {sending ? 'Enviando…' : 'Reenviar correo'}
          </Button>
          <BackButton onClick={onBack} />
        </div>
      </StaggerItem>
    </AuthShell>
  )
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <div className="text-center">
      <Button variant="plain" size="sm" onClick={onClick}>
        <ChevronLeft strokeWidth={2.5} /> Volver a iniciar sesión
      </Button>
    </div>
  )
}
