"use strict";
const exam=$('exam');
let state=readAttempt(), interval, audio, playing=false;
function save(){
 try{sessionStorage.setItem(storageKey,JSON.stringify(state))}catch{}
}
function intro(){
 exam.innerHTML=`<section class="panel"><p class="course-level">PLISCOMPANY ENGLISH PLACEMENT TEST</p>
 <h1>Prueba de ubicación</h1>
 <p>${selected===null?'Descubre tu nivel de inglés.':'Curso de interés · '+esc(label(courses.find(c=>c.id===selected)))}</p>
 <strong>64 preguntas · 50 minutos en total</strong>
 <ol><li>Gramática y vocabulario · 40 preguntas</li><li>Comprensión auditiva · 3 audios, 12 preguntas</li><li>Comprensión lectora · 3 textos, 12 preguntas</li></ol>
 <p>Usa audífonos y responde sin ayuda. Puedes escuchar cada audio dos veces en total. Cada audio y lectura tiene cuatro preguntas en una página. Puedes revisar tus respuestas hasta avanzar. Después no podrás regresar.</p>
 <p>Al llegar a 00:00 termina la prueba. Podrás elegir tu curso y horario antes de compartir el resultado por WhatsApp. Los datos de este intento se guardan en esta pestaña.</p>
 <form id="start"><label>Nombre y apellido<input id="student" required maxlength="75" autocomplete="name" pattern=".*\\S.*"></label>
 <button class="button button-primary">Comenzar · 50:00</button></form></section>`;
 $('start').onsubmit=e=>{
  e.preventDefault();
  state={name:$('student').value.trim(),course:selected,end:Date.now()+3000000,i:0,answers:[],plays:[0,0,0],done:false};
  save();begin();
 };
}
function begin(){
 clearInterval(interval);
 exam.innerHTML=`<div id="bar"><div><b id="section"></b><p id="number"></p></div><div>Tiempo restante <strong id="clock" role="timer">50:00</strong></div><progress id="progress" max="64" aria-label="Avance"></progress></div>
 <div id="workspace"><aside id="context" hidden></aside><section id="question" class="panel"></section></div>`;
 if(!tick())return;
 interval=setInterval(tick,200);
 render();
}
function tick(){
 if(!state||state.done)return false;
 const left=Math.ceil((state.end-Date.now())/1000);
 if(left<=0){finish(true);return false}
 $('clock').textContent=[Math.floor(left/60),left%60].map(v=>String(v).padStart(2,'0')).join(':');
 $('clock').classList.toggle('low',left<=300);
 return true;
}
function stopAudio(){
 if(audio){audio.pause();audio=null}

 playing=false;
}
function loadContext(group){
 const aside=$('context');
 if(aside.dataset.group===String(group))return;
 stopAudio();
 aside.dataset.group=group;
 aside.hidden=group<0;
 $('workspace').classList.toggle('split',group>=0);
 if(group<0)return;
 const item=material[group],listening=group<3;
 const [title,...paragraphs]=item.text.split('\n\n');
 aside.innerHTML=`<img src="${item.image}" alt="${['Una panadería','Amigos en un mirador','Reunión vecinal','Vecinas en un jardín','Taller de bicicletas','Plaza al anochecer'][group]}">
 ${listening?`<h2>Audio ${group+1} de 3</h2><button class="button button-primary" id="listen"></button><p id="notice" role="status"></p>`:
 '<div lang="en"><h2>'+title+'</h2>'+paragraphs.map(s=>'<p>'+s+'</p>').join('')+'</div>'}`;
 if(!listening)return;
 const btn=$('listen'),notice=$('notice');
 function refresh(){
  btn.disabled=playing||state.plays[group]>=2;
  btn.textContent=playing?'Reproduciendo…':state.plays[group]>=2?'Reproducciones agotadas':'Escuchar · '+(2-state.plays[group])+' de 2 disponibles';
 }
 btn.onclick=()=>{
  if(!tick()||playing||state.plays[group]>=2)return;
  playing=true;refresh();notice.textContent='Cargando grabación…';
  const track=new Audio();
  audio=track;
  let counted=false;
  const timeout=setTimeout(()=>fail('Tiempo de carga agotado.'),15000);
  function fail(reason){
   clearTimeout(timeout);
   if(audio!==track)return;
   track.pause();audio=null;
   if(counted){state.plays[group]--;save()}
   playing=false;refresh();
   notice.textContent=reason+' Revisa '+item.mp3+'. No se descontó la escucha. Pulsa Escuchar para reintentar.';
  }
  track.onplaying=()=>{
   clearTimeout(timeout);
   if(audio!==track||state.done){track.pause();return}
   if(!counted){counted=true;state.plays[group]++;save()}
   notice.textContent='';
  };
  track.onended=()=>{
   clearTimeout(timeout);
   if(audio!==track)return;
   audio=null;playing=false;refresh();
  };
  track.onerror=()=>fail(track.error?.code===3?'No se pudo decodificar el audio.':'Archivo inaccesible o formato incompatible.');
  track.src=new URL(item.mp3,document.baseURI).href;
  track.play().catch(e=>fail(e.name==='NotAllowedError'?'El navegador bloqueó la reproducción.':'No se pudo abrir el MP3.'));
 };
 refresh();
}
// Una página por audio o lectura. Las opciones son independientes por pregunta.
function render(){
 const group=state.i<40?-1:Math.floor((state.i-40)/4);
 const start=group<0?state.i:40+group*4;
 const end=start+(group<0?1:4);
 const indices=Array.from({length:end-start},(_,j)=>start+j);
 const next=end===64?'Finalizar y ver resultado':end===52?'Comenzar Reading →':end===40?'Comenzar Listening →':group<0?'Siguiente pregunta →':group<3?'Siguiente audio →':'Siguiente lectura →';
 $('section').textContent=group<0?'Grammar & Vocabulary':(group<3?'Listening':'Reading')+' · '+(group%3+1)+'/3';
 $('number').textContent=(group<0?'Pregunta '+end:'Preguntas '+(start+1)+'–'+end)+' de 64';
 loadContext(group);
 $('question').innerHTML=`<form id="answer">
 ${indices.map(i=>{
  const [q,choices]=questions[i];
  return `<fieldset lang="en"><legend>${group<0?'':(i+1)+'. '}${q}</legend>
  ${[...choices,'No sé'].map((a,j)=>`<label class="choice" lang="${j===4?'es':'en'}"><input type="radio" name="q${i}" value="${j}" ${state.answers[i]===j?'checked':''}>${j===4?'':'ABCD'[j]+'. '}${a}</label>`).join('')}</fieldset>`;
 }).join('')}
 <p id="status" role="status"></p>
 <button id="next" class="button button-primary" disabled>${next}</button>
 <small>Una vez que avances, no podrás regresar.</small></form>`;
 const form=$('answer');
 function refresh(){
  const answered=indices.filter(i=>state.answers[i]!=null).length;
  $('next').disabled=answered!==indices.length;
  $('progress').value=start+answered;
  $('status').textContent=group<0?'':answered+' de 4 respondidas';
 }
 refresh();
 form.onchange=e=>{
  if(!tick())return;
  const index=Number(e.target.name.slice(1));
  if(!indices.includes(index))return;
  state.answers[index]=Number(e.target.value);save();refresh();
 };
 form.onsubmit=e=>{
  e.preventDefault();
  if(!tick()||!form.isConnected||indices.some(i=>state.answers[i]==null))return;
  if(end===64){finish(false);return}
  state.i=end;save();render();
 };
 exam.scrollIntoView();
 const heading=form.querySelector('legend');heading.tabIndex=-1;heading.focus({preventScroll:true});
}
function grade(){
 const hits=questions.map((q,i)=>Number(state.answers[i]===q[2]));
 const sum=(a,b)=>hits.slice(a,b).reduce((v,n)=>v+n,0);
 const g=sum(0,40),l=sum(40,52),r=sum(52,64);
 const score=(g*21+l*80+r*50)/24;
 const levels=['A1','A2','B1','B1+','B2','C1'];
 let rank=[25,40,47.5,55,70].filter(n=>score>=n).length;
 if(l<5)rank=Math.min(rank,1);
 else if(l<9||sum(48,52)<3)rank=Math.min(rank,4);
 const current=levels[rank], next=levels[rank+1];
 const level=rank===0?'A1 o inicial':rank===5?'C1 o superior':current;
 const count=state.answers.filter(a=>a!=null).length;
 const conversation=['A1–A2','B1–B1+','B2–C1'][Math.floor(rank/2)];
 const allowed=courses.filter(c=>c.goal==='Inglés general'?
  [current,next].includes(c.level):c.goal==='Conversación'?c.level===conversation:rank>=4);
 state.report=['Examen de nivel · '+count+'/64 respondidas','Gramática y vocabulario: '+g+'/40','Listening: '+l+'/12','Reading: '+r+'/12','Puntaje: '+score.toFixed(2)+'/100','Nivel orientativo: '+level].join('\n');
 return allowed.map(c=>'Curso de '+label(c));
}
function finish(expired){
 if(state.done)return;
 state.done=true;state.expired=expired;clearInterval(interval);stopAudio();result();
}
function result(){
 const eligible=grade();save();
 const options=items=>items.map(s=>'<option>'+esc(s)+'</option>').join('');
 const payments=['Mensual · $40 al mes','Pago único · $180 por el curso completo (10 % de descuento incluido)'];
 const status=state.expired?'Tiempo agotado. Las preguntas sin respuesta cuentan como cero.':'Prueba completada.';
 exam.innerHTML=`<section class="panel results">
 <p class="course-level">PLISCOMPANY · EXAMEN DE NIVEL</p>
 <h1>${state.expired?'Tiempo agotado':'Prueba completada'}</h1>
 <p id="who"></p>
 <div class="report"><div id="summary"></div><h2>Cursos que puede escoger acorde a los resultados del examen y su nivel</h2><ul>${eligible.map(name=>'<li>'+esc(name)+'</li>').join('')}</ul></div>
 ${state.expired?'<p>Las preguntas sin respuesta cuentan como cero.</p>':''}
 <form id="preferences" novalidate>
 <h2>Elige tu curso y horario</h2>
 <div class="columns">
 <label>Curso<select id="course" required><option value="">Selecciona el curso</option>${options(eligible)}</select></label>
 <label>Días de clase<select id="day" required><option value="">Selecciona dos días</option>${options(slots)}</select></label>
 <label>Hora de Ecuador<select id="hour" required><option value="">Selecciona la hora</option>${options(classHours)}</select></label>
 </div>
 <p id="chosen" aria-live="polite"></p>
 <fieldset class="payments"><legend>Forma de pago</legend>
 ${payments.map((s,i)=>`<label class="choice"><input type="radio" name="payment" value="${i}" required>${s}</label>`).join('')}</fieldset>
 <p><b>*NOTA:</b> Una vez confirmado el cupo en el horario que escogiste y realizado el pago según la modalidad elegida, se te agregará al grupo de tu clase en WhatsApp, donde recibirás el enlace para la clase virtual.</p>
 <label class="check"><input type="checkbox" required id="confirm"><span><b>*ATENCIÓN:</b> Verifica que el horario y el nivel del curso escogidos sean los correctos.</span></label>
 <div role="alert" id="warning"></div>
 <button class="button button-primary" id="send">Enviar resultados por WhatsApp</button>
 <small>Revisa el mensaje en WhatsApp y pulsa Enviar para solicitar tu cupo.</small>
 </form>
 <button id="reset" class="plain">Borrar mis datos e iniciar otro intento</button></section>`;
 $('who').textContent=state.name;
 $('summary').textContent=state.report;
 if(!eligible.length||!openEnrollment){
  $('preferences').outerHTML=closed;
  $('reset').onclick=resetExam;
  return;
 }
 const form=$('preferences'),confirmed=$('confirm');
 function update(){
  $('chosen').textContent=[$('course').value,$('day').value,$('hour').value].filter(Boolean).join(' · ');
 }
 for(const id of ['course','day','hour']){
  const value=state.preferences?.[id];
  if(value)$(id).value=value;
 }
 if(payments[state.preferences?.payment])form.elements.payment.value=state.preferences.payment;
 update();
 form.onchange=e=>{
  $('warning').textContent='';
  if(e.target===confirmed)return;
  confirmed.checked=false;
  state.preferences={course:$('course').value,day:$('day').value,hour:$('hour').value,payment:form.elements.payment.value};
  update();save();
 };
 form.onsubmit=e=>{
  e.preventDefault();
  if(!confirmed.checked){
   $('warning').textContent='Necesitas marcar la casilla de confirmación para enviar los resultados.';
   confirmed.focus();return;
  }
  if(!form.reportValidity())return;
  const course=$('course').value,day=$('day').value,hour=$('hour').value,pay=payments[form.elements.payment.value];
  if(!eligible.includes(course)||!slots.includes(day)||!classHours.includes(hour)||!pay)return;
  const message=['Hola, PlisCompany. Soy '+state.name+'.',state.report,status,
   'Clases que puede escoger de acuerdo a su resultado:',...eligible.map(n=>'- '+n),
   'Quiero inscribirme en el curso'+course.slice(5)+'.',
   'Horario: '+day+', de '+hour+' (Hora Ecuador).','Pago: '+pay+'.','¿Me confirman si hay cupo?'].join('\n');
  location.href=whatsapp(message);
 };
 $('reset').onclick=resetExam;
 function resetExam(){try{sessionStorage.removeItem(storageKey)}catch{}state=null;intro()};
 exam.scrollIntoView();
}
function resume(){
 clearInterval(interval);stopAudio();state=readAttempt();
 if(!state)intro();else if(state.done)result();else begin();
}
window.addEventListener('pageshow',e=>{if(e.persisted)resume()});
window.addEventListener('pagehide',()=>{clearInterval(interval);stopAudio()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state&&!state.done)tick()});
const blockStyles=document.createElement('style');
blockStyles.textContent=`
.panel.results{max-width:70rem}
.results h1{max-width:100%}
.results .report{white-space:normal;padding:clamp(1rem,3vw,1.7rem)}
.results #summary{white-space:pre-line}
.results #who{font-weight:bold;font-size:1.2rem}
.results h2,.results legend{font-size:clamp(1.25rem,2vw,1.55rem);margin:1.2rem 0 .5rem}
.results ul{padding-left:1.2rem;margin:0}
.columns,.payments{display:grid;gap:.9rem}
.results .columns label{margin:.5rem 0}
.results select{font-weight:400;font-size:1rem;text-overflow:ellipsis}
.results .check{display:flex;gap:.85rem;align-items:flex-start;cursor:pointer;padding:1rem;background:var(--ivory);border-radius:.6rem;font-weight:400}
.results #confirm{width:1.35rem;height:1.35rem;flex:none;margin:.1rem 0;accent-color:var(--navy)}
.results #chosen{font-weight:bold;margin-top:.25rem;color:var(--text-muted)}
.results #chosen:empty{display:none}
.results .choice{margin:0}
.results #warning{color:#922d16;font-weight:bold;margin-bottom:.65rem}
@media(min-width:56rem){
 .columns{grid-template-columns:1.65fr 1fr 1.1fr}
 .payments{grid-template-columns:1fr 1fr}
}
.split #question{position:static;min-width:0}
.split legend{font-size:1.25rem;line-height:1.32}
.split fieldset+fieldset{margin-top:1.6rem}
.split fieldset:not(:last-of-type){padding-bottom:1rem;border-bottom:1px solid var(--line)}
.split .choice{padding:.6rem .8rem;margin-bottom:.4rem}
.split #context{width:100%;min-width:0}
#status{font-weight:bold;color:var(--terracotta)}
@media(min-width:52rem) and (min-height:34rem){
 .split #context{position:sticky;top:7.5rem;max-height:calc(100vh - 8.5rem);overflow:auto}
}
`;
document.head.append(blockStyles);
resume();
