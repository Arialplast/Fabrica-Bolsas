const fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8');
const i=s.indexOf('function _remitoLineasAgrupadas(');const j=s.indexOf('\nfunction ',i+5);
eval(s.slice(i,j));
const r=_remitoLineasAgrupadas([{producto_id:210,cantidad_paquetes:10000,cantidad_unidades:10000},{producto_id:222,cantidad_paquetes:5000,cantidad_unidades:5000},{producto_id:210,cantidad_paquetes:2000,cantidad_unidades:2000},{producto_id:222,cantidad_paquetes:800,cantidad_unidades:800}]);
const ok=r.length===2&&r[0].producto_id===210&&r[0].cantidad_paquetes===12000&&r[1].cantidad_paquetes===5800;
console.log(ok?'OK remito_agrupado':'FAIL remito_agrupado',JSON.stringify(r));process.exit(ok?0:1);
