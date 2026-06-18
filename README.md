# Genuinos Mid Agenda

Web app tipo AgendaPro para una barbería llamada Genuinos Mid, creada con Next.js, Tailwind CSS y estructura lista para Supabase.

## Qué incluye

- Página pública `/reservar` para elegir servicio, barbero, fecha y hora.
- Formulario de cliente con nombre, teléfono/WhatsApp y notas.
- Panel admin en `/admin` con login.
- Vista de citas por día, filtro por estado y filtro por barbero.
- Estados de cita: pendiente, confirmada, atendida y cancelada.
- CRUD de servicios: crear, editar, activar/inactivar y eliminar.
- CRUD de barberos: crear, editar, activar/inactivar y eliminar.
- Botón de recordatorio por WhatsApp con `wa.me`.
- Botón para agendar cada cita en Google Calendar con evento prellenado.
- Diseño responsive para celular.
- SQL de Supabase con tablas: `services`, `barbers`, `clients`, `appointments`, `business_hours`, `blocked_times`.

## Ejecutar en local

1. Instala dependencias:

```bash
npm install
```

2. Crea tu archivo de variables:

```bash
cp .env.example .env.local
```

3. Edita `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=TU_ANON_KEY
NEXT_PUBLIC_ADMIN_PASSWORD=admin123
```

4. Levanta la app:

```bash
npm run dev
```

5. Abre:

- Cliente: `http://localhost:3000/reservar`
- Admin: `http://localhost:3000/admin`
- Contraseña demo: `admin123`, o la que pongas en `NEXT_PUBLIC_ADMIN_PASSWORD`.

## Configurar Supabase

1. Crea un proyecto en Supabase.
2. En Supabase, abre `SQL Editor`.
3. Copia y ejecuta el contenido de `supabase/schema.sql`.
4. Ve a `Project Settings > API`.
5. Copia `Project URL` en `NEXT_PUBLIC_SUPABASE_URL`.
6. Copia `anon public` en `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
7. Para un admin real, crea usuarios desde `Authentication > Users`.

La app actual funciona como prototipo local usando `localStorage`, para que puedas probar flujos sin depender de la base. El cliente Supabase ya está preparado en `lib/supabase.ts` y el modelo de datos está listo para conectar consultas reales.

## Google Calendar

En el panel admin, cada cita tiene un botón azul con icono de calendario. Al tocarlo, se abre Google Calendar con:

- Nombre del cliente.
- Servicio.
- Barbero.
- Teléfono.
- Notas.
- Fecha, hora y duración del servicio.

Para que las citas se creen automáticamente sin abrir Google Calendar, necesitas configurar OAuth en Google Cloud y guardar el token del negocio en el backend. Esta versión deja resuelto el flujo inmediato con enlace oficial de Google Calendar.

## Archivos principales

- `app/page.tsx`: portada con accesos.
- `app/reservar/page.tsx`: página pública de reservas.
- `app/admin/page.tsx`: login y panel administrativo.
- `components/booking-panel.tsx`: formulario de reserva.
- `components/admin-dashboard.tsx`: agenda, servicios, barberos y WhatsApp.
- `lib/store.ts`: lógica de demo local.
- `supabase/schema.sql`: base de datos para producción.
