-- 04a: compras de MP confirmadas por el proveedor (el plan usa la fecha prometida sin el atraso típico)
create table if not exists ocmp_confirmaciones(orden_id bigint primary key references ordenes_compra_mp(id) on delete cascade, confirmada_el timestamptz not null default now(), nota text);
alter table ocmp_confirmaciones enable row level security;
create policy ocmpc_lee on ocmp_confirmaciones for select using (true);
create policy ocmpc_carga on ocmp_confirmaciones for insert with check (true);
create policy ocmpc_cambia on ocmp_confirmaciones for update using (true) with check (true);
create policy ocmpc_borra on ocmp_confirmaciones for delete using (true);
