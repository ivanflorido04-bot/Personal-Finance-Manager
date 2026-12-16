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
          <Link
            to="/"
            className="inline-flex h-9 items-center rounded-full bg-accent/11 px-4 text-[14px] font-semibold text-accent transition-colors hover:bg-accent/16"
          >
            Volver al inicio
          </Link>
        }
      />
    </Card>
  )
}
