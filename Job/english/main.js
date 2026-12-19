"use strict";
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const whatsapp = text => 'https://wa.me/593998800265?text=' + encodeURIComponent(text);

const draftKey='plis-editor-1:'+new URL('.',location.href).pathname;
let draft=null;
try { draft=JSON.parse(sessionStorage.getItem(draftKey)); } catch {}
const catalog=draft || window.plisCatalog;
const courses=catalog.courses.filter(c=>c.visible);
const visibleNames=rows=>rows.filter(row=>row.visible).map(row=>row.name);
const slots=visibleNames(catalog.days), classHours=visibleNames(catalog.hours);
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const openEnrollment=Boolean(courses.length && slots.length && classHours.length);
const closed='<p role="status">Por ahora no hay cupos disponibles. <a href="https://wa.me/593998800265">Consulta por WhatsApp</a>.</p>';
if($('hours')){
 if(!openEnrollment) document.querySelector('.finder-intro').outerHTML=closed;
 for(const [id,values] of [['hours',classHours],['slots',slots]]){
  $(id).previousElementSibling.hidden=!openEnrollment;
  if(openEnrollment) $(id).innerHTML=values.map(t=>'<li>'+esc(t)+'</li>').join('');
 }
}
const label=c=>c.title+' · '+c.level;
const selected=courses.find(c=>String(c.id)===params.get('curso'))?.id??null;
function renderCourses(){
 const level = $('level').value;
 const goal = $('goal').value;
 const professional = 'Inglés profesional';
 const eligible = !level || ['B2','C1','C2'].includes(level);
 if(!courses.length){$('count').textContent='Por ahora no hay cursos disponibles.';$('cards').replaceChildren();return}
 const filtered = courses.filter(course => {
  if (goal && course.goal !== goal) return false;
  if (course.goal === professional) return eligible;
  return !level || course.level.split('–').includes(level);
 });
 if (goal === professional && !eligible) {
  $('count').textContent = 'Se requiere de un nivel mínimo intermedio B2 para tomar cursos de Inglés para profesionales.';
 } else {
  $('count').textContent = filtered.length ? filtered.length+' de '+courses.length+' cursos' : 'Sin coincidencias. Prueba con otro nivel o limpia los filtros.';
 }
 $('cards').innerHTML=filtered.map(({id,level,title,desc,goal})=>{const c={id,level:esc(level),title:esc(title),desc:esc(desc),goal:esc(goal)};return `<article class="course-card">
 <p class="course-level">${c.level} · ${c.goal}</p><h2 class="course-name">${c.title}</h2>
 <p class="course-description">${c.desc}</p>
 <div class="course-details"><strong>5 meses · 2 clases por semana</strong><a href="horarios.html">Ver días y horas</a>
 <p><b>$40</b> al mes o <b>$180</b> por el curso completo (10 % de descuento).</p>
 <a class="button button-primary" href="prueba.html?curso=${c.id}">Toma la prueba de ubicación</a>
 <a class="button button-secondary" href="inscripcion.html?curso=${c.id}">Inscríbete directamente</a></div></article>`}).join('');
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
if($('signup')&&!openEnrollment) $('signup').innerHTML=closed;
else if($('signup')){
 if(params.has('resultado') && readAttempt()?.done) location.replace('prueba.html');

 const options=items=>items.map((s,i)=>`<option value="${i}">${esc(s)}</option>`).join('');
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
 $('course').value=selected===null?'':courses.findIndex(c=>c.id===selected);

 $('request').onsubmit=e=>{
  e.preventDefault();
  const text=['Hola, PlisCompany. Soy '+$('name').value.trim()+'.','Quiero inscribirme en '+label(courses[$('course').value]),slots[$('day').value]+', de '+classHours[$('hour').value]+' (Hora Ecuador).','Pago: '+$('pay').value].join('\n');
  location.href=whatsapp(text);
 };
}
