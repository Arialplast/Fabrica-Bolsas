// 04f: cartas de precios agrupadas (Poliplast con funda, Arial con funda, rollos, granel; negras antes que verdes) y por medida
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
const b=src.slice(src.indexOf('function _cartaClase('),src.indexOf('function _cartaOrden('));const ev=eval('(()=>{'+b+';return {_cartaGrupos};})()');
const D=[['00396','BOLSA RESIDUO NEGRA 90X120 ARIAL X10UND',10],['00001','BOLSA RESIDUO NEGRA 45X60  POLIPLAST X 20UND',20],['00492','BOLSA RESIDUO GRANEL NEGRA 60X90 MAX ARIAL X 1UND',1],
 ['00003','BOLSA RESIDUO NEGRA 60X90  POLIPLAST X 10UND',10],['00002','BOLSARESIDUO NEGRA 50X70 POLIPLAST X20UND',20],['00019','BOLSA RESIDUO VERDE 45X60  POLIPLAST X 20UND',20],
 ['00008','BOLSA RESIDUO NEGRA 45X60  ARIAL X 20UND',20],['00015','BOLSA RESIDUO NEGRA ROLLO 60X90  POLIPLAST X 20UND',25],['00016','BOLSA RESIDUO NEGRA ROLLO 45X60 ARIAL X30UND',30],
 ['00047','BOLSA RESIDUO GRANEL NEGRA 45X60  ARIAL X 1UND',1],['00059','BOLSA RESIDUO GRANEL VERDE 45X60  ARIAL X 1UND',1],['00073','BOLSA RESIDUO GRANEL ROJA 60X90  ARIAL X 1UND',1],
 ['00493','BOLSA RESIDUO GRANEL ROJA 60X90 MAX ARIAL X 1UND',1],['00025','BOLSA RESIDUO VERDE 45X60  ARIAL X 20UND',20],['00004','BOLSA ESCOMBRO NEGRA 60X90 POLIPLAST X10 UND',10]];
const F=D.map(([c,d,u],i)=>({p:{id:i,codigo:c,descripcion:d},upq:u}));
const G=ev._cartaGrupos(F);const nom=G.map(g=>g.g);
A(nom.join('|')==='Poliplast con funda · negras|Poliplast con funda · verdes|Arial con funda · negras|Arial con funda · verdes|Rollos · Poliplast|Rollos · Arial|Granel · negras|Granel · verdes|Granel · rojas','grupos en el orden pedido: Poliplast con funda, Arial, rollos, granel; negras primero');
A(G[0].items.map(x=>x.p.codigo).join()==='00001,00002,00003,00004','dentro del grupo, por medida 45 → 50 → 60');
A(G[6].items.map(x=>x.p.codigo).join()==='00047,00492'&&G[8].items.map(x=>x.p.codigo).join()==='00073,00493','granel por medida y la MAX después de la común');
A(/return _cartaOrden\(F\);/.test(src),'la carta del cliente y la lista de comisión salen en este orden');
A(ev._cartaGrupos([{p:{id:1,codigo:'00094',descripcion:'BOLSA RESIDUO GRANEL VERDE 50X70  POLIPLAST X 50UND'},upq:50}])[0].g==='Granel en paquete de 50 · Poliplast','el granel en paquete de 50 va aparte, no con las de funda');
console.log('✓ carta_grupos '+n+' ok');
