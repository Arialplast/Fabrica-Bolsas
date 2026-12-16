// 16f: fetch a la base con turno (máx. 6) y reintento en corte por tiempo (57014)
const fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8');
const i=s.indexOf('const _SBF=');const j=s.indexOf('function _gsInstalar(');
let enVuelo=0,maxV=0,llamadas={},avisos=0;const toast=()=>avisos++;const console={warn(){}};
const setTimeout=(f)=>global.setTimeout(f,1);
let modo={};
async function fetch(url,init){llamadas[url]=(llamadas[url]||0)+1;enVuelo++;maxV=Math.max(maxV,enVuelo);await new Promise(r=>global.setTimeout(r,5));enVuelo--;
  const m=modo[url]||'ok';const n=llamadas[url];
  const mk=(st,b)=>({status:st,clone(){return {json:async()=>b};},json:async()=>b});
  if(m==='corte'&&n<=2)return mk(500,{code:'57014'});if(m==='siempre')return mk(500,{code:'57014'});if(m==='otro')return mk(500,{code:'23505'});return mk(200,[]);}
eval(s.slice(i,j).replace('const _SBF=','var _SBF='));
(async()=>{let ok=true;const A=(c,m)=>{if(!c){ok=false;globalThis.console.log('✗',m);}};
  const U=k=>'https://x.supabase.co/rest/v1/'+k;
  await Promise.all(Array.from({length:40},(_,k)=>_sbFetch(U('t'+k),{})));A(maxV<=16&&maxV>6,"nunca más de 16 juntas: "+maxV);
  modo[U('c')]='corte';const r1=await _sbFetch(U('c'),{});A(r1.status===200&&llamadas[U('c')]===3,'se repite el corte por tiempo');
  modo[U('s')]='siempre';const r2=await _sbFetch(U('s'),{});A(r2.status===500&&llamadas[U('s')]===3&&avisos===1,'después de 3 intentos devuelve el error y avisa');
  modo[U('o')]='otro';const r3=await _sbFetch(U('o'),{});A(r3.status===500&&llamadas[U('o')]===1,'otros errores no se repiten');
  maxV=0;await _sbFetch('https://x.supabase.co/storage/v1/obj',{});A(_SBF.activos===0,'storage no usa turno y no quedan turnos tomados');
  globalThis.console.log(ok?'OK sb_fetch_turno':'FAIL sb_fetch_turno');process.exit(ok?0:1);})();
