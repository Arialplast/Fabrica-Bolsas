// Alarmas de corte por Telegram — corre cada 2 minutos (pg_cron) en el servidor, aunque no haya ninguna PC prendida.
// 19e: parada sin motivo → encargado a los 10 min, dueño a los 20; bobina sin escanear → encargado ya, dueño a los 15.
// Alta: «/alta PALABRA» (dueño) o «/alta PALABRA encargado». «/baja» lo saca. Cierre de la jornada de corte a las 06:05.
import { createClient } from "npm:@supabase/supabase-js@2";
const TOKEN = (Deno.env.get("TELEGRAM_BOT_TOKEN") || "").trim();
const CODIGO = (Deno.env.get("TELEGRAM_CODIGO") || "").trim();
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const MAQS: Record<number, string> = { 1: "CORTE-01", 2: "CORTE-02" };
const tg = async (m: string, p: Record<string, unknown>) => {
  const r = await fetch(`https://api.telegram.org/bot${TOKEN}/${m}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) });
  return await r.json().catch(() => ({}));
};
const estado = async (k: string) => (await sb.from("avisos_estado").select("valor").eq("clave", k).maybeSingle()).data?.valor ?? null;
const setEstado = (k: string, v: string) => sb.from("avisos_estado").upsert({ clave: k, valor: v, actualizado: new Date().toISOString() });
const hhmm = (t: number) => new Date(t - 3 * 3600000).toISOString().slice(11, 16);

const DIAG: Record<string, unknown> = {};
async function altas() {
  const off = parseInt((await estado("tg_offset")) || "0") || 0;
  const u = await tg("getUpdates", { offset: off + 1, timeout: 0, allowed_updates: ["message"] });
  let max = off; DIAG.tg_ok = u.ok; DIAG.tg_desc = u.description || null; DIAG.updates = (u.result || []).length;
  DIAG.textos = (u.result || []).map((x: any) => String(x.message?.text || "").replace(/\s\S+$/, " ***").slice(0, 20));
  for (const x of (u.result || [])) {
    max = Math.max(max, x.update_id);
    const msg = x.message; if (!msg || !msg.chat) continue;
    const txt = String(msg.text || "").trim(); const chat = msg.chat.id;
    const nom = [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(" ") || msg.chat.title || "";
    if (/^\/?alta\b/i.test(txt)) {
      const cod = (txt.split(/\s+/)[1] || "").trim();
      if (CODIGO && cod.toLowerCase() === CODIGO.toLowerCase()) {
        // 19e: «/alta PALABRA encargado» = recibe el primer aviso (10 min); sin rol = dueño (recibe el de 20 min y el cierre)
        const rol = /encargad/i.test(txt.split(/\s+/)[2] || "") ? "encargado" : "duenio";
        await sb.from("telegram_chats").upsert({ chat_id: chat, nombre: nom, activo: true, rol });
        await tg("sendMessage", { chat_id: chat, text: `✅ Listo (${rol === "encargado" ? "encargado: primer aviso a los 10 min" : "dueño: aviso a los 20 min y cierre de jornada"}). Para dejar de recibirlas: /baja` });
      } else await tg("sendMessage", { chat_id: chat, text: "Código incorrecto. Escribí: /alta y la palabra, separados por un espacio." });
    } else if (/^\/?baja\b/i.test(txt)) {
      await sb.from("telegram_chats").update({ activo: false }).eq("chat_id", chat);
      await tg("sendMessage", { chat_id: chat, text: "Listo, no vas a recibir más alarmas." });
    } else await tg("sendMessage", { chat_id: chat, text: "Para recibir las alarmas mandá: /alta CODIGO" });
  }
  if (max > off) await setEstado("tg_offset", String(max));
}

// 19e: escalamiento. Parada sin motivo: a los 10 min al encargado, a los 20 min al dueño (con el nombre del operario y a quién
// ya se avisó). Bobina sin escanear (la detecta corte_permiso con las pistas del PLC 2): al encargado enseguida, al dueño a los 15 min.
// Si no hay encargado dado de alta, el primer aviso va al dueño.
async function chatsDe(rol: string) {
  const L = ((await sb.from("telegram_chats").select("chat_id,rol").eq("activo", true)).data || []) as any[];
  const enc = L.filter((c) => c.rol === "encargado").map((c) => c.chat_id), due = L.filter((c) => c.rol !== "encargado").map((c) => c.chat_id);
  return rol === "encargado" ? (enc.length ? enc : due) : due;
}
async function mandar(clave: string, txt: string, rol: string) {
  const ya = (await sb.from("avisos_enviados").select("clave").eq("clave", clave).maybeSingle()).data; if (ya) return false;
  const ins = await sb.from("avisos_enviados").insert({ clave, texto: txt }); if (ins.error) return false;
  for (const c of await chatsDe(rol)) await tg("sendMessage", { chat_id: c, text: txt });
  return true;
}
async function operarioDe(m: number) {
  const r = (await sb.from("orden_corte_bobinas").select("empleado_id,fecha_asignacion").eq("maquina_id", m).order("fecha_asignacion", { ascending: false }).limit(1)).data?.[0];
  if (!r || !r.empleado_id) return "";
  const e = (await sb.from("empleados").select("apellido_nombre").eq("id", r.empleado_id).maybeSingle()).data;
  return e ? String(e.apellido_nombre || "").split(" ")[0] : "";
}
async function revisar() {
  const ahora = Date.now();
  const esq = (await sb.from("esquemas_turno").select("id,area")).data || [];
  const idsEsq = esq.filter((e: any) => String(e.area || "").toLowerCase().startsWith("confec")).map((e: any) => e.id);
  const emps = ((await sb.from("empleados").select("id,apellido_nombre,activo,esquema_turno_id")).data || []) as any[];
  const act = emps.filter((e: any) => e.activo !== false);
  const ayer = new Date(ahora - 3 * 3600000 - 86400000).toISOString().slice(0, 10);
  const fich = (await sb.from("fichajes").select("empleado_id,fecha,hora,tipo").in("empleado_id", act.map((e: any) => e.id)).gte("fecha", ayer)).data || [];
  const pres: string[] = [];   // cualquiera fichado puede estar cortando (un extrusor que pasa a corte)
  let presCorte = 0;
  for (const e of act) {
    const L = fich.filter((f: any) => f.empleado_id === e.id).map((f: any) => ({ t: new Date(`${f.fecha}T${f.hora}-03:00`).getTime(), tipo: f.tipo }))
      .filter((f) => f.t <= ahora && ahora - f.t < 16 * 3600000).sort((a, b) => a.t - b.t);
    const u = L[L.length - 1]; if (u && u.tipo === "entrada") { pres.push(String(e.apellido_nombre || "").split(" ")[0]); if (idsEsq.includes(e.esquema_turno_id)) presCorte++; }
  }
  if (!pres.length) return { pres: 0 };
  const enviados: string[] = [];
  // bobina sin escanear
  try {
    const P = ((await sb.rpc("corte_permiso", { p_registrar: false })).data || []) as any[];
    for (const r of P) {
      if (r.causa !== "bobina") continue;
      const op = await operarioDe(r.maquina); const k = `bobina|${r.maquina}|${r.desde}`;
      const t0 = `⚠️ ${MAQS[r.maquina]} corta sin escanear. ${r.detalle}${op ? ". Operario: " + op : ""}.`;
      if (await mandar(k, t0, "encargado")) enviados.push(k);
      const ya = (await sb.from("avisos_enviados").select("enviado_at").eq("clave", k).maybeSingle()).data;
      if (ya && ahora - new Date(ya.enviado_at).getTime() >= 15 * 60000) {
        const k2 = k + "|15"; if (await mandar(k2, `🔴 ${MAQS[r.maquina]} sigue cortando sin escanear hace 15 min. ${r.detalle}${op ? ". Operario: " + op : ""}. El encargado ya fue avisado.`, "duenio")) enviados.push(k2);
      }
    }
  } catch (_) { /* sin datos de pistas: no avisa */ }
  // parada sin motivo (en curso)
  const est: { m: number; min: number; id: number; fin: number }[] = [];
  for (const m of Object.keys(MAQS).map(Number)) {
    const t = (await sb.from("corte_tandas").select("id,fin").eq("maquina", m).order("inicio", { ascending: false }).limit(1)).data?.[0];
    if (!t || !t.fin) continue; const fin = new Date(t.fin).getTime();
    est.push({ m, min: (ahora - fin) / 60000, id: t.id, fin });
  }
  const corriendo = est.filter((x) => x.min < 3).length;
  let libres = Math.max(presCorte, 1) - corriendo;
  const paradas = est.filter((x) => x.min >= 10 && x.min <= 180).sort((a, b) => b.min - a.min);
  for (const p of paradas) {
    if (libres <= 0) break;
    const mot = (await sb.from("paradas_motivos").select("id").eq("area", "corte").eq("maquina_id", p.m).gte("desde", new Date(p.fin - 120000).toISOString()).limit(1)).data || [];
    libres--; if (mot.length) continue;
    const op = await operarioDe(p.m);
    const k1 = `corte|${p.m}|${p.id}`;
    if (await mandar(k1, `⚠️ ${MAQS[p.m]} parada hace ${Math.round(p.min)} min sin motivo.${op ? " Operario: " + op + "." : ""} Último golpe: ${hhmm(p.fin)}.`, "encargado")) enviados.push(k1);
    if (p.min >= 20) {
      const k2 = k1 + "|20";
      if (await mandar(k2, `🔴 ${MAQS[p.m]} parada hace ${Math.round(p.min)} min sin motivo.${op ? " Operario: " + op + "." : ""} Último golpe: ${hhmm(p.fin)}. El encargado fue avisado a los 10 min.`, "duenio")) enviados.push(k2);
    }
  }
  if (Math.random() < 0.02) await sb.from("avisos_enviados").delete().lt("enviado_at", new Date(ahora - 14 * 86400000).toISOString());
  return { pres: pres.length, presCorte, corriendo, enviados };
}

// 19b: cierre de la jornada de corte (06 a 06) a las 06:05: metros, kilos y gramaje de las bobinas escaneadas.
// Objetivo 65–75 km por jornada hábil; alerta debajo de 45 km. Sábado y domingo informa sin alerta.
async function cierreJornada() {
  const loc = new Date(Date.now() - 3 * 3600000); const hh = loc.getUTCHours(), mm = loc.getUTCMinutes();
  if (hh !== 6 || mm < 4) return null;
  const hoy = loc.toISOString().slice(0, 10); const clave = `cierre_corte|${hoy}`;
  const ya = (await sb.from("avisos_enviados").select("clave").eq("clave", clave).maybeSingle()).data; if (ya) return null;
  const z = new Date(`${hoy}T06:00:00-03:00`).getTime(), a = z - 86400000;
  const rows = (await sb.from("orden_corte_bobinas").select("metros_usados,maquina_id,bobinas_producidas(kg_reales,metros_reales)").gte("fecha_asignacion", new Date(a).toISOString()).lt("fecha_asignacion", new Date(z).toISOString()).limit(5000)).data || [];
  let m = 0, kg = 0; const pm: Record<string, number> = {};
  for (const r of rows as any[]) { const b = r.bobinas_producidas || {}; const mr = Number(b.metros_reales) || 0, mu = Number(r.metros_usados) || mr, k = Number(b.kg_reales) || 0;
    m += mu; kg += mr > 0 ? k * Math.min(1, mu / mr) : k; pm[r.maquina_id] = (pm[r.maquina_id] || 0) + mu; }
  const dia = new Date(a - 3 * 3600000 + 12 * 3600000).getUTCDay(); const habil = dia >= 1 && dia <= 5;
  const km = m / 1000, gm = m > 0 ? kg / m * 1000 : null; const mez = gm == null ? "" : gm < 18 ? "liviana" : gm > 25 ? "pesada" : "normal";
  const f1 = (x: number) => x.toLocaleString("es-AR", { maximumFractionDigits: 1 });
  const est = !habil ? "📋" : km < 45 ? "🔴" : km < 65 ? "🟡" : "🟢";
  const txt = `${est} Corte jornada ${new Date(a - 3 * 3600000).toISOString().slice(5, 10).split("-").reverse().join("/")} (06 a 06): ${f1(km)} km` + (habil ? ` · objetivo 65–75${km < 45 ? " · ALERTA (menos de 45)" : ""}` : "") +
    `\n${Math.round(kg).toLocaleString("es-AR")} kg · ${gm ? f1(gm) + " g/m (mezcla " + mez + ")" : "sin gramaje"} · ${rows.length} bobinas` +
    `\n${Object.keys(pm).sort().map((k) => "CORTE-0" + k + " " + f1(pm[k] / 1000) + " km").join(" · ")}`;
  const ins = await sb.from("avisos_enviados").insert({ clave, texto: txt }); if (ins.error) return null;
  for (const c of await chatsDe("duenio")) await tg("sendMessage", { chat_id: c, text: txt });
  return clave;
}

Deno.serve(async (req) => {
  const tok = await estado("cron_token");
  if (!tok || req.headers.get("x-cron") !== tok) return new Response("no", { status: 401 });
  if (!TOKEN) return Response.json({ ok: false, motivo: "falta el secreto TELEGRAM_BOT_TOKEN" });
  try { await altas(); let cj = null; try { cj = await cierreJornada(); } catch (_) { cj = null; } const r = await revisar(); if (cj) (r as any).cierre = cj; return Response.json({ ok: true, ...r, ...DIAG, codigo_cargado: CODIGO.length > 0 }); }
  catch (e) { return Response.json({ ok: false, error: String(e) }, { status: 500 }); }
});
