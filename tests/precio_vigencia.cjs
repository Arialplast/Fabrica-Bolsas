// 27a: precio con fecha de vigencia desde Precios por cliente
const fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8');
let ok=true;const t=(n,c)=>{if(!c){ok=false;console.error('✗ '+n);}else console.log('✓ '+n);};
t('la confirmación pide «Rige desde» en Precios por cliente',/_pcPreparar\(_cambios,_pdxCliTxt\(_cpClienteActual\),\{vigencia:true\}\)/.test(s)&&/id="pc-desde" type="date"/.test(s));
t('la fecha se lee antes de cerrar la ventana',/const desde=\(document\.getElementById\('pc-desde'\)\|\|\{\}\)\.value\|\|localDate\(\);   \/\/ antes de cerrar la ventana\n      document\.getElementById\('pc-modal'\)\.remove\(\);/.test(s));
const i=s.indexOf("if(_conf&&_conf.desde&&_conf.desde>localDate()){");const blk=s.slice(i,s.indexOf("renderTablaCP();return;",i));
t('fecha futura: queda programado y no aplicado',/origen:'programado'/.test(blk)&&/aplicado:false/.test(blk)&&/vigencia_desde:_conf\.desde/.test(blk));
t('fecha futura: no toca el precio de hoy',!/cliente_precios_especiales/.test(blk));
process.exit(ok?0:1);
