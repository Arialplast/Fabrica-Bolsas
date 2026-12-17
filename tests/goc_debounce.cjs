// 17a: pedido nuevo — muchas teclas seguidas = UN cálculo de órdenes sugeridas y UNA lectura del contador
const fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8');
const i=s.indexOf('let _gocTimer=null');const j=s.indexOf('async function _generarOrdenesCorte0(){');
let corridas=0;async function _generarOrdenesCorte0(){corridas++;}
eval(s.slice(i,j).replace('let _gocTimer','var _gocTimer'));
(async()=>{const ps=[];for(let k=0;k<12;k++){ps.push(generarOrdenesCorte());await new Promise(r=>setTimeout(r,20));}
  await Promise.all(ps);let ok=corridas===1;
  // la lectura del contador es compartida
  const b=s.slice(s.indexOf('async function _generarOrdenesCorte0(){'));ok=ok&&/if\(!globalThis\._cntOCprom\)globalThis\._cntOCprom=sb\.from\('contadores'\)/.test(b)&&/\.then\(_copiar\)/.test(s);
  console.log(ok?'OK goc_debounce':'FAIL goc_debounce corridas='+corridas);process.exit(ok?0:1);})();
