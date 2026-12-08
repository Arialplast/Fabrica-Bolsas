// 05b: cartas de precios con formato claro — grupos por presentación/marca, subgrupo por color, por medida; nombre claro
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
const b=src.slice(src.indexOf('function _cartaInfo('),src.indexOf('const _carta$='));const ev=eval('(()=>{'+b+';return {_cartaInfo,_cartaOrden,_cartaGrupos,_cartaRedondeo};})()');
const D=[['00396','BOLSA RESIDUO NEGRA 90X120 ARIAL X10UND',10],['00001','BOLSA RESIDUO NEGRA 45X60  POLIPLAST X 20UND',20],['00049','BOLSA RESIDUO GRANEL NEGRA 60X90  ARIAL X 1UND',1],
 ['00003','BOLSA RESIDUO NEGRA 60X90  POLIPLAST X 10UND',10],['00002','BOLSARESIDUO NEGRA 50X70 POLIPLAST X20UND',20],['00019','BOLSA RESIDUO VERDE 45X60  POLIPLAST X 20UND',20],
 ['00008','BOLSA RESIDUO NEGRA 45X60  ARIAL X 20UND',20],['00015','BOLSA RESIDUO NEGRA ROLLO 60X90  POLIPLAST X 20UND',25],['00016','BOLSA RESIDUO NEGRA ROLLO 45X60 ARIAL X30UND',30],
 ['00047','BOLSA RESIDUO GRANEL NEGRA 45X60  ARIAL X 1UND',1],['00059','BOLSA RESIDUO GRANEL VERDE 45X60  ARIAL X 1UND',1],['00073','BOLSA RESIDUO GRANEL ROJA 60X90  ARIAL X 1UND',1],
 ['00025','BOLSA RESIDUO VERDE 45X60  ARIAL X 20UND',20],['00004','BOLSA ESCOMBRO NEGRA 60X90 POLIPLAST X10 UND',10],
 ['00515','BOLSA RESIDUO GRANEL VERDE 50X70 DIS X 50UND',50],['00511','BOLSA RESIDUO GRANEL NEGRA 45X60 DIS X 50UND',50],['00508','BOLSA RESIDUO GRANEL NEGRA 60X90 DIS X 50UND',50]];
const F=D.map(([c,d,u],i)=>({p:{id:i,codigo:c,descripcion:d},upq:u}));
const O=ev._cartaOrden(F).map(x=>x.p.codigo).join();
A(O==='00001,00002,00003,00004,00019,00008,00396,00025,00015,00016,00511,00508,00515,00047,00049,00059,00073','orden: Poliplast con funda (negras→verdes) · Arial · rollos · paquete de 50 (negras→verdes) · granel (negras→verdes→rojas), por medida → '+O);
const G=ev._cartaGrupos(F).map(g=>g.g);A(G.join('|')==='Poliplast · paquete con funda|Arial · paquete con funda|Rollos|Paquete de 50 bolsas|Granel · bolsas sueltas por bulto','grupos');
const i49=ev._cartaInfo({codigo:'00049',descripcion:'BOLSA RESIDUO GRANEL NEGRA 60X90  ARIAL X 1UND'},1);
A(i49.medida==='60 × 90'&&i49.nombre==='Bolsa de residuo negra · Arial'&&i49.pres==='Suelta'&&i49.sub==='Negras','nombre claro, medida y presentación para granel');
A(ev._cartaInfo({descripcion:'BOLSARESIDUO NEGRA 50X70 POLIPLAST X20UND'},20).nombre==='Bolsa de residuo negra'&&ev._cartaInfo({descripcion:'BOLSA ESCOMBRO NEGRA 60X90 POLIPLAST X10 UND'},10).nombre==='Bolsa de escombro negra','corrige los errores de tipeo de la ficha y distingue escombro');
A(ev._cartaInfo({descripcion:'BOLSA RESIDUO GRANEL ROJA 60X90 80MIC X 1UND'},1).nombre==='Bolsa de residuo roja · 80 micrones','muestra el espesor cuando la ficha lo dice');
A(ev._cartaInfo({descripcion:'BOLSA RESIDUO NEGRA ROLLO 45X60 ARIAL X30UND'},30).pres==='Rollo de 30','rollos');
A(ev._cartaRedondeo(25.83)===25.9&&ev._cartaRedondeo(603.52)===604&&ev._cartaRedondeo(1445.36)===1450&&ev._cartaRedondeo(1450)===1450,'redondeo hacia arriba a número limpio (10 ctvs · $1 · $10), sin subir lo que ya es redondo');
A(/function lpvImprimir[\s\S]{0,600}_cartaHTML\(/.test(src)&&/function lcomImprimir[\s\S]{0,600}_cartaHTML\(/.test(src),'las dos listas usan el mismo formato');
A(!/function lcomImprimir\(cliId\)\{[\s\S]{0,900}Condiciones de la comisión/.test(src)&&/function lcomCondiciones\(/.test(src),'la hoja para el cliente no lleva las condiciones de la comisión (van aparte)');
console.log('✓ carta_grupos '+n+' ok');
