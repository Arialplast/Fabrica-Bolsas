-- 19e (German 24/12): permiso de marcha de las cortadoras. El PLC habilita la marcha solo si esta función dice "permiso".
-- Nunca arranca nada: el relé va en la cadena de PARADA (autorretención); al volver el permiso hay que apretar MARCHA.
-- Modo «prueba» (por defecto): calcula y registra qué bloquearía, pero siempre devuelve permiso = true.
create table if not exists public.corte_permiso_estado(maquina int primary key, permiso boolean not null, bloquearia boolean not null default false,
  causa text, detalle text, desde timestamptz not null default now(), actualizado timestamptz not null default now());
create table if not exists public.corte_bloqueos(id bigserial primary key, maquina int not null, ts timestamptz not null default now(),
  evento text not null, causa text, detalle text, modo text, empleados text);
create table if not exists public.corte_permiso_pin(id bigserial primary key, maquina int not null, desde timestamptz not null default now(),
  hasta timestamptz not null, quien text, motivo text);
create index if not exists corte_bloqueos_ts on public.corte_bloqueos(ts);
alter table public.corte_permiso_estado enable row level security;
alter table public.corte_bloqueos enable row level security;
alter table public.corte_permiso_pin enable row level security;
insert into public.configuracion(clave,valor) values ('corte_bloqueo_modo','prueba'),('corte_bloqueo_parada_min','5'),
  ('corte_bloqueo_arranque_min','15'),('corte_bloqueo_tolerancia_bolsas','30') on conflict (clave) do nothing;

create or replace function public.corte_permiso_en(p_registrar boolean default false, p_ahora timestamptz default null)
returns table(maquina int, permiso boolean, bloquearia boolean, causa text, detalle text, desde timestamptz, modo text)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_modo text := coalesce((select valor from configuracion where clave='corte_bloqueo_modo'),'prueba');
  v_par numeric := coalesce((select valor::numeric from configuracion where clave='corte_bloqueo_parada_min'),5);
  v_arr numeric := coalesce((select valor::numeric from configuracion where clave='corte_bloqueo_arranque_min'),15);
  v_tol numeric := coalesce((select valor::numeric from configuracion where clave='corte_bloqueo_tolerancia_bolsas'),30);
  v_now timestamptz := coalesce(p_ahora, now());
  m int; c text; d text; ds timestamptz; v_pin boolean; v_pres text; v_ent timestamptz; v_npres int;
  r record; g record; prev_fin timestamptz; ini timestamptz; fin timestamptz; umbral numeric; v_old record; v_blq boolean;
begin
  -- quién está fichado ahora (cualquier empleado: un extrusor que pasa a corte también cuenta) y la última entrada de los de corte
  select count(*), string_agg(split_part(x.nom,' ',1),', '), max(x.ent) filter (where x.corte) into v_npres, v_pres, v_ent from (
    select e.apellido_nombre nom, (e.esquema_turno_id in (select id from esquemas_turno where area ilike 'confec%')) corte,
      (select (f.fecha+f.hora) at time zone 'America/Argentina/Buenos_Aires' from fichajes f where f.empleado_id=e.id
        and (f.fecha+f.hora) at time zone 'America/Argentina/Buenos_Aires' <= v_now and f.fecha >= (v_now at time zone 'America/Argentina/Buenos_Aires')::date - 1 order by f.fecha desc, f.hora desc limit 1) ult_t,
      (select f.tipo from fichajes f where f.empleado_id=e.id and (f.fecha+f.hora) at time zone 'America/Argentina/Buenos_Aires' <= v_now and f.fecha >= (v_now at time zone 'America/Argentina/Buenos_Aires')::date - 1
        order by f.fecha desc, f.hora desc limit 1) ult_tipo,
      (select (f.fecha+f.hora) at time zone 'America/Argentina/Buenos_Aires' from fichajes f where f.empleado_id=e.id and f.tipo='entrada'
        and (f.fecha+f.hora) at time zone 'America/Argentina/Buenos_Aires' <= v_now and f.fecha >= (v_now at time zone 'America/Argentina/Buenos_Aires')::date - 1 order by f.fecha desc, f.hora desc limit 1) ent
    from empleados e where e.activo is not false) x
  where x.ult_tipo='entrada' and x.ult_t <= v_now and x.ult_t > v_now - interval '16 hours';

  foreach m in array array[1,2] loop
    c := null; d := null; ds := null;
    v_pin := exists(select 1 from corte_permiso_pin p where p.maquina=m and p.hasta > v_now and p.desde <= v_now);
    -- 1) bobina sin escanear: la pista sigue cortando y la bobina escaneada en ella ya dio más bolsas que sus metros (+10 % + tolerancia: las bobinas traen hasta ±7 % de metros)
    if c is null then
      -- estado de cada pista desde los minutos del PLC 2 (último minuto ≤ ahora; «cortando» = la pista avanzó en los últimos 3 min)
      for r in select pp.pista, case when x1.mov - x0.mov > 0 then 'C' else 'P' end estado, x1.mov,
          (select o.id from orden_corte_bobinas o where o.maquina_id=m and o.pista=pp.pista and o.pista_en is not null and o.pista_en <= v_now and o.fecha_asignacion > v_now - interval '24 hours' order by o.pista_en desc limit 1) ocb
        from (select generate_series(1,4) pista) pp
        cross join lateral (select mm.mov, mm.ts from corte_pistas_minutos mm where mm.maquina=m and mm.pista=pp.pista and mm.ts <= v_now and mm.ts > v_now - interval '3 minutes' order by mm.ts desc limit 1) x1
        cross join lateral (select mm.mov from corte_pistas_minutos mm where mm.maquina=m and mm.pista=pp.pista and mm.ts <= v_now - interval '3 minutes' order by mm.ts desc limit 1) x0 loop
        if r.ocb is null then
          if r.estado='C' then c:='bobina'; d:='Pista '||r.pista||' cortando sin bobina escaneada'; ds:=v_now; exit; end if;
        else
          select o.pista_en, o.metros_usados / nullif(p.metros_por_bolsa,0) esp,
            r.mov - (select mm.mov from corte_pistas_minutos mm where mm.maquina=m and mm.pista=r.pista and mm.ts <= o.pista_en order by mm.ts desc limit 1) bol
            into g from orden_corte_bobinas o join ordenes_corte oc on oc.id=o.orden_corte_id left join productos p on p.id=oc.producto_id where o.id=r.ocb;
          if g.esp > 0 and g.bol > g.esp*1.10 + v_tol and r.estado='C' then
            c:='bobina'; d:='Pista '||r.pista||': la bobina escaneada ya dio '||round(g.bol)||' bolsas de '||round(g.esp)||' — escaneá la bobina nueva'; ds:=g.pista_en; exit; end if;
        end if;
      end loop;
    end if;
    -- 2) parada de más de N min sin motivo (con alguien fichado). Desde la entrada del cortador si llegó después (arranque).
    if c is null and v_npres > 0 then
      prev_fin := null;
      for g in (select t.inicio, t.fin from corte_tandas t where t.maquina=m and t.inicio > v_now - interval '12 hours' and t.inicio <= v_now and t.fin <= v_now and not coalesce(t.sin_hora,false) order by t.inicio)
        union all (select v_now, v_now) loop
        if prev_fin is not null then
          ini := prev_fin; fin := g.inicio; umbral := v_par;
          if v_ent is not null and v_ent > ini and v_ent < fin then ini := v_ent; umbral := v_arr; end if;
          -- igual que la tablet (_parPendCorte): un cambio de bobina (hubo escaneo en la parada) de hasta 20 min no pide motivo
          if fin > v_now - interval '2 hours' and extract(epoch from fin-ini)/60 >= umbral
             and (fin = v_now or extract(epoch from fin-ini)/60 <= 180)
             and not (extract(epoch from fin-ini)/60 <= 20 and exists(select 1 from orden_corte_bobinas o where o.maquina_id=m and o.fecha_asignacion between ini - interval '2 minutes' and fin + interval '2 minutes'))
             and not exists(select 1 from paradas_motivos pm where pm.area='corte' and pm.maquina_id=m and pm.creado_el <= v_now
               and ((pm.desde between ini - interval '2 minutes' and fin + interval '1 minute') or (pm.hasta is not null and pm.desde <= fin and pm.hasta >= ini + interval '2 minutes'))) then
            c:='motivo'; d:='Parada de '||round(extract(epoch from fin-ini)/60)||' min desde las '||to_char(ini at time zone 'America/Argentina/Buenos_Aires','HH24:MI')||' sin motivo: elegilo en la tablet'; ds:=ini;
          end if;
        end if;
        prev_fin := g.fin;
      end loop;
    end if;
    -- 3) nadie fichado
    if c is null and v_npres = 0 then c:='fichaje'; d:='Nadie fichado en la planta'; ds:=v_now; end if;

    v_blq := c is not null and not v_pin;
    maquina := m; bloquearia := v_blq; causa := case when v_pin and c is not null then 'pin' else c end; detalle := d; desde := ds; modo := v_modo;
    permiso := not (v_blq and v_modo='activo');
    if p_registrar then
      select * into v_old from corte_permiso_estado e where e.maquina=m;
      if v_old is null or v_old.bloquearia <> v_blq then
        insert into corte_bloqueos(maquina,evento,causa,detalle,modo,empleados) values (m, case when v_blq then 'bloqueo' else 'desbloqueo' end, causa, d, v_modo, v_pres);
      end if;
      insert into corte_permiso_estado(maquina,permiso,bloquearia,causa,detalle,desde,actualizado) values (m,permiso,v_blq,causa,d,coalesce(case when v_old.bloquearia is distinct from v_blq then v_now end, v_old.desde, v_now),v_now)
        on conflict (maquina) do update set permiso=excluded.permiso, bloquearia=excluded.bloquearia, causa=excluded.causa, detalle=excluded.detalle, desde=excluded.desde, actualizado=excluded.actualizado;
    end if;
    return next;
  end loop;
end $$;
grant execute on function public.corte_permiso_en(boolean, timestamptz) to anon, authenticated;
-- la de siempre (la que lee la PC del registrador y la tablet) queda como atajo «ahora»
create or replace function public.corte_permiso(p_registrar boolean default false)
returns table(maquina int, permiso boolean, bloquearia boolean, causa text, detalle text, desde timestamptz, modo text)
language sql security definer set search_path = public as $$ select * from public.corte_permiso_en(p_registrar, null) $$;
grant execute on function public.corte_permiso(boolean) to anon, authenticated;

-- PIN de encargado: habilita la máquina N minutos aunque falte algo. El PIN se guarda con hash en configuracion (corte_pin_hash).
create or replace function public.corte_permiso_habilitar(p_maquina int, p_pin text, p_minutos int default 30, p_motivo text default null)
returns boolean language plpgsql security definer set search_path = public as $$
declare h text := (select valor from configuracion where clave='corte_pin_hash');
begin
  if h is null or encode(extensions.digest(coalesce(p_pin,''),'sha256'),'hex') <> h then return false; end if;
  insert into corte_permiso_pin(maquina,hasta,quien,motivo) values (p_maquina, now() + make_interval(mins => least(greatest(coalesce(p_minutos,30),5),120)), 'encargado', p_motivo);
  insert into corte_bloqueos(maquina,evento,causa,detalle,modo) values (p_maquina,'pin',null,coalesce(p_motivo,'')||' · '||p_minutos||' min',(select valor from configuracion where clave='corte_bloqueo_modo'));
  return true;
end $$;
grant execute on function public.corte_permiso_habilitar(int,text,int,text) to anon, authenticated;
