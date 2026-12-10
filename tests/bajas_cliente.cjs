// 10c: remito y pedido no aceptan productos dados de baja para el cliente (caso real AGUACA MANA, 10/12/2026)
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');let f=0;const A=(c,m)=>{if(!c){f++;console.log('✗ '+m);}};
const blk=n=>{const i=src.indexOf('function '+n+'(');if(i<0)throw new Error('falta '+n);return src.slice(i,src.indexOf('\n}\n',i)+2);};
const line=n=>{const i=src.indexOf('function '+n+'(');if(i<0)throw new Error('falta '+n);return src.slice(i,src.indexOf('\n',i)+1);};
global.C={};
eval(line('_cpBajaDe')+line('_cpBajaVigente')+blk('_aumProdsDeClienteTodo')+blk('_cliBajaVig')+blk('_prodMedColor')+blk('_cliBajaReemplazo')+blk('_cliBajasEnLineas')+blk('_cliBajasTexto'));
const P=(id,codigo,descripcion,empaque_id)=>({id,codigo,descripcion,empaque_id});
C.productos=[P(125,'00492','BOLSA RESIDUO GRANEL NEGRA 60X90 MAX ARIAL X 1UND',2),P(9,'00049','BOLSA RESIDUO GRANEL NEGRA 60X90  ARIAL X 1UND',2),
  P(150,'00508','BOLSA RESIDUO GRANEL NEGRA 60X90 DIS X 50UND',4),P(10,'00073','BOLSA RESIDUO GRANEL ROJA 60X90  ARIAL X 1UND',2),
  P(127,'00494','BOLSA RESIDUO GRANEL NEGRA 45X60 MAX ARIAL X 1UND',2),P(69,'00047','BOLSA RESIDUO GRANEL NEGRA 45X60  ARIAL X 1UND',2),
  P(42,'00437','BOLSA RESIDUO GRANEL ROJA 45X60  ARIAL X 1UND BIO',2),P(65,'00057','BOLSA RESIDUO GRANEL VERDE 90X120  POLIPLAST X 1UND',2),
  P(54,'00065','BOLSA RESIDUO GRANEL ROJA 50X70 POLIPLAST X 1UND',2),P(124,'00072','BOLSA RESIDUO GRANEL ROJA 50X70  ARIAL X 1UND',2)];
C.cli_bajas=[{cliente_id:1,producto_id:125,desde:'2026-12-07'},{cliente_id:1,producto_id:127,desde:'2026-12-04'},{cliente_id:1,producto_id:54,desde:'2026-12-04'}];
C.cli_precios_esp=[125,9,150,10,127,69,42,65,54,124].map(pid=>({cliente_id:1,producto_id:pid,precio_paquete_final:{9:45.44,69:23.21,124:36.43,150:2720}[pid]||1}));
const hoy=new Date();const iso=d=>d.toISOString().slice(0,10);
const hace=n=>iso(new Date(hoy.getTime()-n*86400000));
C.pedidos=[{cliente_id:1,estado:'Entregado',fecha_pedido:hace(100),pedido_lineas:[{producto_id:125,cantidad:30000},{producto_id:127,cantidad:50000}]},
           {cliente_id:1,estado:'Entregado',fecha_pedido:hace(40),pedido_lineas:[{producto_id:69,cantidad:50000},{producto_id:9,cantidad:30000}]}];
// 1) el remito del 10/12: 00492 bloqueada, el resto pasa
let B=_cliBajasEnLineas(1,[125,42,69,65]);
A(B.length===1&&B[0].prod.codigo==='00492','REM-00871 original: sólo la 00492 está dada de baja ('+B.map(x=>x.prod.codigo)+')');
A(B[0].rep&&B[0].rep.prod.codigo==='00049'&&B[0].rep.precio===45.44,'propone la 00049 de su lista a $45,44 (no la DIS x50 ni la roja)');
A(_cliBajasEnLineas(1,[9,42,69,65]).length===0,'el remito corregido pasa');
// 2) MAX 45x60 → 00047; 00065 → 00072
B=_cliBajasEnLineas(1,[127,54,127]);
A(B.length===2,'no repite productos');
A(B.find(x=>x.prod.codigo==='00494').rep.prod.codigo==='00047','00494 → 00047');
A(B.find(x=>x.prod.codigo==='00065').rep.prod.codigo==='00072','00065 roja 50x70 → 00072 roja 50x70 (mismo color)');
// 3) si lo volvió a pedir DESPUÉS de la baja (vuelta a propósito), ya no se bloquea
C.pedidos.push({cliente_id:1,estado:'Confirmado',fecha_pedido:'2099-01-01',pedido_lineas:[{producto_id:125,cantidad:1}]});
C.cli_bajas.forEach(b=>{});A(_cliBajaVig(1,125)===null||String(_cliBajaVig(1,125).desde)>='2099','compra posterior a la baja: vuelve a su lista');
C.pedidos.pop();
// 4) otro cliente: la baja de Aguacamana no le afecta
A(_cliBajasEnLineas(22,[125]).length===0,'la baja es por cliente');
// 5) sin reemplazo posible lo dice
C.cli_precios_esp=C.cli_precios_esp.filter(e=>e.producto_id!==9);
B=_cliBajasEnLineas(1,[125]);A(B.length===1&&B[0].rep===null,'sin 60x90 negra en su lista: rep null');
A(/no encontré en su lista/.test(_cliBajasTexto('AGUACA MANA SA',B)),'el aviso lo dice');
A(/Volver a su lista/.test(_cliBajasTexto('X',B)),'el aviso explica cómo venderlo igual');
// 6) el candado está puesto en los dos guardados
A(/_cliBajasEnLineas\(cliId,lineasRemito\.map/.test(blk('guardarRemito')),'guardarRemito usa el candado');
A(/_cliBajasEnLineas\(cliId,\(_pedLineas/.test(blk('guardarPedidoFinal')),'guardarPedidoFinal usa el candado');
console.log(f?('FALLÓ '+f):'OK bajas_cliente');process.exit(f?1:0);
