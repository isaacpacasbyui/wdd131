const $=q=>document.querySelector(q), main=$('main'), dialog=$('dialog')
const catalog='https://isaacpacasbyui.github.io/wdd131/Job/english/'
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
// El índice 21 conserva los identificadores anteriores y añade c22.
const groups=[
 ['Niveles básicos',[0,1]],['Niveles intermedios',[2,21]],['Niveles avanzados',[3,4]],
 ['Conversación',[5,6,7]],['Inglés para profesionales',[8]]
]
const englishIds=groups.flatMap(([,ids])=>ids)
const namesEN={0:'Starter',1:'Elementary',2:'Pre-intermediate',21:'Intermediate',3:'Upper-intermediate',4:'Advanced'}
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
 $('#error').textContent=firebaseError(e).message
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
 <div class="tiles">${names.map((name,i)=>`<a class="tile t${i}" ${i?'aria-disabled="true"':'href="#ingles"'}><div class="photo"></div><div class="tilebody"><i>${icon(['globe','math','bolt','home','rise'][i])}</i><strong>${name}</strong><small>${i?icon('lock')+' Próximamente':englishIds.length+' cursos '+icon('arrow')}</small></div></a>`).join('')}</div></section>`
}
function english(){
 const tile=i=>{
  const title=courses[i].split(' · ')
  const desc=namesEN[i]?title[1]+' ('+namesEN[i]+')':i===8?'Para niveles B2, C1 y C2':title[1]
  return btn('choose:'+i,`<span>Material de ${title[0]}</span><strong>${desc}</strong>${icon('arrow')}`,'box')
 }
 main.innerHTML=head('Cursos de inglés','Selecciona tu curso para acceder al material de estudio.','#areas','Áreas de estudio')+
 groups.map(([heading,ids])=>`<section class="courseGroup"><h2>${heading}</h2><div class="grid row r${ids.length===2?1:ids.length===3?2:3}">${ids.map(tile).join('')}</div></section>`).join('')+'</div>'
}
const input=(key,title,extra='',value='')=>`<label>${title}<input name="${key}" value="${esc(value)}" ${extra}></label>`
function login(r,mode='login'){
 checkCloud()
 if(u){pop('Sesión activa','<p>Para entrar con otra cuenta, cierra tu sesión actual.</p>'+btn('exit','Cerrar sesión'));return}
 role=r
 const normal=mode==='login'
 const title=normal?({admin:'Administrativo',teacher:'Académico',student:'Acceso al curso',owner:'Gerencia general'})[r]:({activate:'Primer ingreso',recover:'Recuperar contraseña',resend:'Reenviar verificación'})[mode]
 const help=normal?(r==='owner'?'Ingresa con la cuenta de gerencia configurada en Firebase.':'Usa el correo que registraste con PlisCompany.'):({activate:'Crea una contraseña para el correo de tu inscripción. Verifica tu correo y vuelve aquí para ingresar.',recover:'Recibirás instrucciones si el correo está registrado.',resend:'Confirma tu cuenta para solicitar un nuevo mensaje.'})[mode]
 pop(title,`<p>${r==='student'?esc(course)+' · ':''}${help}</p>
 <form id="login" data-mode="${mode}">${input('email','Correo electrónico','required type="email" autocomplete="username"')}${mode==='recover'?'':input('password',mode==='activate'?'Nueva contraseña (mínimo 12 caracteres)':'Contraseña',mode==='activate'?'type="password" required minlength="12" autocomplete="new-password"':'type="password" required autocomplete="current-password"')}
 <button class="primary">${normal?'Ingresar':mode==='activate'?'Crear cuenta':'Enviar correo'} ${icon('arrow')}</button></form>
 ${normal?(r!=='owner'?btn('auth:activate','Primera vez · Crear contraseña','light')+btn('auth:resend','Reenviar verificación','plain'):'')+btn('auth:recover','Olvidé mi contraseña','plain')+(r==='admin'?btn('login:owner','Acceso de gerencia general','light'):''):btn('auth:login','Volver a ingresar','plain')}`)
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
 const list=r==='admin'?state.posts:r==='student'?englishIds.map(i=>courses[i]):[...englishIds.map(i=>courses[i]),...courses.filter((_,i)=>!englishIds.includes(i))]
 pop((p.id?'Editar':'Agregar')+' · '+state.sheets[r],`<form id="person" data-id="${esc(p.id||'')}">
 ${input('email','Correo de acceso y de Google Drive','required type="email" maxlength="254" '+(p.id?'readonly':''),p.email)}
 <div class="pair">
 ${personal('first','Primer nombre')}${personal('middle','Segundo nombre (opcional)')}${personal('paternal','Apellido paterno')}${personal('maternal','Apellido materno')}</div>
 ${input('birth','Fecha de nacimiento','type="date" min="1900-01-01" required',p.birth)}
 <div class="pair"><label>Código de país<select name="prefix">${prefixes.map(s=>`<option value="+${s.split(' ')[0]}" ${p.prefix==='+'+s.split(' ')[0]?'selected':''}>+${s}</option>`).join('')}</select></label>
 ${input('phone','Número de WhatsApp','required type="tel" pattern="[0-9]{6,14}" placeholder="991234567"',p.phone)}</div>
 <label>${r==='admin'?'Cargo':r==='teacher'?'Curso que imparte':'Curso de inglés'}<select required name="assignment"><option value="">Selecciona una opción</option>${options(list,p.assignment)}</select></label>
 ${p.id?'<label><input type="checkbox" name="suspended" '+(p.enabled?'':'checked')+'> Suspender acceso</label>':''}
 <div id="confirm"  aria-live="polite"></div><button class="primary">Enviar información</button></form>`)
 $('#person').oninput=()=>{delete $('#person').dataset.confirmed;$('#confirm').innerHTML=''}
}
let rows=[]
async function table(r){
 if(!manage()||!sheets().includes(r))return panel()
 role=r
 rows=await api('/records/'+r)
 main.innerHTML=head(state.sheets[r],'','#panel','Administración')+`<div class="actions">${sheets().map(k=>link('#hoja/'+k,state.sheets[k],r===k?'primary':'light')).join('')}</div>
 <div class="scroll"><table><thead><tr>${['Nombres','Apellidos','Nacimiento','WhatsApp',r==='admin'?'Cargo':'Curso',''].map(s=>'<th>'+s+'</th>').join('')}</tr></thead>
 <tbody>${rows.map((p,i)=>`<tr><td>${esc(p.first+' '+p.middle)}<small>${esc(p.email)}</small>${p.enabled?'':' · Suspendido'}</td><td>${esc(p.paternal+' '+p.maternal)}</td><td>${esc(p.birth)}</td><td>${esc(p.prefix)} ${esc(p.phone)}</td><td>${esc(p.assignment)}</td><td>${btn('edit:'+i,'Editar','light')}</td></tr>`).join('')}</tbody></table>${rows.length?'':'<p>Aún no hay registros.</p>'}</div>
 <div class="actions">${btn('add:'+r,'Agregar registro')}${btn('excel:'+r,icon('down')+' Descargar Excel','light')}</div></div>`
}
function classroom(i){
 course=courses[i]
 if(!u||!course||(u.role!=='owner'&&u.assignment!==course))return english()
 const back=u.role==='owner'?'#gestion':'#inicio'
 main.innerHTML=head(course,'Elige el material que quieres consultar.',back,u.role==='owner'?'Gestionar materiales':'Inicio')+`<div class="grid">${card('library:student','book','Material del estudiante')}${u.role!=='student'?card('library:teacher','cap','Material del profesor'):''}</div></div>`
}
const folders={Libros:'Libros',Audios:'Audios',Videos:'Videos',Examenes:'Exámenes'}

let currentFolder='Libros'
function pathFor(s,folder){
 return '#material/'+courses.indexOf(course)+'/'+s+(folder?'/'+folder:'')
}
function library(s){
 section=s
 const labels=['Libros en PDF','Audios en MP3','Videos en MP4','Archivos de evaluación']
 main.innerHTML=head(s==='student'?'Material del estudiante':'Material del profesor',course,'#curso/'+courses.indexOf(course),'Volver al curso')+
 '<div class="grid resources">'+Object.entries(folders).map(([key,title],i)=>card('folder:'+key,['book','audio','video','cap'][i],title,labels[i])).join('')+'</div></div>'
}

let visibleFiles=[],shownPath=[]
function linkForm(i){
 const f=i===undefined?{}:visibleFiles[i]
 pop(i===undefined?'Agregar enlace':'Editar enlace',`<p>${esc(course)} · ${section==='student'?'Estudiante':'Profesor'} · ${folders[currentFolder]}</p>
 <form id="resource" data-id="${esc(f.id||'')}">
 ${input('title','Título','required maxlength="120" placeholder="Ej. Libro del estudiante"',f.title)}
 ${input('unit','Unidad o tema (opcional)','maxlength="90" placeholder="Ej. Unidad 1"',f.unit)}
 ${input('url','Enlace de Google Drive o Forms','type="url" required maxlength="2048" placeholder="https://drive.google.com/…"',f.url)}
 <p>Comparte en Drive solo con los correos autorizados. Guardar aquí el enlace no concede permisos en Google.</p>
 <button class="primary">Guardar enlace</button></form>`)
}
async function books(){
 const page=location.hash
 const path=collectionPath(course,section,currentFolder)
 const files=await listLinks(path)
 if(page!==location.hash)return
 visibleFiles=files;shownPath=path
 const editor=u.role!=='student'
 main.innerHTML=head(folders[currentFolder],course+' · '+(section==='student'?'Material del estudiante':'Material del profesor'),pathFor(section),'Volver a materiales')+
 `<div class="actions">${Object.keys(folders).map(k=>btn('folder:'+k,folders[k],currentFolder===k?'primary':'light')).join('')}</div>
 <aside>${editor?'Puedes enlazar archivos o carpetas completas. En Drive, usa acceso restringido y comparte con los destinatarios correctos.':'Abre el enlace con la cuenta de Google que registraste. Si Drive te pide acceso, contacta con tu profesor.'}</aside>
 ${currentFolder==='Examenes'?'<p>Puedes abrir las evaluaciones compartidas por el profesor. La corrección automática dentro del campus queda para una próxima versión.</p>':''}
 <div class="actions"><b>${files.length} ${files.length===1?'enlace':'enlaces'}</b>${btn('refresh','Actualizar','light')}${editor?btn('addlink','Agregar enlace'):''}</div>
 ${files.map((f,i)=>`<article><div class="filelabel">${f.unit?'<small>'+esc(f.unit)+'</small>':''}<strong>${esc(f.title)}</strong></div>
 <a class="primary" target="_blank" rel="noopener noreferrer" href="${esc(safeDrive(f.url))}">${icon('out')} ${currentFolder==='Examenes'?'Abrir evaluación':'Abrir en Google Drive'}</a>
 ${editor?btn('editlink:'+i,'Editar','light')+btn('remove:'+i,'Quitar','plain'):''}</article>`).join('')||'<p>Aún no se han publicado enlaces en esta sección.</p>'}</div>`
}
function dashboard(){
 return manage()?'#panel':'#curso/'+courses.indexOf(u.assignment)
}
async function render(){
 dialog.close()
 const [page,id,group,folder]=location.hash.slice(1).split('/')
 $('nav').innerHTML=logo+`<div>${link('#inicio','Inicio',!page||page==='inicio'?'active':'')}${link('#areas','Áreas de estudio',page==='areas'||page==='ingles'?'active':'')}${link(catalog,'Ver cursos '+icon('out'),'navbutton')}${u?link(dashboard(),manage()?'Mi panel':'Mi curso','light')+btn('exit','Salir','plain'):''}</div>`
 $('#staff').innerHTML=icon('lock')+' Acceso del personal'
 if(page==='ingles')english()
 else if(page==='panel')panel()
 else if(page==='privada'&&u?.role==='owner')main.innerHTML=head('Mi hoja privada','','#panel','Administración')+ `<article>${esc(u.first)} · Gerente general</article><p>Cuenta de Firebase · ${esc(u.email)}</p></div>`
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
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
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
 if(u?.role==='owner'||u?.assignment===course)return await go('#curso/'+v)
 if(u?.role==='student')return pop('No estás inscrito/a en este curso.',btn('close','Entendido'))
 pop('¿Eres estudiante?',`<p>${course}</p>`+btn('login:student','Sí, soy estudiante')+btn('visitor','No, no soy estudiante','light'));break
 case 'visitor':pop('Lo sentimos',`<p>Aún no puedes acceder a los cursos. Te invito a que des clic en el siguiente enlace para que revises nuestros cursos, escojas el que más te guste y sigas avanzando académicamente.</p>${link(catalog,'Revisar nuestros cursos '+icon('out'),'primary')}`);break
 case 'login':login(v);break
 case 'exit':await api('/logout',{});location.replace('./');break
 case 'add':edit(v);break
 case 'edit':edit(role,rows[v]);break
 case 'view':go('#hoja/student');break
 case 'yes':$('#confirm').textContent='Por favor, escribe el segundo nombre de la persona en el recuadro.';$('#person').elements.middle.focus();break
 case 'no':$('#person').dataset.confirmed='1';$('#confirm').textContent='Está bien, no hay problema. Pulsa nuevamente el botón «Enviar información».';break
 case 'library':await go(pathFor(v));break
 case 'folder':
 await go(pathFor(section,v))
 break
 case 'refresh':await books();break
 case 'excel':{
 const response=excel(await api('/records/'+v),v)
 saveBlob(await response.blob(),cfg.sheets[v]+'.xlsx');break
 }
 case 'auth':login(role,v);break
 case 'addlink':linkForm();break
 case 'editlink':linkForm(v);break
 case 'remove':{
 const f=visibleFiles[v]
 if(confirm('¿Quitar «'+f.title+'» del campus? El archivo y sus permisos en Drive se conservan.')){
 await FB.deleteDoc(FB.doc(db,...shownPath,f.id));await books()
 }
 break
 }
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
 if(f.dataset.mode!=='login'){
 await activate(x,f.dataset.mode)
 pop('Revisa tu correo','<p>Busca el mensaje de Firebase, también en correo no deseado. Si acabas de crear tu cuenta, abre el enlace de verificación antes de iniciar sesión.</p>'+btn('auth:login','Volver a ingresar'))
 return
 }
 u=await api('/login',{...x,role,course:course||''})
 await go(dashboard())
 if(u.role==='student')pop('¡Bienvenido/a a tu curso!','<p>¡Recuerda que tú puedes lograr todo!</p>'+btn('close','Continuar'))
 }else if(f.id==='person'){
 if(!x.middle.trim()&&!f.dataset.confirmed){
 $('#confirm').innerHTML='<p>¿La persona tiene un segundo nombre?</p>'+btn('yes','Sí tiene un segundo nombre','light')+btn('no','No tiene un segundo nombre','light')
 return
 }
 await api('/records/'+role,{...x,id:f.dataset.id||null,confirmed:!!f.dataset.confirmed,enabled:!x.suspended})
 await render()
 pop('Información guardada',`<strong>${esc(x.first)} ${esc(x.paternal)}</strong><p>${esc(x.email)}</p><p>${x.suspended?'Revoca también el acceso de esta persona en Drive.':'Si es su primer ingreso, debe crear una contraseña y verificar su correo. Comparte la carpeta correspondiente en Drive. Si cambió de curso, retira el permiso anterior.'}</p>`+btn('close','Listo'))
 }else if(f.id==='resource'){
 await saveLink(shownPath,f.dataset.id,x)
 dialog.close();await books()
 }
 }catch(err){fail(err)}finally{submit.disabled=false}
})
dialog.addEventListener('click',e=>{if(e.target.closest('[data-do="close"]'))dialog.close()})
state=cfg;courses=cfg.courses;u=null
if(!cloud)document.body.classList.add('pendiente')
refresh().then(render).catch(async err=>{if(auth)await FB.signOut(auth);u=null;await render();fail(err)})
