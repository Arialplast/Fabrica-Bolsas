// 18b: el $/kWh y el reparto de la luz sólo usan facturas de consumo (servicios), no el impuesto al débito que nombra a EDELAP
const fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8');
const i=s.indexOf('function _eneFacturasEdelap(');const src=s.slice(i,s.indexOf('\nfunction ',i+5));
global.C={proveedores:[{id:1,nombre:'EDELAP'}],compras_gastos:[
 {id:1218,proveedor_id:1,categoria:'servicios',afecta_resultado:true,fecha:'2026-11-06',descripcion:'EDELAP ciclo 2026-11'},
 {id:1388,proveedor_id:null,categoria:'impuestos',afecta_resultado:true,fecha:'2026-11-26',descripcion:'IMP. DEB. LEY 25413 (planes ARCA + EDELAP)'},
 {id:1304,proveedor_id:1,categoria:'financiero',afecta_resultado:true,fecha:'2026-11-26',descripcion:'Recargo EDELAP'},
 {id:857,proveedor_id:1,categoria:'multas',afecta_resultado:false,fecha:'2026-09-02',descripcion:'MULTA EDELAP'}]};
eval('global._eneFacturasEdelap='+src.replace(/^function _eneFacturasEdelap/,'function'));
const ids=_eneFacturasEdelap().map(c=>c.id);let ok=true;const A=(v,m)=>{if(!v){ok=false;console.log('✗',m,ids);}};
A(JSON.stringify(ids)==='[1218]','sólo la factura de consumo');
A(/filaCasc\('⚡ Energía del mes',eneA/.test(s),'renglón de energía en el resultado');
A(/const opNoEneA=r2\(opRealA-eneA\)/.test(s)&&/const gastosTotalesA=r2\(fijosA\+clA\.monto\+gastosOpA\+/.test(s),'el total sigue igual (la luz sale de lo operativo)');
A(/try\{if\(typeof _eneAutoCargar==='function'\)await _eneAutoCargar\(\);\}catch\(e\)\{\}\n  \/\/ 1\) Ventas con costo real/.test(s),'el resultado espera la energía');
console.log(ok?'OK energia_resultado_18b':'FAIL energia_resultado_18b');process.exit(ok?0:1);
