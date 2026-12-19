// 17e: TEEP en 📊 OEE de corte — franja «Día completo», cascada desde el calendario, OEE+TEEP por día, TEEP por cortadora
const fs=require('fs');const src=fs.readFileSync(process.argv[2]||'fabrica_bolsas_v6.html','utf8');
let ok=0,bad=0;const t=(n,c)=>{if(c){ok++;console.log('ok  '+n);}else{bad++;console.log('MAL '+n);}};
// cálculo: el bloque de _oeeCorte trae cal/U/teep
const cuerpo=src.slice(src.indexOf('function _oeeCorte(){'),src.indexOf('function _oeeMotivoCorte'));
t('calendario por día',/porDia\[dia\(i\)\]\.cal\+=OEEC_MAQS\.length/.test(cuerpo));
t('TEEP = carga × OEE',/const teep=\(U!=null&&oee!=null\)\?U\*(\(asis==null\?1:asis\)\*)?oee:null/.test(cuerpo));
// render con un resultado armado a mano
Object.assign(global,{escapeHtml:x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;'),localDate:()=>'2026-12-16',
  _dkFecha:d=>String(d).slice(8,10)+'/'+String(d).slice(5,7),_cvvMaqNom:m=>'CORTE-0'+m,OEEC_MAQS:[1,2],OEEC_REF_DIAS:14,
  OEE_MIN_PARADA:5,_oeeCostoCausas:()=>[],C:{productos:[]},barChart:()=>'',_oeeMotivoCorte:()=>null,_dkKpis:it=>it.map(k=>'['+k.l+'='+k.v+'|'+(k.s||'')+']').join('')});
const N=2*1440,cal=N*2,disp=1440,cut=1080;const A=cut/disp,P=.9,Q=.98,U=disp/cal;
global.OEE={dias:2,c:{dia:'2026-12-16',pistas:[]}};
global._oeeCorte=()=>({cal,U,teep:U*A*P*Q,N,disp,pres:900,cut,cutFuera:0,g:50000,gRef:55555,A,P,Q,oee:A*P*Q,impMin:0,kgOK:900,kgScrap:18,micro:0,PAR:[],t0:0,
  M:{1:{cut:600,cutFuera:0,g:28000,gRef:31000,porProd:{}},2:{cut:480,cutFuera:0,g:22000,gRef:24555,porProd:{}}},
  porDia:[{fs:'2026-12-15',cal:2880,disp:720,cut:560,g:25000,gRef:27000},{fs:'2026-12-16',cal:2880,disp:720,cut:520,g:25000,gRef:28555}]});
const i0=src.indexOf('// ===== 17f: TABLERO DE GESTIÓN');const i1=src.indexOf('\nfunction _oeeRenderImp')>i0?src.indexOf('\nfunction _oeeRenderImp'):src.indexOf('\n}\n',src.indexOf('function _oeeRenderCorte'))+2;
let blk=src.slice(i0,src.indexOf('\n}\n',src.indexOf('function _oeeRenderCorte'))+2).replace(/^function (\w+)/gm,'global.$1=function $1');eval(blk);
const body={innerHTML:''};_oeeRenderCorte(body,'');const h=body.innerHTML;if(process.env.OUT)fs.writeFileSync(process.env.OUT,h);
const pc=v=>Math.round(v*100)+' %';
t('tablero de gestión arriba y detalle del OEE debajo',h.indexOf('Tablero de gestión de corte')>=0&&h.indexOf('Tablero de gestión de corte')<h.indexOf('Detalle del OEE'));
t('cadena capacidad → carga → OEE → TEEP',/Capacidad[\s\S]*Carga del plan[\s\S]*OEE · cómo se trabaja[\s\S]*TEEP · resultado/.test(h));
t('lectura: OEE 66 % y carga 25 % → Bien · sobra máquina',h.includes('Bien · sobra máquina'));
t('palanca turnos: +300 % de bolsas',h.includes('+300 % de bolsas'));
t('17g: OEE 66 % ya supera la meta demostrada (65 % con pocos días): no promete «a 85 %»',!h.includes('a <b>85 %')&&!h.includes('+28 % de bolsas'));
t('17g: sin Plan abierto invita a abrirlo para ver hasta dónde sirve',h.includes('Plan de 8 semanas'));
t('tabla día por día con total',h.includes('Total 2 días')&&(h.match(/<tr>/g)||[]).length>=2);
t('TEEP total = '+pc(U*A*P*Q),h.includes('<div class="cg-v">'+pc(U*A*P*Q)+'</div>'));
t('cascada arranca en el calendario (96 h)',/del calendario \(24 h × 2 cortadoras\)[\s\S]*?<b>96 h<\/b>/.test(h));
t('gráfico con barras OEE y línea TEEP',h.includes('aria-label="OEE y TEEP de corte por día"')&&h.includes('<polyline'));
t('TEEP por cortadora (CORTE-01 = '+pc(600/N*Math.min(1,28000/31000)*Q)+')',h.includes('<td style="font-weight:600">'+pc(600/N*Math.min(1,28000/31000)*Q)+'</td>'));
console.log(ok+' ok, '+bad+' mal');process.exit(bad?1:0);
