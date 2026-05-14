# Plataforma GovTech Jurídica - Beta SaaS

Esta versión agrega la primera capa de salto desde MVP funcional hacia beta SaaS:

- Página **Mi cuenta** (`/cuenta`) con plan, uso y estado de trial.
- Panel **Admin** (`/admin`) protegido por `ADMIN_EMAILS`.
- Webhook Stripe ampliado para pago exitoso, cancelación y pago fallido.
- Checkout con metadata de usuario y soporte para `STRIPE_PREMIUM_PRICE_ID`.
- Exportación Word de auditoría guiada.
- Límite configurable de tamaño de archivos con `MAX_UPLOAD_MB`.
- Páginas básicas legales: `/legal/terminos` y `/legal/privacidad`.
- Migración SQL sugerida en `docs/SUPABASE_MIGRATION_SAAS_BETA.sql`.

## Variables nuevas

Ver `.env.example`.

- `STRIPE_PREMIUM_PRICE_ID`: recomendable usar Price real de Stripe en producción.
- `ADMIN_EMAILS`: correos separados por coma que pueden acceder a `/admin`.
- `MAX_UPLOAD_MB`: tamaño máximo de archivos `.docx`.

## Antes de desplegar

1. Ejecutar migración SQL sugerida.
2. Configurar `ADMIN_EMAILS` en Vercel.
3. Configurar `STRIPE_PREMIUM_PRICE_ID` en Vercel.
4. Revisar RLS de Supabase.
5. Rotar cualquier clave si el `.env.local` fue compartido fuera de tu equipo.
6. Probar webhook Stripe con eventos:
   - `checkout.session.completed`
   - `invoice.payment_failed`
   - `customer.subscription.deleted`

## Próximo paso recomendado

Crear un panel admin para carga de base jurídica, reindexación de embeddings y revisión de errores del modelo.
