(()=>{
var MODEL_URL=new URL('__model.tar.gz',location.href).href;
var CHUNKS=['model/es.part0','model/es.part1','model/es.part2'];
var KEY='voskOK4';
var bar=document.createElement('div');
bar.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:9999;display:flex;gap:8px;align-items:center;padding:6px 10px;background:#1d1b16;color:#faf7f0;font:14px sans-serif';
var msg=document.createElement('div');msg.style.cssText='flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
var btn=document.createElement('button');btn.style.cssText='border:0;border-radius:8px;padding:8px 12px;font:600 14px sans-serif;background:#f2c94c;color:#1d1b16';
btn.textContent='\u{1F3A4} Voz sin internet';
bar.appendChild(msg);bar.appendChild(btn);
function mount(){document.body.appendChild(bar);document.body.style.paddingBottom='60px'}
if(document.body)mount();else addEventListener('DOMContentLoaded',mount);
function say(t){msg.textContent=t}
var model=null,modelP=null,rec=null,ctx=null,stream=null,proc=null,src=null,running=false,lastPartial='',ptimer=null,wl=null;
function loadVosk(){return new Promise(function(res,rej){if(window.Vosk)return res();var s=document.createElement('script');s.src='vosk.js';s.onload=function(){res()};s.onerror=function(){rej(new Error('vosk.js'))};document.head.appendChild(s)})}
function getModel(){
 if(model)return Promise.resolve(model);
 if(!modelP)modelP=loadVosk().then(function(){return new Promise(function(res,rej){
  var t=setTimeout(function(){rej(new Error('timeout'))},180000);
  Vosk.createModel(MODEL_URL).then(function(m){clearTimeout(t);model=m;res(m)},function(){clearTimeout(t);rej(new Error('modelo'))})})}).catch(function(e){modelP=null;throw e});
 return modelP}
function prepare(){
 try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
 if(localStorage.getItem(KEY)==='1'){say('Voz sin internet lista \u2713');return Promise.resolve()}
 if(!navigator.onLine){say('Voz sin internet: falta descargar (conecta a internet una vez)');return Promise.resolve()}
 say('Voz sin internet: descargando\u2026');
 return loadVosk().then(function(){return caches.open('conteo-model')}).then(function(c){
  var p=Promise.resolve();
  CHUNKS.forEach(function(u,i){var key=new URL('__m'+i,location.href).href;p=p.then(function(){return c.match(key).then(function(m){if(m)return;return fetch(u).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return c.put(key,r)})})}).then(function(){say('Voz sin internet: descargando '+(i+1)+'/'+CHUNKS.length)})});
  return p}).then(function(){say('Voz sin internet: preparando\u2026 (1 vez)');return getModel()}).then(function(){localStorage.setItem(KEY,'1');say('Voz sin internet lista \u2713')}).catch(function(e){say('Voz sin internet: no se pudo preparar ('+(e&&e.message)+'). Se reintenta al abrir con internet.')})}
var U={cero:0,un:1,uno:1,una:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12,trece:13,catorce:14,quince:15,dieciseis:16,diecisiete:17,dieciocho:18,diecinueve:19,veinte:20,veintiuno:21,veintiun:21,veintidos:22,veintitres:23,veinticuatro:24,veinticinco:25,veintiseis:26,veintisiete:27,veintiocho:28,veintinueve:29};
var T={treinta:30,cuarenta:40,cincuenta:50,sesenta:60,setenta:70,ochenta:80,noventa:90};
function norm(w){return w.normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
function toDigits(t){
 var w=t.split(/\s+/),o=[],i=0;
 while(i<w.length){
  var prev=o.length?norm(o[o.length-1]):'',x=norm(w[i]);
  if(/^(lista|plancha|numero|nro|no|casilla)$/.test(prev)){
   if(T[x]!==undefined){var v=T[x];if(w[i+1]==='y'&&U[norm(w[i+2]||'')]>0&&U[norm(w[i+2]||'')]<10){v+=U[norm(w[i+2])];i+=3}else i++;o.push(String(v));continue}
   if(U[x]!==undefined){o.push(String(U[x]));i++;continue}}
  o.push(w[i]);i++}
 return o.join(' ')}
function apply(t){t=toDigits(t);say('Escuch\u00e9: '+t);if(window.__apply)window.__apply(t)}
function handlePartial(p){
 if(!p)return;say('\u2026 '+p);
 if(p!==lastPartial){lastPartial=p;clearTimeout(ptimer);ptimer=setTimeout(function(){try{rec&&rec.retrieveFinalResult()}catch(e){}},500)}}
function handleFinal(t){
 clearTimeout(ptimer);lastPartial='';t=(t||'').trim();
 if(!t||t==='[unk]')return;apply(t)}
function resample(d,from){var r=from/16000,n=Math.floor(d.length/r),o=new Float32Array(n);for(var i=0;i<n;i++){var a=i*r,j=Math.floor(a),f=a-j;o[i]=(d[j]||0)*(1-f)+(d[j+1]||0)*f}return o}
function stopAudio(){
 clearTimeout(ptimer);
 try{proc&&proc.disconnect()}catch(e){}try{src&&src.disconnect()}catch(e){}
 try{stream&&stream.getTracks().forEach(function(t){t.stop()})}catch(e){}
 try{ctx&&ctx.close()}catch(e){}
 try{rec&&rec.remove()}catch(e){}
 try{wl&&wl.release()}catch(e){}
 proc=src=stream=ctx=rec=wl=null}
function stop(){running=false;stopAudio();btn.textContent='\u{1F3A4} Voz sin internet';say(localStorage.getItem(KEY)==='1'?'Voz sin internet apagada':'Voz sin internet apagada')}
function start(){
 if(running)return;running=true;btn.textContent='\u23F9 Parar';
 say('Cargando voz sin internet\u2026');
 getModel().then(function(m){
  if(!running)return;
  return navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:false,noiseSuppression:true,autoGainControl:true}}).then(function(s){
   if(!running){s.getTracks().forEach(function(t){t.stop()});return}
   stream=s;var AC=window.AudioContext||window.webkitAudioContext;
   try{ctx=new AC({sampleRate:16000})}catch(e){ctx=new AC()}
   var sr=ctx.sampleRate;
   rec=new m.KaldiRecognizer(16000);
   rec.on('result',function(e){handleFinal(e&&e.result&&e.result.text)});
   rec.on('partialresult',function(e){handlePartial(e&&e.result&&e.result.partial)});
   src=ctx.createMediaStreamSource(stream);
   var hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=90;
   var g=ctx.createGain();g.gain.value=2.5;
   var cmp=ctx.createDynamicsCompressor();cmp.threshold.value=-24;cmp.ratio.value=6;
   proc=ctx.createScriptProcessor(2048,1,1);
   proc.onaudioprocess=function(ev){if(!rec)return;var d=ev.inputBuffer.getChannelData(0);if(sr!==16000)d=resample(d,sr);else d=new Float32Array(d);try{rec.acceptWaveformFloat(d,16000)}catch(e){}};
   src.connect(hp);hp.connect(g);g.connect(cmp);cmp.connect(proc);proc.connect(ctx.destination);
   if(ctx.state==='suspended')ctx.resume();
   try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(function(l){wl=l}).catch(function(){})}catch(e){}
   say('Escuchando sin internet\u2026 di el voto')})
 }).catch(function(e){running=false;stopAudio();btn.textContent='\u{1F3A4} Voz sin internet';say('No se pudo iniciar: '+((e&&(e.name||e.message))||'error')+(localStorage.getItem(KEY)==='1'?'':'. Abre la app una vez con internet para descargar la voz.'))})}
btn.onclick=function(){running?stop():start()};
window.__offVoice={start:start,stop:stop};
addEventListener('load',function(){setTimeout(function(){
 try{var urls=[location.href].concat(performance.getEntriesByType('resource').map(function(e){return e.name}).filter(function(n){return n.indexOf(location.origin)===0&&!/\.part\d|__/.test(n)}));caches.open('conteo-off-v1').then(function(c){return Promise.all(urls.map(function(u){return c.match(u).then(function(m){return m||c.add(u)})}))}).catch(function(){})}catch(e){}
 if(localStorage.getItem(KEY)==='1'&&!navigator.onLine){getModel().then(function(){say('Voz sin internet lista \u2713')}).catch(function(){})}
 else prepare()},2500)});
})();
