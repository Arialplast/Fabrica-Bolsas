// 08d: «Corregí con el tornillo» → la tarjeta espera la próxima bobina en vez de seguir marcando «corregir»
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
eval('global._eeTornilloEspera='+src.match(/function _eeTornilloEspera\(rs\)\{[^\n]*\}/)[0].replace('function _eeTornilloEspera','function'));
A(_eeTornilloEspera([])===null,'sin respuesta: sigue marcando');
A(_eeTornilloEspera([{motivo:'ya_corrijo'}])===null,'«Ahora lo corrijo» no alcanza');
A(_eeTornilloEspera([{motivo:'ya_corrijo'},{motivo:'tornillo',creado_en:'2026-12-08T15:00:00Z'}]).motivo==='tornillo','«Corregí con el tornillo»: espera');
A(/const SM=st\[0\]==='run'&&!TOR\?_plcSemaforo/.test(src),'con tornillo no se muestra el semáforo estimado por el rodillo');
A(/\}else if\(TOR&&U\)\{\n\s+sema=[^\n]*ESPERÁ LA PRÓXIMA BOBINA/.test(src),'recuadro «esperá la próxima bobina»');
A(/RX&&RX\.estado!=='ok'&&!raro&&!TOR\?/.test(src),'con tornillo no sale «✗ NO TOCASTE LA VELOCIDAD»');
A(/const TOR=_eeTornilloEspera\(rsU\);/.test(src)&&/rsU=\(R&&R\.ult\)\?\(d\.resp\|\|\[\]\)\.filter\(r=>String\(r\.bobina_id\)===String\(R\.ult\.id\)\)/.test(src),'vale sólo para la última pesada (con la próxima vuelve a juzgar)');
console.log('✓ tornillo_espera '+n+' ok');
