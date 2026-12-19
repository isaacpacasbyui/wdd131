"use strict";
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const whatsapp = text => 'https://wa.me/593998800265?text=' + encodeURIComponent(text);
const days = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const slots = days.slice(0,4).flatMap((day,i)=>days.slice(i+1).map(second=>day+' y '+second.toLowerCase()));
const classHours = ['7:00 a. m. a 9:00 a. m.', '9:00 a. m. a 11:00 a. m.', '11:00 a. m. a 1:00 p. m.',
 '2:00 p. m. a 4:00 p. m.', '4:00 p. m. a 6:00 p. m.', '6:00 p. m. a 8:00 p. m.', '8:00 p. m. a 10:00 p. m.'];
if($('hours')) $('hours').innerHTML=classHours.map(t=>'<li>'+t+'</li>').join('');
const courses = [
 ['A1','Inglés inicial','Aprende a presentarte, hacer compras y pedir información.'],
 ['A2','Inglés elemental','Habla de tu rutina, de viajes y de tus planes con más soltura.'],
 ['B1','Inglés intermedio','Cuenta experiencias, expresa opiniones y resuelve situaciones cotidianas.'],
 ['B2','Inglés intermedio alto','Argumenta tus ideas, comprende entrevistas y escribe textos detallados.'],
 ['C1','Inglés avanzado','Trabaja el registro, la precisión y los matices del inglés académico y social.'],
 ['A1–A2','Conversación básica','Practica diálogos breves sobre tu familia, tus gustos y la vida diaria.'],
 ['B1–B2','Conversación intermedia','Narra experiencias, negocia planes y participa en discusiones grupales.'],
 ['C1–C2','Conversación avanzada','Debate, interpreta intenciones y defiende posturas con naturalidad.'],
 ['Business English','Inglés para profesionales(para niveles B2, C1, C2)','Prepara entrevistas, reuniones, presentaciones y correos de trabajo.']
].map(([level,title,desc],id)=>({level,title,desc,id,goal:id<5?'Inglés general':id<8?'Conversación':'Inglés profesional'}));
const label = c => c.title+' · '+c.level;
const selected = courses[params.get('curso')]?.id ?? null;
if ($('slots')) $('slots').innerHTML=slots.map(day=>'<li>'+day+'</li>').join('');
function renderCourses(){
 const level = $('level').value;
 const goal = $('goal').value;
 const professional = 'Inglés profesional';
 const eligible = !level || ['B2','C1','C2'].includes(level);
 const filtered = courses.filter(course => {
  if (goal && course.goal !== goal) return false;
  if (course.goal === professional) return eligible;
  return !level || course.level.includes(level);
 });
 if (goal === professional && !eligible) {
  $('count').textContent = 'Se requiere de un nivel mínimo intermedio B2 para tomar cursos de Inglés para profesionales.';
 } else {
  $('count').textContent = filtered.length ? filtered.length+' de '+courses.length+' cursos' : 'Sin coincidencias. Prueba con otro nivel o limpia los filtros.';
 }
 $('cards').innerHTML=filtered.map(c=>`<article class="course-card">
 <p class="course-level">${c.level} · ${c.goal}</p><h2 class="course-name">${c.title}</h2>
 <p class="course-description">${c.desc}</p>
 <div class="course-details"><strong>5 meses · 2 clases por semana</strong><a href="horarios.html">Ver días y horas</a>
 <p><b>$40</b> al mes o <b>$180</b> por el curso completo (ya incluido el 10 % de descuento).</p>
 <a class="button button-primary" href="prueba.html?curso=${c.id}">Toma la prueba de ubicación</a>
 <a class="button button-secondary" href="inscripcion.html?curso=${c.id}">Inscríbete directamente</a></div></article>`).join('');
}
if($('filters')){
 $('filters').onchange=renderCourses;
 $('filters').onreset=()=>setTimeout(renderCourses);
 renderCourses();
}
const storageKey='pept-v3';
function readAttempt(){
 try{return JSON.parse(sessionStorage.getItem(storageKey))}catch{return null}
}
if($('signup')){
 if(params.has('resultado') && readAttempt()?.done) location.replace('prueba.html');

 const options=items=>items.map((s,i)=>`<option value="${i}">${s}</option>`).join('');
 $('signup').innerHTML=`<h1>Solicita tu cupo</h1>
 <p>5 meses · Dos clases por semana de dos horas cada una.</p>
 <form id="request">
 <label>Nombre y apellido<input required id="name" autocomplete="name" maxlength="75" pattern=".*\\S.*"></label>
 <label>Curso<select id="course" required><option value="">Elige tu curso</option>${options(courses.map(label))}</select></label>
 <label>Días de clase<select id="day" required><option value="">Elige tus días</option>${options(slots)}</select></label>
 <label>Hora de Ecuador<select id="hour" required><option value="">Elige la hora</option>${options(classHours)}</select></label>
 <label>Forma de pago<select id="pay" required><option value="">Elige una opción</option><option>$40 mensuales</option><option>$180 por el curso completo</option></select></label>
 <p>Confirma el envío del mensaje en WhatsApp. La academia verificará el cupo antes del pago.</p>
 <button class="button button-primary">Solicitar inscripción por WhatsApp</button></form>`;
 $('course').value=selected??'';

 $('request').onsubmit=e=>{
  e.preventDefault();
  const text=['Hola, PlisCompany. Soy '+$('name').value.trim()+'.','Quiero inscribirme en '+label(courses[$('course').value]),slots[$('day').value]+', de '+classHours[$('hour').value]+' (Hora Ecuador).','Pago: '+$('pay').value].join('\n');
  location.href=whatsapp(text);
 };
}
