// 05e: el pedido nuevo aplica el ajuste de la condición de pago al precio que corresponde
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
let sel=null;global.document={getElementById:id=>id==='np-condv'?sel:null};global.r2=v=>Math.round(v*100)/100;
global._cvCond=()=>({escala:[{n:'Contado',a:-2},{n:'A 30 días',a:0},{n:'A 45 días',a:1},{n:'A 60 días',a:2}]});
global.getPrecioVenta=()=>({precio_paquete:1000,precio_kg:3500,fuente:'especial'});
const pick=name=>src.match(new RegExp('function '+name+'\\([^)]*\\)\\{[^\\n]*(?:\\n  [^\\n]*)*'))[0];
eval(pick('_npCondIdx').replace('function _npCondIdx','global._npCondIdx=function'));eval(pick('_npCondFactor').replace('function _npCondFactor','global._npCondFactor=function'));
const pv=eval('('+pick('_npPV')+')');
sel=null;A(pv(1,1).precio_paquete===1000,'sin condición elegida: precio de lista');
sel={value:'0'};A(pv(1,1).precio_paquete===980&&pv(1,1).precio_kg===3430,'contado: −2 %');
sel={value:'1'};A(pv(1,1).precio_paquete===1000,'30 días: lista');
sel={value:'3'};A(pv(1,1).precio_paquete===1020&&pv(1,1).fuente==='especial','60 días: +2 % (sigue siendo su precio especial)');
A(/function sugerirPrecioLinea[\s\S]{0,200}_npPV\(prodId,cliId\)/.test(src),'la sugerencia del renglón usa el precio con la condición');
A(/function _pxDePedido[\s\S]{0,200}_npPV\(l\.producto_id,cliId\)/.test(src)&&/function _npOficialTxt[^\n]*_npPV\(/.test(src),'el control de «precio distinto» compara contra el precio con la condición (no salta por el ajuste)');
A(/notas_internas:'Condición de pago: '/.test(src),'la condición queda escrita en el pedido');
console.log('✓ condicion_pedido '+n+' ok');
// 05f: comisión sobre precio de lista
{const pick2=name=>src.match(new RegExp('function '+name+'\\([^)]*\\)\\{[^\\n]*(?:\\n  [^\\n]*)*'))[0];
 global._cvPctConDesc=eval('('+pick2('_cvPctConDesc')+')');let cond=null;
 global._cvDe=()=>({vend:1,desc:0});global._lcomDe=()=>({pct:10});global._cvCliCond=()=>cond;
 const pd=eval('('+pick2('_cvPctDe')+')');
 cond={a:-2};const c=pd(5);if(Math.abs(c-10.2)>0.01){console.error('✗ contado: '+c);process.exit(1);}
 const cobr=980,com=cobr*c/100;if(Math.abs(com-100)>0.2){console.error('✗ comisión contado '+com);process.exit(1);}
 cond={a:0};if(pd(5)!==10){console.error('✗ 30 días');process.exit(1);}
 cond={a:2};if(Math.abs(pd(5)*1020/100-100)>0.2){console.error('✗ 60 días');process.exit(1);}
 console.log('✓ comisión sobre lista: contado 10,2 % de lo cobrado = 10 % de la lista');}
