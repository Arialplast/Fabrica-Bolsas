// 10f: el generador de PDF prueba cdnjs → jsdelivr → unpkg
const fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8');
const i=s.indexOf('const _DOC_LIB_URLS');const j=s.indexOf('\n}\n',s.indexOf('function _docLib()'))+2;
let falla=new Set(),pedidas=[];
const window={};const head={appendChild:sc=>{pedidas.push(sc.src);setTimeout(()=>{if(falla.has(sc.src))sc.onerror();else{window.html2pdf=()=>{};sc.onload();}},1);}};
const document={createElement:()=>({remove(){}}),head};const console={warn(){}};
eval(s.slice(i,j).replace('let _docLibProm','var _docLibProm').replace('const _DOC_LIB_URLS','var _DOC_LIB_URLS'));
(async()=>{let ok=true;
 falla=new Set([_DOC_LIB_URLS[0]]);await _docLib();ok=ok&&pedidas.length===2&&!!window.html2pdf;if(!ok)globalThis.console.log('1',pedidas);
 delete window.html2pdf;_docLibProm=null;pedidas=[];falla=new Set(_DOC_LIB_URLS);let err='';try{await _docLib();}catch(e){err=e.message;}
 ok=ok&&pedidas.length===3&&/generador de PDF/.test(err);if(!ok)globalThis.console.log('2',pedidas,err);
 falla=new Set();pedidas=[];await _docLib();ok=ok&&pedidas.length===1;
 console.log=globalThis.console.log;globalThis.console.log(ok?'OK doc_lib_respaldo':'FAIL doc_lib_respaldo');process.exit(ok?0:1);})();
