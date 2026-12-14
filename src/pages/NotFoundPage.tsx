import { Compass } from 'lucide-react'
import { Link } from 'react-router'

import { Card, EmptyState } from '@/components/ui'

export function NotFoundPage() {
  return (
    <Card className="mt-10">
      <EmptyState
        icon={Compass}
        color="gray"
        title="Página no encontrada"
        description="Puede que lo que buscas se haya eliminado."
        action={
          <Link to="/" className="font-semibold text-accent">
            Volver al inicio
          </Link>
        }
      />
    </Card>
  )
}
