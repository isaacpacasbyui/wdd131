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
  try{sessionStorage.setItem(draftKey,JSON.stringify(data))}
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
 function publish(){
  const source='window.plisCatalog = '+JSON.stringify(draft,null,2)+';\n';
  frame('Publicar en GitHub',`<p>Solo tú ves este borrador. Elige una de estas opciones para actualizar el sitio.</p>
  <p><b>Desde tu computadora</b> · Descarga el archivo, reemplaza catalogo.js en la carpeta del sitio y sube el cambio a GitHub.</p>
  <a class="button button-primary" id="download" download="catalogo.js">Descargar catalogo.js</a>
  <p><b>Desde GitHub</b> · Copia el contenido, abre catalogo.js en tu repositorio, pulsa el lápiz, reemplaza todo y confirma con «Commit changes».</p>
  <button id="copy">Copiar contenido</button>
  <p>Verifica la publicación en una pestaña privada antes de descartar tu borrador.</p><button id="back">Volver al editor</button>`);
  const url=URL.createObjectURL(new Blob([source],{type:'text/javascript;charset=utf-8'}));
  $('download').href=url;
  modal.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true});
  $('copy').onclick=async()=>{
   try{await navigator.clipboard.writeText(source);$('feedback').textContent='Contenido copiado.'}
   catch{$('feedback').textContent='El navegador bloqueó la copia. Usa la descarga.'}
  };
  $('back').onclick=panel;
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
  if(!confirm('¿Salir y eliminar la vista previa local? Descarga antes los cambios que quieras conservar.'))return;
  sessionStorage.removeItem(draftKey);location.reload();
 };
 const reopen=sessionStorage.getItem(draftKey+'-tab');if(!reopen)return;tab=reopen;
 sessionStorage.removeItem(draftKey+'-tab');
 panel();
})();
window.addEventListener('pageshow',event=>{
 if(event.persisted && sessionStorage.getItem(draftKey)!==(draft?JSON.stringify(draft):null)) location.reload();
});
