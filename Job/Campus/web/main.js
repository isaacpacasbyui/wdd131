const $=q=>document.querySelector(q), main=$('main'), dialog=$('dialog')
const catalog='https://isaacpacasbyui.github.io/wdd131/Job/english'
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const paths={
 audio:'M3 14v-2a9 9 0 1 1 18 0v2M3 13h4v8H5a2 2 0 0 1-2-2zM21 13h-4v8h2a2 2 0 0 0 2-2z',
 video:'M3 5h18v14H3zM10 9l5 3-5 3z',
 arrow:'M5 12h14m-6-6 6 6-6 6', lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
 book:'M12 7Q6 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 2v13',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2Q3 12 12 22q9-10 0-20',
 math:'M18 7V4H5l8 8-8 8h13v-3', bolt:'M14 2 4 14h7l-1 8 10-12h-7z',
 home:'M2 11 12 3l10 8m-17-2v12h5v-7h4v7h5V9',
 rise:'M2 18 10 10l4 4 8-9m-7 0h7v7',user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
 cap:'M1 9 12 4l11 5-11 5zM5 11v6q7 5 14 0v-6M22 10v7',
 out:'M6 18 18 6M7 6h11v11',down:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5'
}
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`
const logo=`<a class="brand" href="#inicio"><svg viewBox="0 0 50 50" aria-hidden="true"><circle cx="25" cy="25" r="24" fill="#102d56"/><circle cx="32" cy="24" r="8" fill="#ffc447"/><path fill="white" d="M9 36Q17 32 24 34Q24 25 19 17L11 26Q10 18 17 16L7 17Q11 11 18 14L14 7Q20 7 21 13Q27 6 33 10L23 15Q32 13 34 21L22 17Q28 25 28 34Q35 33 41 36Q31 35 24 38T9 36M13 40Q19 43 26 40T38 40Q25 47 13 40"/></svg>PlisCompany</a>`
let state,u,courses,role,course,section
const names=['Inglés','Ciencias básicas','Ingeniería eléctrica','Electricidad residencial','Superación personal']
const levels=['A1','A2','B1','B2','C1','A1–A2','B1–B2','C1–C2','Business English']
const category=i=>i<5?'Inglés general':i<8?'Conversación':'Inglés profesional'
const btn=(a,t,c='primary')=>`<button type="button" class="${c}" data-do="${a}">${t}</button>`
const link=(h,t,c='')=>`<a class="${c}" href="${h}">${t}</a>`
const head=(t,sub='',back='#inicio',label='Inicio')=>`<div class="wrap page">${link(back,'‹ &nbsp; '+label,'back')}<h1>${esc(t)}</h1><p>${esc(sub)}</p>`
const card=(a,k,t,sub='')=>btn(a,`<i>${icon(k)}</i><strong>${t}</strong><small>${sub}</small>${icon('arrow')}`,'box')
function pop(title,html){
 $('#modal').innerHTML='<h2>'+title+'</h2>'+html
 $('#error').textContent=''
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
 dialog.querySelector('input:not([type=hidden])')?.focus()
}
function fail(e){
 if(!dialog.open)pop('Aviso','')
 $('#error').textContent=e.message
}
async function api(path,body,method){
 const form=body instanceof FormData
 const r=await fetch(path,{method:method||(body?'POST':'GET'),headers:{'X-Campus':'1',...(!form&&body?{'Content-Type':'application/json'}:{})},body:form?body:JSON.stringify(body)})
 const data=await r.json()
 if(!r.ok)throw Error(typeof data.detail==='string'?data.detail:'Revisa los campos e intenta de nuevo.')
 return data
}
async function refresh(){
 state=await api('/api')
 u=state.user
 courses=state.courses
}
function home(){
 main.innerHTML=`<section class="hero"><div class="wrap"><div class="kicker">${icon('cap')} CAMPUS VIRTUAL</div>
 <h1>Tu espacio para<br><em>seguir creciendo.</em></h1>
 <p>Encuentra tus libros, audios, videos y exámenes<br class="wide"> en un solo lugar.</p>
 ${link('#areas','Explorar áreas '+icon('arrow'),'gold')}</div></section>
 <section class="wrap areas" id="areas"><h2>Áreas de estudio</h2>
 <div class="tiles">${names.map((name,i)=>`<a class="tile t${i}" ${i?'aria-disabled="true"':'href="#ingles"'}><div class="photo"></div><div class="tilebody"><i>${icon(['globe','math','bolt','home','rise'][i])}</i><strong>${name}</strong><small>${i?icon('lock')+' Próximamente':'9 cursos '+icon('arrow')}</small></div></a>`).join('')}</div></section>`
}
function english(){
 main.innerHTML=head('Cursos de inglés','Selecciona tu curso para acceder al material de estudio.')+
 [[0,1,2],[3,4],[5,6,7],[8]].map((row,j)=>`<div class="grid row r${j}">${row.map(i=>btn('choose:'+i,`<span>${levels[i]} · ${category(i)}</span><strong>${courses[i]}</strong>${i===8?'<small>Para niveles B2, C1 y C2</small>':''}${icon('arrow')}`,'box')).join('')}</div>`).join('')+'</div>'
}
const input=(key,title,extra='',value='')=>`<label>${title}<input name="${key}" value="${esc(value)}" ${extra}></label>`
function login(r){
 role=r
 pop(({admin:'Administrativo',teacher:'Académico',student:'Acceso al curso',owner:'Gerencia general'})[r],
 `<p>${r==='student'?esc(course)+' · ':''}${r==='owner'?'Ingresa tu contraseña privada.':'Tu clave se forma con tu primer nombre, apellido paterno y año de nacimiento.'}</p>
 <form id="login">${r==='owner'?'':input('first','Primer nombre','required autocomplete="given-name"')+input('paternal','Apellido paterno','required')+input('year','Año de nacimiento','required inputmode="numeric" pattern="[0-9]{4}" maxlength="4"')}${r==='owner'||state.strict?input('password',r==='owner'?'Contraseña':'Código privado','type="password" required autocomplete="current-password"'):''}<button class="primary">Ingresar ${icon('arrow')}</button></form>${r==='admin'?btn('login:owner','Acceso de gerencia general','plain'):''}`)
}
const manage=()=>u?.role==='owner'||u?.role==='admin'
const canAdmin=()=>u?.role==='owner'||u?.assignment==='Gerente'
const sheets=()=>Object.keys(state.sheets).filter(r=>r!=='admin'||canAdmin())
function panel(){
 if(!manage())return home()
 main.innerHTML=head('Administración','Bienvenido/a, '+u.first)+`<div class="grid">${sheets().map(r=>card('add:'+r,r==='teacher'?'cap':'user','Agregar '+state.sheets[r].toLowerCase())).join('')}</div>
 <div class="actions">${btn('view','Visualizar información')}${u.role==='owner'?link('#gestion','Gestionar materiales','light')+link('#privada','Mi hoja privada','light'):''}</div></div>`
}
const prefixes='593 Ecuador|57 Colombia|51 Perú|58 Venezuela|54 Argentina|591 Bolivia|55 Brasil|56 Chile|595 Paraguay|598 Uruguay|52 México|1 EE. UU. / Canadá|34 España|502 Guatemala|503 El Salvador|504 Honduras|505 Nicaragua|506 Costa Rica|507 Panamá|53 Cuba|1 Puerto Rico / Rep. Dominicana|44 Reino Unido|33 Francia|49 Alemania|39 Italia|351 Portugal|61 Australia|81 Japón|86 China|91 India|7 Rusia'.split('|')
const options=(items,v)=>items.map(s=>`<option ${v===s?'selected':''}>${esc(s)}</option>`).join('')
function edit(r,p={}){
 role=r
 const personal=(k,t)=>input(k,t,'maxlength="70" '+(k==='middle'?'':'required'),p[k])
 const list=r==='admin'?state.posts:r==='student'?courses.slice(0,9):courses
 pop((p.id?'Editar':'Agregar')+' · '+state.sheets[r],`<form id="person" data-id="${p.id||''}"><div class="pair">
 ${personal('first','Primer nombre')}${personal('middle','Segundo nombre (opcional)')}${personal('paternal','Apellido paterno')}${personal('maternal','Apellido materno')}</div>
 ${input('birth','Fecha de nacimiento','type="date" min="1900-01-01" required',p.birth)}
 <div class="pair"><label>Código de país<select name="prefix">${prefixes.map(s=>`<option value="+${s.split(' ')[0]}" ${p.prefix==='+'+s.split(' ')[0]?'selected':''}>+${s}</option>`).join('')}</select></label>
 ${input('phone','Número de WhatsApp','required type="tel" pattern="[0-9]{6,14}" placeholder="991234567"',p.phone)}</div>
 <label>${r==='admin'?'Cargo':r==='teacher'?'Curso que imparte':'Curso de inglés'}<select required name="assignment"><option value="">Selecciona una opción</option>${options(list,p.assignment)}</select></label>
 ${p.id&&state.strict?'<label><input type="checkbox" name="reset"> Generar un nuevo código privado</label>':''}
 <div id="confirm" aria-live="polite"></div><button class="primary">Enviar información</button></form>`)
 $('#person').oninput=()=>{delete $('#person').dataset.confirmed;$('#confirm').innerHTML=''}
}
let rows=[]
async function table(r){
 if(!manage()||!sheets().includes(r))return panel()
 role=r
 rows=await api('/records/'+r)
 main.innerHTML=head(state.sheets[r],'','#panel','Administración')+`<div class="actions">${sheets().map(k=>link('#hoja/'+k,state.sheets[k],r===k?'primary':'light')).join('')}</div>
 <div class="scroll"><table><thead><tr>${['Nombres','Apellidos','Nacimiento','WhatsApp',r==='admin'?'Cargo':'Curso',''].map(s=>'<th>'+s+'</th>').join('')}</tr></thead>
 <tbody>${rows.map((p,i)=>`<tr><td>${esc(p.first+' '+p.middle)}</td><td>${esc(p.paternal+' '+p.maternal)}</td><td>${p.birth}</td><td>${p.prefix} ${p.phone}</td><td>${esc(p.assignment)}</td><td>${btn('edit:'+i,'Editar','light')}</td></tr>`).join('')}</tbody></table>${rows.length?'':'<p>Aún no hay registros.</p>'}</div>
 <div class="actions">${btn('add:'+r,'Agregar registro')}${link('/records/'+r+'?excel=true',icon('down')+' Descargar Excel','light')}</div></div>`
}
function classroom(i){
 course=courses[i]
 if(!u||!course||(u.role!=='owner'&&u.assignment!==course))return english()
 const back=u.role==='owner'?'#gestion':'#inicio'
 main.innerHTML=head(course,'Elige el material que quieres consultar.',back,u.role==='owner'?'Gestionar materiales':'Inicio')+`<div class="grid">${card('library:student','book','Material estudiante')}${u.role!=='student'?card('library:teacher','cap','Material académico profesor'):''}</div></div>`
}
const folders={Libros:'Libros',Audios:'Audios',Videos:'Videos',Examenes:'Exámenes'}
const formats={Libros:'.pdf',Audios:'.mp3',Videos:'.mp4',Examenes:'.pdf,.mp3,.mp4'}
let currentFolder='Libros'
function pathFor(s,folder){
 return '#material/'+courses.indexOf(course)+'/'+s+(folder?'/'+folder:'')
}
function library(s){
 section=s
 const english=!!state.folders[courses.indexOf(course)]
 const labels=['Libros en PDF','Audios en MP3','Videos en MP4','Archivos de evaluación']
 main.innerHTML=head(s==='student'?'Material estudiante':'Material académico profesor',course,'#curso/'+courses.indexOf(course),'Volver al curso')+
 '<div class="grid resources">'+Object.entries(folders).map(([key,title],i)=>card('folder:'+key,['book','audio','video','cap'][i],title,english?labels[i]:i===3?'Próximamente':labels[i])).join('')+'</div></div>'
}
const fileUrl=()=>'/files/'+encodeURIComponent(course)+'/'+section+'?category='+currentFolder
async function books(){
 const page=location.hash
 const files=await api(fileUrl())
 if(page!==location.hash)return
 const editor=u.role!=='student'
 const dir=state.folders[courses.indexOf(course)]
 const group=section==='student'?'Estudiante':'Profesor'
 const folderHint=dir&&u.role==='owner'?`<aside>También puedes copiar archivos en esta carpeta de Windows y pulsar <b>Actualizar</b>.<code>Campus\\Materiales\\Ingles\\${dir}\\${group}\\${currentFolder}</code></aside>`:''
 main.innerHTML=head(folders[currentFolder],course+' · '+(section==='student'?'Material estudiante':'Material académico profesor'),pathFor(section),'Volver a materiales')+
 `<div class="actions">${Object.keys(folders).map(k=>btn('folder:'+k,folders[k],currentFolder===k?'primary':'light')).join('')}</div>
 ${folderHint}
 ${currentFolder==='Examenes'?'<p>Los archivos de esta sección se pueden descargar. Los exámenes interactivos estarán disponibles próximamente.</p>':''}
 <div class="actions"><b>${files.length} ${files.length===1?'archivo':'archivos'}</b>${btn('refresh','Actualizar','light')}${editor?btn('upload','Subir material'):''}</div>
 ${files.map(f=>`<article><div class="filelabel">${f.unit?'<small>'+esc(f.unit)+'</small>':''}<strong>${esc(f.name)}</strong></div><small>${f.size<1048576?Math.ceil(f.size/1024)+' KB':(f.size/1048576).toFixed(2)+' MB'}</small>${link('/download/'+f.id,icon('down')+' Descargar','primary')}${editor?btn('remove:'+f.id,f.id.startsWith('m')?'Retirar':'Eliminar','plain'):''}</article>`).join('')||'<p>Todavía no hay archivos en esta sección.</p>'}</div>`
}
function dashboard(){
 return manage()?'#panel':'#curso/'+courses.indexOf(u.assignment)
}
async function render(){
 dialog.close()
 const [page,id,group,folder]=location.hash.slice(1).split('/')
 $('nav').innerHTML=logo+`<div>${link('#inicio','Inicio',!page||page==='inicio'?'active':'')}${link('#areas','Áreas de estudio',page==='areas'||page==='ingles'?'active':'')}${u?link(dashboard(),manage()?'Mi panel':'Mi curso','light')+btn('exit','Salir','plain'):link(catalog,'Ver cursos '+icon('out'),'navbutton')}</div>`
 $('#staff').innerHTML=icon('lock')+' Acceso del personal'
 if(page==='ingles')english()
 else if(page==='panel')panel()
 else if(page==='privada'&&u?.role==='owner')main.innerHTML=head('Mi hoja privada','','#panel','Administración')+'<article>'+esc(u.first)+' · Gerente general</article><p>Contraseña protegida. Puedes cambiarla con la opción --clave en el servidor.</p></div>'
 else if(page==='gestion'&&u?.role==='owner')main.innerHTML=head('Gestionar materiales','Elige un curso. Las áreas en preparación solo están disponibles para el personal autorizado.','#panel','Administración')+'<div class="grid">'+courses.map((t,i)=>link('#curso/'+i,t+' '+icon('arrow'),'light')).join('')+'</div></div>'
 else if(page==='hoja')await table(id)
 else if(page==='material'&&u&&courses[id]&&['student','teacher'].includes(group)&&
 (u.role==='owner'||(u.assignment===courses[id]&&(u.role==='teacher'||(u.role==='student'&&group==='student'))))){
 course=courses[id]
 section=group
 if(Object.hasOwn(folders,folder)){
 currentFolder=folder
 main.innerHTML='<p class="wrap page">Cargando materiales…</p>'
 await books()
 }else library(group)
 }
 else if(page==='curso')classroom(id)
 else home()
 if(page==='areas')$('#areas').scrollIntoView()
 else scrollTo(0,0)
}
function go(h){if(location.hash!==h)history.pushState(null,'',h);return render()}
window.onhashchange=()=>render().catch(fail)
$('#staff').onclick=()=>pop('Acceso del personal',btn('login:admin','Administrativo')+btn('login:teacher','Académico','light'))
$('.close').onclick=()=>dialog.close()
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-do]')
 if(!b)return
 const [a,v]=b.dataset.do.split(':')
 try{
 switch(a){
 case 'choose':
 course=courses[v]
 if(u?.role==='owner'||u?.assignment===course)return go('#curso/'+v)
 pop('¿Eres estudiante?',`<p>${course}</p>`+btn('login:student','Sí, soy estudiante')+btn('visitor','No, no soy estudiante','light'));break
 case 'visitor':pop('Lo sentimos',`<p>Aún no puedes acceder a los cursos. Te invito a que des clic en el siguiente enlace para que revises nuestros cursos, escojas el que más te guste y sigas avanzando académicamente.</p>${link(catalog,'Revisar nuestros cursos '+icon('out'),'primary')}`);break
 case 'login':login(v);break
 case 'exit':await api('/logout',{});location.replace('/');break
 case 'add':edit(v);break
 case 'edit':edit(role,rows[v]);break
 case 'view':go('#hoja/student');break
 case 'yes':$('#confirm').textContent='Por favor, escribe el segundo nombre de la persona en el recuadro.';$('#person').elements.middle.focus();break
 case 'no':$('#person').dataset.confirmed='1';$('#confirm').textContent='Está bien, no hay problema. Pulsa nuevamente el botón «Enviar información».';break
 case 'library':await go(pathFor(v));break
 case 'folder':
 if(v==='Examenes'&&!state.folders[courses.indexOf(course)])pop('Exámenes','<p>Próximamente.</p>')
 else await go(pathFor(section,v))
 break
 case 'refresh':await books();break
 case 'upload':pop('Subir material',`<p>${course} · ${section==='student'?'Estudiantes':'Profesores'} · ${folders[currentFolder]}</p><form id="upload"><label>${formats[currentFolder].replaceAll('.','').replaceAll(',',', ').toUpperCase()} · hasta 1 GB<input required type="file" name="file" accept="${formats[currentFolder]}"></label><button class="primary">Subir archivo</button></form>`);break
 case 'remove':if(confirm(v.startsWith('m')?'¿Mover el archivo a Materiales / Retirados? Dejará de estar disponible en el curso.':'¿Eliminar este archivo de la versión anterior de forma permanente?')){await api('/asset/'+v,undefined,'DELETE');await books()}break

 }
 }catch(err){fail(err)}
})
document.addEventListener('submit',async e=>{
 e.preventDefault()
 const f=e.target, data=new FormData(f), x=Object.fromEntries(data)
 $('#error').textContent=''
 const submit=f.querySelector('button.primary')
 submit.disabled=true
 try{
 if(f.id==='login'){
 await api('/login',{...x,role,course:course||''})
 await refresh()
 await go(dashboard())
 if(u.role==='student')pop('¡Bienvenido/a a tu curso!','<p>¡Recuerda que tú puedes lograr todo!</p>'+btn('close','Continuar'))
 }else if(f.id==='person'){
 if(!x.middle.trim()&&!f.dataset.confirmed){
 $('#confirm').innerHTML='<p>¿La persona tiene un segundo nombre?</p>'+btn('yes','Sí tiene un segundo nombre','light')+btn('no','No tiene un segundo nombre','light')
 return
 }
 const result=await api('/records/'+role,{...x,id:Number(f.dataset.id)||null,confirmed:!!f.dataset.confirmed,reset:!!x.reset})
 await refresh()
 if(!u){location.replace('/');return}
 await render()
 pop('Información guardada',`<p>Acceso individual</p><strong>${esc(x.first)} · ${esc(x.paternal)} · ${x.birth.slice(0,4)}</strong>${result.code?'<p>Código privado para iniciar sesión. Cópialo ahora y entrégalo en privado.</p><code>'+result.code+'</code>':''}`+btn('close','Listo'))
 }else if(f.id==='upload'){
 submit.textContent='Subiendo…'
 await api(fileUrl(),data)
 dialog.close();await books()
 }
 }catch(err){fail(err)}finally{submit.disabled=false;if(f.id==='upload')submit.textContent='Subir archivo'}
})
dialog.addEventListener('click',e=>{if(e.target.closest('[data-do="close"]'))dialog.close()})
refresh().then(render).catch(fail)
