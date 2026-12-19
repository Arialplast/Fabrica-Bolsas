// 08c: «facturar como» — el atraso de BIO-LIMP sale cortado 10 cm más corto pero
// remito, factura y RV dicen el artículo de la OC (00433 45x60, etc.).
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
const pick=name=>{const m=src.match(new RegExp('(?:async )?function '+name+'\\([^)]*\\)\\{[^\\n]*(?:\\n  [^\\n]*)*\\n\\}'));if(!m)throw new Error('no está '+name);return m[0];};
const def=name=>eval('global.'+name+'='+pick(name).replace(/^(async )?function \w+/,(x,a)=>(a||'')+'function'));
global.r2=x=>Math.round(x*100)/100;global.escapeHtml=s=>String(s).replace(/</g,'&lt;');
['_prodDoc','_facConsolidarRemitos','_eprFacturarComoHTML'].forEach(def);
const P433={id:83,codigo:'00433',descripcion:'BOLSA RESIDUO GRANEL NEGRA 45X60  ARIAL X 1UND BIO',metros_por_bolsa:0.58};
const P433B={id:900,codigo:'00433B',descripcion:'BOLSA NEGRA 45X48 BIO (corte corto)',metros_por_bolsa:0.48,facturar_como_id:83};
const P436={id:120,codigo:'00436',descripcion:'BOLSA RESIDUO GRANEL NEGRA 80X100 20MIC X 1UNID BIO'};
const P436B={id:901,codigo:'00436B',descripcion:'BOLSA NEGRA 80X85 BIO',facturar_como_id:120};
const HUERF={id:902,codigo:'X1',descripcion:'huérfano',facturar_como_id:99999};
global.C={productos:[P433,P433B,P436,P436B,HUERF],remitos:[
  {id:1,numero_remito:'REM-1',remito_lineas:[
    {producto_id:900,cantidad_paquetes:10000,precio_paquete:12.07,subtotal:120700,productos:{id:900,codigo:'00433B'}},
    {producto_id:83,cantidad_paquetes:1000,precio_paquete:12.07,subtotal:12070},
    {producto_id:901,cantidad_paquetes:1400,precio_paquete:49.41,subtotal:69174},
    {producto_id:83,cantidad_paquetes:500,precio_paquete:16.29,subtotal:8145}]},
  {id:2,numero_remito:'REM-2',remito_lineas:[{producto_id:900,cantidad_paquetes:4000,precio_paquete:12.07,subtotal:48280},{producto_id:902,cantidad_paquetes:5,precio_paquete:1,subtotal:5}]}]};
A(_prodDoc(P433B)===P433,'el especial sale como su comercial');
A(_prodDoc(P433)===P433,'un producto normal sale como sí mismo');
A(_prodDoc(HUERF)===HUERF,'si el comercial no existe, sale como sí mismo (no rompe)');
A(_prodDoc(null)===null&&_prodDoc(undefined)===null,'sin producto no rompe');
const g=_facConsolidarRemitos([1,2]);
const g433=g.filter(x=>x.producto_id===83);
A(!g.some(x=>x.producto_id===900||x.producto_id===901),'ningún renglón de factura con el código especial');
A(g433.length===2,'00433 a $12,07 y a $16,29 siguen en renglones separados (precio distinto)');
const v=g433.find(x=>x.pu===12.07);
A(v&&v.cant===15000&&v.sub===181050,'especial + original al mismo precio se consolidan en UN renglón 00433: 15.000 u, $181.050');
A(v.desc==='00433 - BOLSA RESIDUO GRANEL NEGRA 45X60  ARIAL X 1UND BIO','descripción = la del artículo de la OC');
A(v.remitos.join(',')==='REM-1,REM-2','el renglón conserva sus remitos');
A(v.remLineas.length===3,'y sus líneas de remito físicas (vínculo factura_linea_remitos)');
const g80=g.find(x=>x.producto_id===120);A(g80&&g80.codigo==='00436'&&g80.cant===1400,'80x85 sale como 00436 80x100');
A(g.some(x=>x.producto_id===902),'huérfano sale con su propio código');
A(Math.abs(g.reduce((a,x)=>a+x.sub,0)-(120700+12070+69174+8145+48280+5))<0.01,'el total de la factura no cambia');
// editor
const h=_eprFacturarComoHTML(P433B);A(/id="epr-factcomo"/.test(h)&&/value="83" selected/.test(h),'editor: preselecciona el comercial');
A(!/value="900"/.test(h)&&!/value="901"/.test(h),'editor: no ofrece a sí mismo ni a otros especiales');
const h2=_eprFacturarComoHTML(P433);A(!/epr-factcomo/.test(h2)&&/00433B/.test(h2),'el comercial no puede apuntar a otro y dice quién lo usa');
// ganchos
A(/return \{prod:_prodDoc\(prod\),paq,bultos/.test(src),'el remito impreso usa el comercial (bultos con la ficha física)');
A(/if\(_fcSel\)\{/.test(src)&&/upd\.facturar_como_id=fc;/.test(src),'guardar producto escribe facturar_como_id');
A(/const gruposRV=_facConsolidarRemitos/.test(src),'el RV usa la misma consolidación');
// 19e: etiqueta de bulto
A(/const d=_etqBultoDatos\(_prodDoc\(prod\),emp,oc,paqPorBolson\);/.test(src),'la etiqueta de bulto usa el producto comercial');
try{global._ETQ_COLORES=['NEGRA','ROJA','VERDE'];global._ETQ_MARCAS=['BIO'];def('_etqBultoDatos');
  const d=_etqBultoDatos(_prodDoc(P433B),{unidades:1},{cliente:'BIO'},1000);
  A(d.medida==='45×60'&&d.codigo==='00433'&&d.granel&&d.cantNum===1000,'etiqueta: 45×60, código 00433, granel x1000 (no 45×48)');}catch(e){A(false,'etiqueta: '+e.message);}
console.log('✓ facturar_como: '+n+' asserts');
