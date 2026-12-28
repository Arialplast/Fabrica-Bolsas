-- 28a: 📄 Presupuestos — todo lo que se le cotiza a un cliente queda guardado.
-- Aceptar un presupuesto NO cambia precios: los precios especiales se cargan solo con la aprobación de German (botón con clave).
create table if not exists public.presupuestos (
  id bigserial primary key,
  numero text not null unique,
  cliente_id bigint references public.clientes(id),
  cliente_nombre text not null,
  fecha date not null,
  valido_hasta date,
  estado text not null default 'enviado' check (estado in ('borrador','enviado','aceptado','rechazado')),
  estado_fecha date,
  condiciones text,
  notas_internas text,
  pedido_id bigint,
  created_at timestamptz not null default now()
);
create table if not exists public.presupuesto_lineas (
  id bigserial primary key,
  presupuesto_id bigint not null references public.presupuestos(id) on delete cascade,
  orden int not null default 0,
  opcion text not null default 'principal' check (opcion in ('principal','alternativa')),
  producto_id bigint references public.productos(id),
  descripcion text not null,
  cantidad numeric not null default 0,
  precio_unitario numeric not null,
  peso_kg numeric,
  espesor_real numeric,
  nota_interna text,
  precio_aplicado_el date,
  created_at timestamptz not null default now()
);
create index if not exists presupuesto_lineas_pres_idx on public.presupuesto_lineas(presupuesto_id);
create index if not exists presupuestos_cliente_idx on public.presupuestos(cliente_id);
alter table public.presupuestos enable row level security;
alter table public.presupuesto_lineas enable row level security;
create policy pres_lee on public.presupuestos for select using (true);
create policy pres_carga on public.presupuestos for insert with check (true);
create policy pres_cambia on public.presupuestos for update using (true) with check (true);
create policy presl_lee on public.presupuesto_lineas for select using (true);
create policy presl_carga on public.presupuesto_lineas for insert with check (true);
create policy presl_cambia on public.presupuesto_lineas for update using (true) with check (true);
create policy presl_borra on public.presupuesto_lineas for delete using (true);
