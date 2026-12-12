-- build 2026-12-08c — «facturar como» (YA APLICADA en Supabase el 08/12/2026 vía MCP; se deja como registro)
alter table public.productos add column if not exists facturar_como_id bigint references public.productos(id) on delete set null;
alter table public.productos drop constraint if exists productos_facturar_como_no_self;
alter table public.productos add constraint productos_facturar_como_no_self check (facturar_como_id is null or facturar_como_id <> id);
comment on column public.productos.facturar_como_id is 'Producto comercial con el que este producto sale en remito, factura y RV (código y descripción). La ficha técnica propia sigue mandando en producción, stock y costos.';
-- Datos (08/12): productos de corte corto para el atraso de BIO-LIMP (OC 9604/9623/9625/9626/9627/9634),
-- misma bobina/empaque que el original, 10 cm menos (las de 80, a 85 cm), facturan como el original:
-- 00433C 45x48→00433 · 00437C 45x48→00437 · 00059C 45x48→00059 · 00435C 60x68→00435 · 00438C 60x70→00438
-- 00326C 60x70→00326 · 00436C 80x85→00436 · 00439C 80x85→00439 · 00325C 80x85→00325
