// 08a: el peso a mano de las bobinas sólo con «La balanza no anda» + motivo (pedido de German 08/12)
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');let n=0;const A=(c,t)=>{if(!c){console.error('✗ '+t);process.exit(1);}n++;};
const pick=name=>src.match(new RegExp('function '+name+'\\([^)]*\\)\\{[^\\n]*(?:\\n  [^\\n]*)*\\n\\}'))[0];
global._BAL_MANUAL_TRAS_MS=5000;global._BAL_MANUAL_DURA_MS=4*3600*1000;
global.BAL={conectada:false,sinSenalDesde:0,error:'',manualHab:null};
let retro=false;global._balRetro=()=>retro;
let snap=null;global.window={get _balPesoSnap(){return snap;}};
for(const f of ['_balFallaVista','_balManualHabilitado','_balManualPermitido','_balColsBobina','_balObsManual'])
  eval(pick(f).replace('function '+f,'global.'+f+'=function'));
const ahora=Date.now();
// 1) balanza sin conectar (o celular): ANTES habilitaba el manual solo; ahora no
BAL.conectada=false;BAL.error='';A(!_balManualPermitido(),'sin conectar ya no habilita el peso a mano');
A(_balFallaVista(BAL,ahora)===null,'sin conectar no es prueba de falla → pide clave');
// 2) conectada sin señal > 5 s = falla vista
BAL.conectada=true;BAL.sinSenalDesde=ahora-6000;A(_balFallaVista(BAL,ahora)==='sin_senal','conectada sin señal 6 s = falla');
BAL.sinSenalDesde=ahora-2000;A(_balFallaVista(BAL,ahora)===null,'sin señal 2 s todavía no es falla');
A(!_balManualPermitido(),'aunque falle, sin «no anda» no hay manual');
// 3) error al conectar = falla vista
BAL.conectada=false;BAL.sinSenalDesde=0;BAL.error='Failed to open serial port';A(_balFallaVista(BAL,ahora)==='no_abre','error al abrir = falla');
// 4) habilitado con motivo → permitido; vence a las 4 h
BAL.manualHab={motivo:'Balanza apagada o rota',por:'balanza: no conecta',t:ahora};A(_balManualPermitido(),'con «no anda» + motivo: permitido');
BAL.manualHab={motivo:'x',por:'y',t:ahora-5*3600*1000};A(!_balManualPermitido()&&BAL.manualHab===null,'el permiso vence a las 4 h');
// 5) carga atrasada (ya pide admin) sigue permitida
retro=true;A(_balManualPermitido(),'carga atrasada: permitido');retro=false;
// 6) la nota en la bobina
BAL.manualHab={motivo:'Conectada pero no marca el peso',por:'balanza: conectada sin señal',t:ahora};
snap={kg:21.1,bruto:21.1,tara:0.61,origen:'manual'};
A(_balObsManual('',21.1)==='✍ Peso a mano: Conectada pero no marca el peso (balanza: conectada sin señal)','nota del motivo en la bobina');
A(_balObsManual('raspada',21.1).startsWith('raspada | ✍ Peso a mano:'),'se suma a la observación del operario');
snap={kg:21.1,bruto:21.1,tara:0.61,origen:'balanza'};A(_balObsManual('',21.1)==='','pesada en balanza: sin nota');
// 7) la pantalla: botón, motivo obligatorio, clave si no hay falla, permiso se corta si vuelve la balanza
A(/id="bal-noanda"[^>]*onclick="balNoAnda\(\)"/.test(src),'botón «La balanza no anda» en la carga');
A(/if\(!falla\)\{[\s\S]{0,200}pedirClaveEncargado\(/.test(src),'sin falla vista pide clave de encargado/admin');
A(/observaciones:_balObsManual\(obs,kgR\)/.test(src),'la bobina graba el motivo');
A(/BAL\.manualHab&&BAL\.conectada&&est\.estado!=='sin_senal'[^\n]*BAL\.manualHab=null/.test(src),'si la balanza vuelve a marcar, se corta el permiso');
console.log('✓ balanza_manual '+n+' ok');
