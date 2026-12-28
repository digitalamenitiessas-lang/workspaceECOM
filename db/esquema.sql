-- Seguimiento del proyecto ECOM Chaco · Mutuales
-- Una sola base: personas, compromisos, su historia y las pruebas de validación.
-- No guarda datos de afiliados ni de sueldos: solo quién debe qué y cuándo.

create table if not exists personas (
  id            serial primary key,
  nombre        text not null,
  nombre_norm   text not null unique,
  organizacion  text not null default 'ECOM',      -- ECOM, DA, Banco, Otra
  area          text not null default '',
  cargo         text not null default '',
  equipo        boolean not null default false,    -- equipo de Digital Amenities: administra
  referente     boolean not null default false,    -- a quien se escala (p. ej. el director)
  pin_hash      text,                              -- solo el equipo: PIN elegido en el primer ingreso
  telefono      text not null default '',
  email         text not null default '',
  activo        boolean not null default true,
  ultima_visita timestamptz,
  creado        timestamptz not null default now()
);

create table if not exists compromisos (
  id            serial primary key,
  codigo        text not null unique,
  titulo        text not null,
  detalle       text not null default '',
  esperado      text not null default '',          -- qué esperamos recibir, concreto
  bloquea       text not null default '',          -- qué se frena si no llega
  etapa         text not null default 'relevar',   -- relevar, corto, mediano, largo
  tipo          text not null default 'pedido',    -- pedido (lo pide alguien) o entrega (lo entrega DA)
  responsable_id int references personas(id),
  pedido_por_id  int references personas(id),
  vence         date,
  estado        text not null default 'pendiente', -- pendiente, en_curso, entregado, aceptado, bloqueado, descartado
  creado_por_id int references personas(id),
  creado        timestamptz not null default now(),
  actualizado   timestamptz not null default now()
);

create table if not exists eventos (
  id            serial primary key,
  compromiso_id int not null references compromisos(id) on delete cascade,
  persona_id    int references personas(id),
  tipo          text not null,  -- creado, comentario, estado, recordatorio, entrega, aceptado, reabierto, reasignado, escalado, fecha, prueba
  texto         text not null default '',
  datos         jsonb not null default '{}',
  creado        timestamptz not null default now()
);
create index if not exists eventos_compromiso on eventos (compromiso_id, creado);
create index if not exists eventos_creado on eventos (creado);

create table if not exists pruebas (
  id            serial primary key,
  compromiso_id int not null references compromisos(id) on delete cascade,
  orden         int not null default 0,
  titulo        text not null,
  esperado      text not null default ''
);

create table if not exists resultados (
  id            serial primary key,
  prueba_id     int not null references pruebas(id) on delete cascade,
  persona_id    int not null references personas(id),
  resultado     text not null,  -- ok, falla, observacion
  comentario    text not null default '',
  creado        timestamptz not null default now()
);
create index if not exists resultados_prueba on resultados (prueba_id, creado);

-- Archivos adjuntos a un comentario o a una entrega. El contenido va al disco
-- (carpeta ARCHIVOS_DIR, por defecto .local/archivos) con un nombre al azar.
create table if not exists archivos (
  id            serial primary key,
  compromiso_id int not null references compromisos(id) on delete cascade,
  evento_id     int references eventos(id) on delete set null,
  persona_id    int references personas(id),
  nombre        text not null,
  tipo          text not null default 'application/octet-stream',
  tamano        int not null default 0,
  clave         text not null unique,
  creado        timestamptz not null default now()
);
create index if not exists archivos_compromiso on archivos (compromiso_id, creado);
