// 04b: lista atada para vender a comisión — sale del precio de cliente ÷ (1 − comisión), con piso y redondeo hacia arriba
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
const red=eval('('+src.match(/function _cartaRedondeo\(v\)\{[^\n]*\}/)[0]+')');global._cartaRedondeo=red;
const calc=eval('('+src.match(/function _lcomCalc\(filas,R,kgPaqDe\)\{[\s\S]*?\n  return out;\n\}/)[0]+')');
const P=(id,kgPaq)=>({id,codigo:'0'+id,descripcion:'p'+id,_k:kgPaq});const k=p=>p._k;
const R={activa:true,pct:10,piso_kg:3200,redondeo:10,excluir:[],pct_prod:{}};
// 00492 granel 14,2 g a $ 3.200/kg → lista 3.200/0,9 = 3.555,6 → 3.560 ; $/bolsa 50,55
let F=calc([{p:P(1,.0142),pp:45.44,upq:1}],R,k);
A(F.length===1&&F[0].listaPaq===50.5,'3.200/kg × 14,2 g ÷ 0,90 = 50,49 → redondea hacia arriba a $ 50,50 la bolsa');
A(F[0].listaKg*0.9>=F[0].queda&&F[0].listaKg*0.9-F[0].queda<10,'lo que nos queda con la comisión nunca baja de su precio de cliente (y el redondeo agrega poco)');
// su precio debajo del piso: la lista usa el piso y avisa (comprar y revender le dejaría más)
F=calc([{p:P(2,.0142),pp:42.49,upq:1}],R,k);
A(F[0].bajoPiso&&F[0].queda===3200&&F[0].listaPaq===50.5,'precio de cliente 2.992 < piso: la lista sale del piso y queda marcado');
// sin piso: sale de su precio; 3.315 ÷ 0,9 = 3.683,3 → 3.690
F=calc([{p:P(3,.007),pp:3315*.007,upq:1}],Object.assign({},R,{piso_kg:0}),k);
A(F[0].listaPaq===25.8&&!F[0].bajoPiso,'sin piso usa su precio de cliente (3.315 × 7 g ÷ 0,9 = 25,78 → 25,80)');
// exacto: no sube un escalón de más por coma flotante (2.880 ÷ 0,9 = 3.200 justo)
F=calc([{p:P(4,1),pp:2880,upq:1}],Object.assign({},R,{piso_kg:0}),k);A(F[0].listaPaq===3200,'un cociente exacto no redondea de más');
// paquete x20 de 7 g: 3.225 → 3.590/kg, 0,14 kg el paquete → 502,60
F=calc([{p:P(5,.14),pp:451.5,upq:20,bul:50}],R,k);A(F[0].listaPaq===502&&F[0].bul===50,'paquete: precio por paquete con su peso');
// excluidos, comisión por producto, sin peso o sin precio
F=calc([{p:P(6,.01),pp:33,upq:1},{p:P(7,.01),pp:33,upq:1},{p:P(8,0),pp:33,upq:1},{p:P(9,.01),pp:0,upq:1}],Object.assign({},R,{piso_kg:0,excluir:[6],pct_prod:{7:5}}),k);
A(F.length===1&&F[0].p.id===7&&F[0].pct===5&&F[0].listaPaq===34.8,'excluye los marcados, respeta la comisión por producto (5 %: 33 ÷ 0,95 = 34,74 → 34,80) y salta los sin peso o sin precio');
A(calc([{p:P(1,.01),pp:33,upq:1}],Object.assign({},R,{pct:60}),k).length===0,'una comisión absurda (≥ 50 %) no arma lista');
// cableado: se pinta en Precios → Un cliente, la regla vive en configuracion y no se guardan precios de la lista
A(/<div id="cp-lcom"><\/div>/.test(src)&&/_cpCondPintar\(cliId\);\n  try\{_lcomPintar\(cliId\);/.test(src),'el bloque aparece en 💲 Precios → 👤 Un cliente');
A(/clave:'listas_comision',valor/.test(src)&&!/from\('lista_precios_items'\)[^\n]{0,200}lcom/.test(src),'guarda sólo la regla (configuracion), nunca precios');
A(/function lcomGuardar[\s\S]{0,900}pedirAdminYEjecutar/.test(src),'cambiar la regla pide clave de administrador');
A(/_lcomDe\(cliId\)\?'<button[^\n]*lcomLista\(/.test(src),'la carta del cliente ofrece la lista para vender a comisión');
console.log('✓ lcom_lista_atada '+n+' ok');
