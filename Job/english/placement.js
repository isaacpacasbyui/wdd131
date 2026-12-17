"use strict";
const exam=$('exam');
let state=readAttempt(), interval, audio, speech, playing=false;
function save(){
 try{sessionStorage.setItem(storageKey,JSON.stringify(state))}catch{}
}
function intro(){
 exam.innerHTML=`<section class="panel"><p class="course-level">PLISCOMPANY ENGLISH PLACEMENT TEST</p>
 <h1>Prueba de ubicación</h1>
 <p>${selected===null?'Descubre tu nivel de inglés.':'Curso de interés · '+label(courses[selected])}</p>
 <strong>64 preguntas · 50 minutos en total</strong>
 <ol><li>Gramática y vocabulario · 40 preguntas</li><li>Comprensión auditiva · 3 audios, 12 preguntas</li><li>Comprensión lectora · 3 textos, 12 preguntas</li></ol>
 <p>Usa audífonos y responde sin ayuda. Puedes escuchar cada audio dos veces en total. Al avanzar no podrás volver a la pregunta anterior.</p>
 <p>Al llegar a 00:00 se cierra la prueba y se intenta abrir WhatsApp con tu nombre y resultado. Pulsa Enviar para compartirlo. Los datos de este intento se guardan en esta pestaña.</p>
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
 if(speech){speech=null;window.speechSynthesis.cancel()}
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
 function end(failed=false){
  if(state.done||!btn.isConnected)return;
  if(failed){state.plays[group]--;save();notice.textContent='No se pudo reproducir. Revisa el sonido y vuelve a intentarlo. No se descontó la escucha.'}
  playing=false;refresh();
 }
 function fallback(){
  if(!btn.isConnected||state.done)return;
  if(!window.speechSynthesis){end(true);return}
  notice.textContent='Voz de respaldo del navegador. El archivo de audio no está disponible.';
  const utterance=new SpeechSynthesisUtterance(item.text);
  speech=utterance;
  utterance.lang=group===2?'en-GB':'en-US';
  utterance.rate=[0.78,0.94,1.02][group];
  utterance.onend=()=>{if(speech===utterance)end()};
  utterance.onerror=()=>{if(speech===utterance)end(true)};
  speechSynthesis.speak(utterance);
 }
 btn.onclick=async()=>{
  if(!tick()||playing||state.plays[group]>=2)return;
  playing=true;state.plays[group]++;save();refresh();notice.textContent='';
  const track=new Audio(item.mp3);
  audio=track;
  track.onended=()=>end();
  track.onerror=()=>{if(audio===track){audio=null;fallback()}};
  try{await track.play()}catch{if(audio===track){audio=null;fallback()}}
 };
 refresh();
}
function render(){
 const i=state.i,group=i<40?-1:Math.floor((i-40)/4);
 const [q,choices]=questions[i];
 $('section').textContent=i<40?'Grammar & Vocabulary':i<52?'Listening':'Reading';
 $('number').textContent='Pregunta '+(i+1)+' de 64';
 $('progress').value=i+1;
 loadContext(group);
 $('question').innerHTML=`<form id="answer"><fieldset lang="en"><legend>${q}</legend>
 ${choices.map((a,j)=>`<label class="choice"><input type="radio" name="opt" value="${j}">${'ABCD'[j]}. ${a}</label>`).join('')}
 <label class="choice" lang="es"><input type="radio" name="opt" value="4">No sé</label></fieldset>
 <button id="next" class="button button-primary" disabled>${i===63?'Finalizar y ver resultado':'Siguiente pregunta →'}</button>
 <small>Una vez que avances, no podrás regresar.</small></form>`;
 const form=$('answer');
 form.onchange=()=>{
  if(!tick())return;
  state.answers[i]=Number(form.elements.opt.value);save();$('next').disabled=false;
 };
 if(state.answers[i]!=null){form.elements.opt.value=state.answers[i];$('next').disabled=false}
 form.onsubmit=e=>{
  e.preventDefault();
  if(!tick()||state.answers[i]==null||i!==state.i)return;
  if(i===63){finish(false);return}
  state.i++;save();render();
 };
 exam.scrollIntoView();
 const heading=form.querySelector('legend');heading.tabIndex=-1;heading.focus({preventScroll:true});
}
function grade(){
 const hits=questions.map((q,i)=>Number(state.answers[i]===q[2]));
 const sum=(a,b)=>hits.slice(a,b).reduce((v,n)=>v+n,0);
 const g=sum(0,40),l=sum(40,52),r=sum(52,64);
 const score=(g*21+l*80+r*50)/24;
 let rank=[25,40,55,70].filter(n=>score>=n).length;
 if(l<5)rank=Math.min(rank,1);
 else if(l<9||sum(48,52)<3)rank=Math.min(rank,3);
 const band=rank<2?0:rank<4?1:2;
 const level=['A1 o inicial','A2','B1','B2','C1 o superior'][rank];
 const group=['Básico (A1–A2)','Intermedio (B1–B2)','Avanzado (C1–C2)'][band];
 const recommended=state.course===8?8:state.course!==null&&state.course<5?rank:5+band;
 const count=state.answers.length;
 state.recommended=recommended;
 state.report=['PEPT · '+count+'/64 respondidas','Gramática y vocabulario: '+g+'/40','Listening: '+l+'/12','Reading: '+r+'/12','Puntaje: '+score.toFixed(2)+'/100',
 'Nivel orientativo: '+level,'Grupo de conversación: '+group,
 state.course===null?'':'Interés: '+label(courses[state.course]),state.expired?'Tiempo agotado. Las preguntas sin respuesta cuentan como cero.':'Prueba completada.'].filter(Boolean).join('\n');
}
function finish(expired){
 if(state.done)return;
 state.done=true;state.expired=expired;clearInterval(interval);stopAudio();grade();save();
 result();
 if(expired)location.href=$('send').href;
}
function result(){
 exam.innerHTML=`<section class="panel"><p class="course-level">PLISCOMPANY · RESULTADO</p>
 <h1>${state.expired?'Tiempo agotado':'Prueba finalizada'}</h1>
 <strong id="who"></strong><p class="report" id="summary"></p>
 <p>La ubicación es orientativa. Confirmaremos tu expresión oral en clase.</p>
 <a id="send" target="_blank" rel="noopener noreferrer" class="button button-primary">Enviar resultado por WhatsApp</a>
 <p>Revisa el mensaje y pulsa Enviar. Si WhatsApp no se abre, comparte el resultado con el +593 99 880 0265.</p>
 <a class="button button-secondary" href="inscripcion.html?curso=${state.recommended}&resultado=1">Inscribirme · ${label(courses[state.recommended])}</a>
 <button id="reset" class="plain">Borrar mis datos e iniciar otro intento</button></section>`;
 $('who').textContent=state.name;$('summary').textContent=state.report;
 $('send').href=whatsapp('Hola, PlisCompany. Soy '+state.name+'.\n'+state.report);
 $('reset').onclick=()=>{try{sessionStorage.removeItem(storageKey)}catch{}state=null;intro()};
 exam.scrollIntoView();
}
function resume(){
 clearInterval(interval);stopAudio();state=readAttempt();
 if(!state)intro();else if(state.done)result();else begin();
}
window.addEventListener('pageshow',e=>{if(e.persisted)resume()});
window.addEventListener('pagehide',()=>{clearInterval(interval);stopAudio()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state&&!state.done)tick()});
resume();
