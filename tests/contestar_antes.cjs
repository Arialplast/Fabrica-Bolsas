// 08b: las preguntas de la estación frenan el paso siguiente (pedido de German 08/12)
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
const pick=name=>{const m=src.match(new RegExp('(?:async )?function '+name+'\\([^)]*\\)\\{[^\\n]*(?:\\n  [^\\n]*)*\\n\\}'))||src.match(new RegExp('function '+name+'\\([^)]*\\)\\{[^\\n]*\\}(?=\\s*(//[^\\n]*)?\\n)'));if(!m)throw new Error('no está '+name);return m[0];};
const def=name=>eval('global.'+name+'='+pick(name).replace(/^(async )?function \w+/,(x,a)=>(a||'')+'function'));
global.PAR_BLOQ_MIN={corte:20,extrusion:10};global.OEEC_MAQS=[1,2];
global.PAR_BLOQ_CORTE_H=3;global._eeTurnoIni=()=>new Date(Date.now()-3600000);
['_parBloqueantes','_parBloqDesde','_parFrenaCorte','_eeFrenaCarga','_parBloqSeguir'].forEach(def);
// umbrales
A(_parBloqueantes('corte',[{min:19},{min:21}]).length===1,'corte: frena sólo más de 20 min');
A(_parBloqueantes('extrusion',[{min:9},{min:12},{min:40}]).length===2,'extrusión: frena más de 10 min');
A(_parBloqueantes('corte',null).length===0,'sin datos no frena');
const H=Date.now();A(_parBloqueantes('extrusion',[{min:30,hasta:new Date(H-5*3600000).toISOString()},{min:30,hasta:new Date(H).toISOString()}],H-3600000).length===1,'una parada del turno anterior no frena al que entró');
A(_parBloqDesde('corte')<=Date.now()-3*3600000+1000,'corte: últimas 3 h');
// corte: frena el escaneo, lo guarda, y si no hay parada pendiente sigue
let modal=null,pend=[],cargas=0;
global.window={_pcorteMaquinaId:1};global.PARQ={corte:{maq:1}};
global._pcorteParCargar=async()=>{cargas++;};global._parPendCorte=()=>pend;
global._parPregHtml=(a,m,b)=>'preg '+b.length;global._parBloqModal=(t,h)=>{modal=h;};
global.console.warn=()=>{};
(async()=>{
  pend=[{min:35,k:'x'}];A(await _parFrenaCorte('BOB-1')===true&&window._parScanPend==='BOB-1'&&modal==='preg 1'&&cargas===1,'parada de 35 min sin motivo: frena el escaneo y lo guarda (con datos frescos)');
  pend=[{min:8}];modal=null;window._parScanPend=null;A(await _parFrenaCorte('BOB-2')===false&&modal===null,'parada corta: no frena');
  window._pcorteMaquinaId=3;pend=[{min:60}];A(await _parFrenaCorte('BOB-3')===false,'impresora / máquina sin golpes: no frena');window._pcorteMaquinaId=1;
  global._parPendCorte=()=>{throw new Error('x');};A(await _parFrenaCorte('BOB-4')===false,'si falla la cuenta no frena (nunca dejar sin cargar)');
  // al contestar, sigue solo con el escaneo guardado
  let reproc=null,abierto=true;global._parPendCorte=()=>[];global._pcorteProcesarEscaneo=r=>{reproc=r;};
  global.document={getElementById:id=>id==='parbloq-modal'&&abierto?{remove(){abierto=false;}}:(id==='pcorte-pistola-input'?{focus(){}}:null)};
  global.setTimeout=f=>f();window._parScanPend='BOB-9';_parBloqSeguir('corte');
  A(reproc==='BOB-9'&&!abierto&&window._parScanPend===null,'contestado el motivo, se procesa el escaneo que había quedado');
  // extrusión: carga atrasada y error de datos no frenan
  global._cbRetroActivo=()=>true;global.C={extrusoras:[{id:1,nombre:'EXT-01'}]};A(await _eeFrenaCarga(1)===false,'carga atrasada: no frena');
  global._cbRetroActivo=()=>false;global._eeDatos=async()=>{throw new Error('sin red');};A(await _eeFrenaCarga(1)===false,'sin datos: no frena');
  global._eeDatos=async()=>({});global.EST={datos:{}};global._eeFrenos=()=>({paradas:[{min:15}],alarma:null});global._eeFrenosHtml=()=>'filtro?';modal=null;
  A(await _eeFrenaCarga(1)===true&&modal==='filtro?','extrusión: parada de 15 min sin motivo frena el registro');
  global._eeFrenos=()=>({paradas:[],alarma:null});A(await _eeFrenaCarga(1)===false,'sin pendientes: registra');
  // ganchos y textos
  A(/async function _pcorteProcesarEscaneo\(raw\)\{\n  if\(typeof _parFrenaCorte==='function'&&await _parFrenaCorte\(raw\)\)return;/.test(src),'el escaneo de corte pasa por el freno');
  A(/await _eeFrenaCarga\(extId\)\)\{msg\.className='msg-err'/.test(src),'registrar bobina pasa por el freno');
  A(/if\(PAR_MOT_DET\[mot\]&&det==null\)\{_parOtroPedir/.test(src)&&/const PAR_MOT_DET=\{'Otro':/.test(src),'«Otro» (y las roturas, 10a) piden el detalle');
  A(/'Cambio de filtro','Limpieza'/.test(src),'cambio de filtro es un motivo aparte');
  A(/onclick="parResp\(\\''\+area\+'\\','\+maqId\+','\+i\+',\\''\+p\.k\+'\\'\)"/.test(src),'el botón contesta la parada que se muestra (no otra)');
  console.log('✓ contestar_antes '+n+' ok');
})().catch(e=>{console.error('✗',e);process.exit(1);});
