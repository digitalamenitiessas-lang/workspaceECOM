# ECOM · Digital Amenities — Espacio de trabajo

Espacio de trabajo compartido entre **ECOM** y **Digital Amenities** para llevar los proyectos al día. Responde siempre lo mismo: **quién debe qué, para cuándo, qué se frena si no llega y cuántas veces se reclamó**.

Está separada a propósito del dashboard interno de Digital Amenities: acá entra gente de ECOM y solo vive lo que se trabaja con ECOM.

## Qué hace

| Pantalla | Para qué |
|---|---|
| **Ingreso** (`/ingreso`) | Tocás tu nombre y entrás. Sin contraseña ni cuentas que coordinar. «Soy nuevo/a» suma a alguien en el momento; si el nombre ya existe, pregunta «¿Sos vos?». |
| **Mi panel** (`/`) | Lo que tenés a cargo, lo que esperás de otros, lo que espera tu conformidad y las novedades desde tu última visita. |
| **Compromisos** | Cada pedido o entrega es un expediente: responsable con nombre, fecha, qué esperamos recibir, qué se frena y toda su historia con día y hora. |
| **Detalle** | Recordar por WhatsApp, mail o copiando el texto (queda registrado), escalar al referente después de dos recordatorios, marcar entregado, dar conformidad o reabrir, cambiar fecha con motivo, reasignar. |
| **Validación** | Las entregas de Digital Amenities traen pruebas («con el mes de ejemplo da el total esperado»). Quien valida marca funciona, falla u observación. Es la constancia de que lo entregado funciona. |
| **Tablero** | Avance por etapa (relevar, corto, mediano, largo), dónde se traba (por responsable) y calendario de seis semanas. |
| **Resumen** | La semana en una página: qué se resolvió, qué venció, qué vence. Texto listo para mandar a la Dirección. |
| **Personas** | Quién es quién, con teléfono y mail para que los recordatorios salgan con un clic. |
| **Archivos** | Cada compromiso acepta archivos en un comentario o al marcarlo entregado (hasta 25 MB cada uno y 60 MB por envío). Quedan en el historial y en la sección «Archivos». Solo se descargan con sesión iniciada; los ejecutables y las páginas web no se aceptan. Se guardan en `ARCHIVOS_DIR` (por defecto `.local/archivos`). |
| **Asistente** | Botón en todas las pantallas. Responde en lenguaje natural con los datos del espacio («¿qué tengo pendiente?», «armame un recordatorio para lo más atrasado») y enlaza cada compromiso. Solo lee: para cambiar algo indica qué botón tocar. |

## Correr en la computadora

Requisito: Node 22 o más nuevo.

```bash
npm install
npm run dev        # http://localhost:3100
```

Sin `DATABASE_URL` usa una base Postgres embebida en `.local/pgdata` y la carga la primera vez desde `datos/semilla.json`.

**Los datos reales no están en el repositorio.** `datos/semilla.json` (personas y compromisos del relevamiento) está en `.gitignore` porque son datos del cliente; se pasa por fuera. Sin ese archivo se carga `datos/semilla.ejemplo.json`, que es ficticio. `npm run db:reiniciar` borra la base local (con el servidor detenido) para empezar de cero.

Copiá `.env.example` a `.env.local` y completá lo que uses (para el asistente, la clave de OpenRouter).

## Quién puede qué

| | ECOM | Equipo Digital Amenities |
|---|---|---|
| Ingreso | Solo el nombre | Nombre y un PIN que cada uno elige en su primer ingreso |
| Crear compromisos, comentar, recordar, validar | Sí | Sí |
| Cambiar estado, fecha o responsable | Si es responsable o lo pidió | Siempre |
| Dar conformidad | Quien lo pidió (o el referente) | Siempre |
| Personas, pruebas, enlaces de Duet | Sus propios datos | Todo |

El **referente** de ECOM es a quien se escala lo trabado.

## Publicarla

Variables de entorno:

| Variable | Para qué |
|---|---|
| `DATABASE_URL` | Postgres de producción (por ejemplo, un proyecto de Supabase **propio de este cliente**, no el de Digital Amenities). |
| `SESION_SECRETO` | Firma de las sesiones (32 caracteres o más al azar). |
| `ACCESO_CLAVE` | Candado del sitio: solo entra quien abrió una vez `https://…/?k=CLAVE`. Recomendado, porque el ingreso es solo con el nombre. |
| `FEED_TOKEN` | Token de los enlaces de solo lectura para Duet y el calendario. |
| `ARCHIVOS_DIR` | Carpeta de los adjuntos. Por defecto, `.local/archivos` dentro de la app. |
| `OPENROUTER_API_KEY` | Clave de OpenRouter para el asistente. Sin ella, el asistente avisa que no está configurado. |
| `OPENROUTER_MODEL` | Modelo del asistente (por defecto `anthropic/claude-sonnet-5.6`). |
| `URL_PUBLICA` | Dirección pública del sitio (se informa a OpenRouter). |

## En el VPS de Digital Amenities

Corre en el mismo servidor que el dashboard de DA (`2.25.185.242`): servicio `ecomws` en `127.0.0.1:3220`, detrás de Caddy, con su propia base en la Postgres del servidor y respaldo diario en `/root/respaldos/ecomws`.

- **Instalar (una vez):** subir `datos/semilla.json` a `/root/ecomws-semilla.json` y correr `bash deploy/vps/instalar.sh <dominio>` como root. Al final muestra el enlace de invitación.
- **Actualizar:** push a `main` y `ssh root@2.25.185.242 deploy-ecomws`. Si la compilación falla, sigue la versión anterior.
- **Clave del asistente:** `powershell -ExecutionPolicy Bypass -File scripts\cargar-clave-asistente.ps1` desde tu computadora. La pide sin mostrarla y la guarda en el `.env.local` del servidor.

## Conectar con Claude Duet

Duet mira las apps que tenés conectadas (mail, calendario). Dos caminos, los dos de solo lectura:

1. **Calendario**: en Resumen (equipo) está el enlace `…/api/calendario?token=…`. Suscribilo desde Google Calendar u Outlook: cada compromiso abierto aparece en su fecha, con el responsable y el enlace. Duet lo ve como cualquier evento.
2. **Resumen para asistentes**: `…/api/duet?token=…` devuelve en JSON lo vencido, lo próximo, lo resuelto y quién frena (`&formato=texto` para texto). Sirve para un conector propio o para pegarlo en una conversación.

Usá una cuenta de Digital Amenities, no la del trabajo.

## El asistente y los datos

Cada pregunta manda a OpenRouter, junto con la conversación, una foto del espacio: personas (nombre y cargo, sin teléfonos ni mails), compromisos con su estado y los últimos movimientos. Nada de SUME ni de PON. Hay un límite de 30 preguntas cada 10 minutos por persona.

## Qué no guarda

No hay datos de afiliados ni de sueldos: solo personas del proyecto, compromisos y su historia. Los datos de SUME y PON quedan fuera de esta herramienta.
