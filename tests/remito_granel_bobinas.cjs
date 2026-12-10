// 10d: remito de venta por kilo (REM-00874 Palazzo, 13 bobinas): lista de bobinas con kg, bultos = bobinas.
const fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8');
const fn=n=>{const i=s.indexOf('function '+n+'(');if(i<0)throw n;let j=s.indexOf('\nfunction ',i+5);const k=s.indexOf('\n// ',i+5);return s.slice(i,j);};
let out=[];
const C={productos:[{id:48,codigo:'00309',descripcion:'BOBINA RESIDUO GRANEL CARAMELO 90 60MIC X 1 KGRS',paquetes_por_bolson:200},{id:210,codigo:'00210',descripcion:'ROJO',paquetes_por_bolson:1000}],
  bobinas_prod:[{id:9367,numero_bobina:'BOB-09367'},{id:9368,numero_bobina:'BOB-09368'}],bobinas_hist:[],clientes:[],pedidos:[]};
const escapeHtml=x=>String(x);const getCfg=(k,d)=>d;const _REM_LOGO_ARIAL='';
const _imprimirHTML=h=>out.push(h);let PL='informal';const planoRemito=()=>PL;
const getPaqBolsonAplicable=()=>null;
let _imprimirRemito_trajo=false;let sb;const _REM_BOB={};
eval(['_prodDoc','_remBobNro','_remKg','_remBobinasHTML','_remitoLineasAgrupadas','imprimirRemito','_remitoFormalHTML','_remFmtCuit','_remNumeroFormal','_remFmtFecha','_remIvaTexto'].map(fn).join('\n'));
const kg=[32.81,31.45,31.4,32.56,32.96,31.87,33.46,33.26,32.5,32.41,25.9,31.37,35.65],ids=[9367,9368,9372,9373,9375,9376,9380,9382,9385,9386,9389,9390,9392];
C.remitos=[{id:879,numero_remito:'REM-00874',cliente:'PALAZZO PABLO',fecha:'2026-12-10',remito_lineas:ids.map((b,i)=>({producto_id:48,bobina_producida_id:b,kg_reales:kg[i],cantidad_paquetes:Math.round(kg[i]),cantidad_unidades:Math.round(kg[i])}))
  .concat([{producto_id:210,cantidad_paquetes:10000,cantidad_unidades:10000},{producto_id:210,cantidad_paquetes:2000,cantidad_unidades:2000}])}];
let ok=true;const chk=(c,m)=>{if(!c){ok=false;console.log('FAIL',m);}};
imprimirRemito(879);const h=out.pop();if(process.env.DUMP)fs.writeFileSync(process.env.DUMP,h.replace(/<scr[\s\S]*?<\/script>/,''));
const tot=kg.reduce((a,b)=>a+b,0);
chk(/BOB-09367/.test(h)&&/BOB-09368/.test(h)&&/#9392/.test(h),'lista de bobinas');
chk(h.includes('13 bobinas · '+tot.toLocaleString('es-AR',{minimumFractionDigits:2,maximumFractionDigits:2})+' kg'),'total kg bobinas');
chk(/Total bultos<\/div><div class="total-num">25</.test(h),'bultos = 13 bobinas + 12 bultos');
chk(/Total paquetes<\/div><div class="total-num">12\.000</.test(h),'paquetes sin granel');
chk(!/>200</.test(h),'no muestra paq/bulto 200 en granel');
PL='formal';imprimirRemito(879);const f=out.pop();
chk(/417,60 kg/.test(f)&&/BOB-09368/.test(f)&&/Total bultos<\/td><td class="c-bul">25</.test(f),'formal');
sb={from:()=>({select:()=>({in:(c,ids)=>Promise.resolve({data:ids.map(i=>({id:i,numero_bobina:'BOB-0'+i}))})})})};
PL='informal';out=[];imprimirRemito(879);chk(out.length===0,'espera a la base');
setTimeout(()=>{const h2=out.pop()||'';chk(/BOB-09392/.test(h2)&&!/#93/.test(h2),'trae los números de la base');
console.log(ok?'OK remito_granel_bobinas':'FAIL remito_granel_bobinas');process.exit(ok?0:1);},50);
