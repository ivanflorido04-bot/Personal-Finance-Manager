import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <div className="space-y-4 text-center">
      <h1 className="text-2xl font-semibold">Página no encontrada</h1>
      <Link to="/" className="text-brand-700 underline underline-offset-4">
        Volver al resumen
      </Link>
    </div>
  )
}
