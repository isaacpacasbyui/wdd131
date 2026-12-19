"use strict";
(()=>{
 const modal=document.createElement('dialog');
 modal.id='editor';
 modal.setAttribute('aria-labelledby','staffTitle');
 document.body.append(modal);
 let tab='courses';
 const groups={courses:'Cursos',days:'Días',hours:'Horas'};
 const goals=['Inglés general','Conversación','Inglés profesional'];
 const ranges=[['A1','A2','B1','B1+','B2','C1'],['A1–A2','B1–B1+','B2–C1'],['Business English']];
 function frame(title,html){
  modal.innerHTML='<div class="ed-top"><h2 id="staffTitle">'+title+'</h2><button id="closeStaff" aria-label="Cerrar">×</button></div>'+html+'<p id="feedback" role="status"></p>';
  $('closeStaff').onclick=()=>modal.close();
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
 }
 function apply(data){
  try{sessionStorage.setItem(baseKey,JSON.stringify(data));sessionStorage.setItem(draftKey,JSON.stringify(data))}
  catch{$('feedback').textContent='Activa el almacenamiento de la pestaña y vuelve a intentar.';return}
  location.reload();
 }
 function login(){
  frame('Acceso del personal',`<form id="login"><label>Tu primer dog se llamó…<input type="password" required id="key" autocomplete="off" autofocus></label>
  <p>Acceso a la vista previa. Para publicar necesitas permisos en GitHub.</p><button class="button button-primary">Entrar</button></form>`);
  $('login').onsubmit=async e=>{
   e.preventDefault();
   if(!window.crypto?.subtle){$('feedback').textContent='Abre el sitio con HTTPS o en localhost.';return}
   const bytes=new TextEncoder().encode($('key').value.trim());
   $('key').value='';
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
   if(hash!=='5aa0250ed0074c3f1171a5ef6aa47818228b38bc2d331418f9dc259b08f82851'){
    $('feedback').textContent='Respuesta incorrecta. Inténtalo de nuevo.';return
   }
   sessionStorage.setItem(draftKey+'-tab','courses');apply(window.plisCatalog);
  };
 }
 const baseKey=draftKey+'-original';
 const api='https://api.github.com/repos/isaacpacasbyui/wdd131/contents/Job/english/catalogo.js';
 const site='https://isaacpacasbyui.github.io/wdd131/Job/english/';
 const conflict='El catálogo cambió en GitHub. No se sobrescribió. Conserva tus cambios, revisa la versión publicada y vuelve a editar desde ella.';
 function publish(){
  if(new URL('.',location.href).href!==site || window.top!==window.self){
   frame('Publicación directa',`<p>Para proteger tu token, edita y publica desde <a href="${site}" target="_blank" rel="noopener">tu sitio de GitHub Pages</a>. El borrador de esta pestaña no se transfiere.</p>`);
   return;
  }
  const base=sessionStorage.getItem(baseKey);
  if(!base){
   frame('Borrador anterior','<p>Este borrador no tiene versión de referencia. Anota los cambios, sal del modo edición y vuelve a entrar.</p>');
   return;
  }
  const counts=['courses','days','hours'].map(k=>draft[k].filter(x=>x.visible).length);
  frame('Publicar en GitHub',`<p><b>Oferta visible</b> · ${counts[0]} cursos · ${counts[1]} opciones de días · ${counts[2]} horas</p>
  ${counts.includes(0)?'<p><b>Atención. Esta configuración cierra las inscripciones.</b></p>':''}
  <p>Se actualizará Job/english/catalogo.js en la rama main de isaacpacasbyui/wdd131.</p>
  <form id="pushForm" autocomplete="off">
  <label>Token de GitHub<input type="password" id="pat" autocomplete="off" autocapitalize="off" spellcheck="false" required></label>
  <p>Usa un token de corta duración limitado a wdd131 con Contents en Read and write. El editor lo usa solo para esta operación.</p>
  <div class="ed-top"><button id="push" class="button button-primary">Guardar y publicar cambios</button><button type="button" id="back">Volver</button></div></form>`);
  $('back').onclick=panel;
  const field=$('pat'),form=$('pushForm'),feedback=$('feedback');
  const clear=()=>{field.value=''};
  modal.addEventListener('close',clear,{once:true});
  window.addEventListener('pagehide',clear,{once:true});
  let busy=false;
  modal.oncancel=e=>{if(busy)e.preventDefault()};
  form.onsubmit=async e=>{
   e.preventDefault();
   if(busy)return;
   const token=field.value.trim();
   clear();
   if(!/^github_pat_[a-zA-Z0-9_]+$/.test(token)){
    feedback.textContent='Usa un token de acceso personal de permisos detallados (fine-grained).';return;
   }
   busy=true;
   const controls=[field,$('push'),$('back'),$('closeStaff')];
   controls.forEach(el=>el.disabled=true);
   feedback.textContent='Comprobando la versión en GitHub…';
   const headers={Authorization:'Bearer '+token,Accept:'application/vnd.github+json'};
   async function request(body){
    const res=await fetch(api+(body?'':'?ref=main'),{
     method:body?'PUT':'GET',credentials:'omit',redirect:'error',cache:'no-store',
     referrerPolicy:'no-referrer',signal:AbortSignal.timeout(25000),
     headers:body?{...headers,'Content-Type':'application/json'}:headers,
     body:body?JSON.stringify(body):undefined
    });
    if(!res.ok)throw {notice:({
     401:'Token inválido o vencido.',
     403:'GitHub rechazó la operación. Revisa los permisos de escritura, las reglas de main y los límites de uso.',
     404:'Revisa el acceso a wdd131 y la existencia de Job/english/catalogo.js en main.',
     409:conflict,422:'GitHub rechazó el cambio. Comprueba las reglas de main y la versión del catálogo.'
    })[res.status]||'GitHub respondió con el código '+res.status+'. Comprueba el repositorio antes de reintentar.'};
    return res.json();
   }
   try{
    const file=await request();
    if(file.encoding!=='base64'||!file.sha||!file.content)throw {notice:'No se pudo leer la versión del catálogo.'};
    const source=new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0)));
    const match=source.match(/^\s*window\.plisCatalog\s*=\s*(\{[\s\S]*\})\s*;?\s*$/);
    if(!match)throw {notice:'El formato del catálogo cambió. No se reemplazó el archivo.'};
    const remote=JSON.stringify(JSON.parse(match[1])),local=JSON.stringify(draft);
    const same=remote===local;
    if(!same){
     if(remote!==base)throw {notice:conflict};
     feedback.textContent='Guardando en GitHub…';
     const bytes=new TextEncoder().encode('window.plisCatalog = '+JSON.stringify(draft,null,2)+';\n');
     let binary='';
     for(const byte of bytes)binary+=String.fromCharCode(byte);
     const result=await request({branch:'main',sha:file.sha,content:btoa(binary),message:'Actualizar cursos y horarios de PlisCompany'});
     if(!result.commit?.sha)throw {notice:'Comprueba el guardado en GitHub antes de reintentar.'};
    }
    sessionStorage.setItem(baseKey,local);
    frame(same?'El catálogo ya está actualizado':'Cambios guardados en GitHub',
     '<p>GitHub Pages puede tardar unos minutos en mostrar la versión guardada. Puedes seguir editando en esta pestaña.</p><a target="_blank" rel="noopener" href="https://github.com/isaacpacasbyui/wdd131/commits/main/Job/english/catalogo.js">Ver historial en GitHub</a>');
   }catch(error){
    feedback.textContent=error.notice||'No se pudo confirmar el guardado. Revisa tu conexión y el historial en GitHub. Tu borrador sigue aquí.';
   }finally{
    busy=false;controls.forEach(el=>el.disabled=false);
   }
  };
 }
 function panel(){
  const rows=draft[tab], course=tab==='courses';
  frame('Editar oferta',`<div class="ed-top">${Object.entries(groups).map(([id,title])=>`<button data-tab="${id}" aria-pressed="${tab===id}">${title}</button>`).join('')}</div>
  <p>Los días y las horas se combinan para todos los cursos. Los cambios se guardan en esta pestaña durante la vista previa.</p>
  <div class="ed-top"><button id="add">＋ Agregar</button><button id="publish">Publicar en GitHub</button></div>
  <ul class="ed-list">${rows.map((row,i)=>`<li><div><b>${esc(course?label(row):row.name)}</b><small>${row.visible?'Visible':'Oculto'}</small></div>
  <div class="ed-top"><button data-action="edit" data-i="${i}">Editar</button><button data-action="toggle" data-i="${i}">${row.visible?'Ocultar':'Mostrar'}</button><button data-action="remove" data-i="${i}">Quitar</button></div></li>`).join('')}</ul>`);
  $('publish').onclick=publish;
  $('add').onclick=()=>edit(null);
  modal.querySelectorAll('[data-tab]').forEach(btn=>btn.onclick=()=>{tab=btn.dataset.tab;panel()});
  modal.querySelectorAll('[data-action]').forEach(btn=>btn.onclick=()=>{
   const i=Number(btn.dataset.i),row=rows[i];
   if(btn.dataset.action==='edit')return edit(i);
   if(btn.dataset.action==='remove'){
    if(!confirm('¿Quitar '+(course?label(row):row.name)+' del borrador?'))return;
    rows.splice(i,1);
   }else row.visible=!row.visible;
   commit();
  });
 }
 function commit(){
  sessionStorage.setItem(draftKey,JSON.stringify(draft));
  sessionStorage.setItem(draftKey+'-tab',tab);
  location.reload();
 }
 function edit(index){
  const course=tab==='courses',rows=draft[tab],row=rows[index]||{};
  const opts=values=>values.map(v=>'<option>'+v+'</option>').join('');
  frame((index===null?'Agregar · ':'Editar · ')+groups[tab],`<form id="change">
  ${course?`<label>Objetivo<select id="kind">${opts(goals)}</select></label>
  <label>Nivel<select id="range"></select></label>
  <label>Nombre del curso<input required maxlength="75" id="titleEdit"></label>
  <label>Descripción<textarea required maxlength="300" id="description"></textarea></label>`:
  `<label>${tab==='days'?'Días de clase':'Hora de Ecuador'}<input required maxlength="70" id="titleEdit" placeholder="${tab==='days'?'Lunes y jueves':'8:00 p. m. a 10:00 p. m.'}"></label>`}
  <label>Estado<select id="show"><option>Visible</option><option>Oculto</option></select></label>
  <div class="ed-top"><button class="button button-primary">Guardar borrador</button><button type="button" id="back">Cancelar</button></div></form>`);
  $('back').onclick=panel;
  $('show').selectedIndex=row.visible===false?1:0;
  $('titleEdit').value=row.title||row.name||'';
  if(course){
   $('kind').value=row.goal||goals[0];
   $('kind').onchange=()=>$('range').innerHTML=opts(ranges[$('kind').selectedIndex]);
   $('kind').onchange();
   if(row.level)$('range').value=row.level;
   $('description').value=row.desc||'';
  }
  $('change').onsubmit=e=>{
   e.preventDefault();
   const title=$('titleEdit').value.trim(),desc=course?$('description').value.trim():'';
   if(!title||(course&&!desc)){$('feedback').textContent='Completa los campos.';return}
   const value=course?{title,desc,level:$('range').value,goal:$('kind').value,id:row.id??draft.nextId}:{name:title};
   const key=r=>(course?label(r):r.name).toLowerCase();
   if(rows.some((r,i)=>i!==index&&key(r)===key(value))){$('feedback').textContent='Ya existe esa opción.';return}
   value.visible=!$('show').selectedIndex;
   if(index===null){rows.push(value);if(course)draft.nextId++}
   else rows[index]=value;
   commit();
  };
 }
 $('staff').onclick=draft?panel:login;
 if(!draft)return;
 const bar=document.createElement('div');
 bar.id='draftBar';bar.className='ed-top';
 bar.innerHTML='<b>Modo edición · Vista previa local</b><button id="manage">Editar cursos y horarios</button><button id="export">Publicar en GitHub</button><button id="leave">Salir y descartar</button>';
 document.body.prepend(bar);
 $('manage').onclick=panel;$('export').onclick=publish;
 $('leave').onclick=()=>{
  if(!confirm('¿Salir y eliminar la vista previa local? Los cambios sin publicar se perderán.'))return;
  sessionStorage.removeItem(baseKey);sessionStorage.removeItem(draftKey);location.reload();
 };
 const reopen=sessionStorage.getItem(draftKey+'-tab');if(!reopen)return;tab=reopen;
 sessionStorage.removeItem(draftKey+'-tab');
 panel();
})();
window.addEventListener('pageshow',event=>{
 if(event.persisted && sessionStorage.getItem(draftKey)!==(draft?JSON.stringify(draft):null)) location.reload();
});
