# Seguridad implementada

## Cambios de aplicación

- `lib/security.js`: helper común de autenticación, cliente service role, límites por plan, rate limit y validación DOCX.
- `next.config.js`: headers de seguridad globales.
- Rutas protegidas o reforzadas:
  - `/api/consulta`
  - `/api/mapa-consulta`
  - `/api/analizar-bases`
  - `/api/analizar-secciones`
  - `/api/extraer-docx`
  - `/api/exportar`
  - `/api/exportar-auditoria-guiada`
  - `/api/cuenta`
  - `/api/historial`

## Límites por plan

- Trial/free: 7 días.
- Premium: 30 días.
- Ilimitado: sin límite.

| Función | Trial/free | Premium |
|---|---:|---:|
| Consulta | 3 | 100 |
| Auditoría rápida | 2 | 10 |
| Auditoría guiada | 2 | 10 |
| Mapa de contenido | 3 | 100 |
| Mecanismo de compra | 3 | 100 |

## Variables necesarias

En Vercel/local deben existir:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENAI_API_KEY=
ADMIN_EMAILS=correo@dominio.cl
MAX_UPLOAD_MB=8
```

También se acepta `SUPABASE_SERVICE_KEY` si ya la usas.

## Supabase

Ejecuta `docs/SEGURIDAD_SUPABASE.sql` cuando confirmes que la app corre bien con `SUPABASE_SERVICE_ROLE_KEY` configurada.

Ese SQL bloquea lectura directa de `core.base_juridica` desde clientes y deja el acceso por rutas backend con service role.
