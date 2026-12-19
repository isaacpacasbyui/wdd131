const cfg={"courses": ["Inglés A1 · Inicial", "Inglés A2 · Elemental", "Inglés B1 · Pre-intermedio", "Inglés B2 · Intermedio alto", "Inglés C1 · Avanzado", "Conversación básica · A1–A2", "Conversación intermedia · B1–B1+", "Conversación avanzada · B2–C1", "Inglés para profesionales", "Matemáticas", "Física", "Cálculo", "Estadística", "Álgebra", "Circuitos eléctricos", "Electrotecnia", "Instalaciones eléctricas", "Automatización", "Habilidades para el éxito", "Comunicación", "Liderazgo", "Inglés B1+ · Intermedio"], "sheets": {"student": "Estudiantes", "teacher": "Personal académico", "admin": "Personal administrativo"}, "posts": ["Secretaria", "Secretario", "Gerente"], "user": null, "strict": false, "folders": ["A1", "A2", "B1", "B1+", "B2", "C1", "Conversacion A1-A2", "Conversacion B1-B1+", "Conversacion B2-C1", "Ingles para profesionales"]}
const settings=window.PLIS
const cloud=settings?.firebase&&window.FB?FB.initializeApp(settings.firebase):null
const auth=cloud?FB.initializeAuth(cloud,{persistence:FB.browserSessionPersistence}):null
const db=cloud?FB.getFirestore(cloud):null
const courseID=name=>'c'+String(cfg.courses.indexOf(name)+1).padStart(2,'0')
const readable=value=>cfg.courses.find(name=>courseID(name)===value)||value
const enc=new TextEncoder()
function checkCloud(){
 if(!cloud)throw Error('Vista previa. Para activar los accesos abre EMPEZAR.html y sigue los pasos de publicación.')
}
function firebaseError(e){
 if(!e?.code)return e
 const messages={
  'auth/invalid-credential':'Correo o contraseña incorrectos.',
  'auth/invalid-login-credentials':'Correo o contraseña incorrectos.',
  'auth/user-not-found':'Verifica el correo o crea tu cuenta si es tu primera vez.',
  'auth/email-already-in-use':'El correo ya está registrado. Inicia sesión o recupera tu contraseña.',
  'auth/weak-password':'Elige una contraseña más segura.',
  'auth/invalid-email':'Revisa el correo.',
  'auth/too-many-requests':'Demasiados intentos. Espera antes de volver a ingresar.',
  'auth/operation-not-allowed':'Activa Correo y contraseña en Firebase Authentication.',
  'auth/network-request-failed':'Revisa la conexión a Internet.',
  'permission-denied':'Acceso denegado. Comprueba tu inscripción o las reglas del proyecto.',
  'unavailable':'El servicio está temporalmente fuera de línea.'
 }
 return Error(messages[e.code]||'No se completó la operación. Revisa la configuración y la conexión. ('+e.code+')')
}
const mailOf=s=>String(s||'').trim().toLowerCase()
function personDoc(email){
 if(!/^[^ /@]+@[^ /@]+[.][^ /@]+$/.test(email))throw Error('Revisa el correo de acceso.')
 return FB.doc(db,'people',email)
}
async function currentProfile(){
 if(!auth)return null
 await auth.authStateReady()
 const a=auth.currentUser
 if(!a)return null
 if(a.uid===settings.owner)return {role:'owner',first:'Cesar Pacas',email:a.email,assignment:'Gerente general'}
 if(!a.emailVerified)throw Error('Verifica tu correo antes de ingresar. Puedes solicitar otro enlace desde el formulario.')
 const ref=await FB.getDoc(personDoc(mailOf(a.email)))
 if(!ref.exists())throw Error('No encontramos tu inscripción. Contacta con administración para registrar este correo.')
 const p=ref.data()
 if(!p.enabled)throw Error('Acceso suspendido. Consulta con administración.')
 return {email:p.email,first:p.first,role:p.role,assignment:readable(p.assignment)}
}
async function identify(x){
 checkCloud()
 try{
  await FB.signInWithEmailAndPassword(auth,mailOf(x.email),x.password)
  const me=await currentProfile()
  if(me?.role!==x.role)throw Error('Selecciona el acceso que corresponde a tu perfil.')
  if(x.role==='student'&&me.assignment!==x.course)throw Error('No estás inscrito/a en este curso.')
  return me
 }catch(err){await FB.signOut(auth);throw err}
}
async function activate(x,mode){
 checkCloud()
 const email=mailOf(x.email)
 if(mode==='recover'){await FB.sendPasswordResetEmail(auth,email);return}
 try{
  const r=mode==='activate'?await FB.createUserWithEmailAndPassword(auth,email,x.password):await FB.signInWithEmailAndPassword(auth,email,x.password)
  if(r.user.emailVerified)throw Error('Tu correo ya está verificado. Usa Ingresar.')
  await FB.sendEmailVerification(r.user)
 }finally{await FB.signOut(auth)}
}
async function records(kind){
 const q=FB.query(FB.collection(db,'people'),FB.where('role','==',kind))
 const snap=await FB.getDocs(q)
 return snap.docs.map(d=>({...d.data(),id:d.id,assignment:readable(d.data().assignment)})).sort((a,b)=>a.paternal.localeCompare(b.paternal,'es'))
}
async function savePerson(kind,x){
 const email=mailOf(x.email)
 const ref=personDoc(email)
 if(x.id&&x.id!==email)throw Error('El correo original no puede cambiarse.')
 const s={role:kind,email,enabled:x.enabled,assignment:kind==='admin'?x.assignment:courseID(x.assignment)}
 for(const field of ['first','middle','paternal','maternal','birth','prefix','phone'])s[field]=x[field].trim()
 if(!s.middle&&!x.confirmed)throw Error('Confirma el segundo nombre.')
 if(s.birth<'1900-01-01'||s.birth>=new Date().toISOString().slice(0,10))throw Error('Comprueba la fecha de nacimiento.')
 if((s.prefix+s.phone).length>16)throw Error('Revisa el número de WhatsApp.')
 await FB.runTransaction(db,async tx=>{
   const prev=await tx.get(ref)
   if(x.id&&(!prev.exists()||prev.data().role!==kind))throw Error('No se encontró el registro.')
   if(!x.id&&prev.exists())throw Error('Ya existe una ficha con este correo. Un correo admite un perfil y una asignación.')
   tx.set(ref,s)
 })
}
async function api(path,body){
 if(path==='/api')return {...cfg,user:await currentProfile()}
 checkCloud()
 if(path==='/login')return identify(body)
 if(path==='/logout')return FB.signOut(auth)
 if(path.startsWith('/records/')){
  const kind=path.split('/').pop()
  return body?savePerson(kind,body):records(kind)
 }
 throw Error('Operación no disponible.')
}
function safeDrive(raw){
 try{
  const url=new URL(raw.trim())
  if(url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&url.pathname.length>1&&['drive.google.com','docs.google.com','forms.gle'].includes(url.hostname))return url.href
 }catch{}
 throw Error('Pega un enlace HTTPS de Google Drive, Documentos o Formularios.')
}
const collectionPath=(name,area,folder)=>['courses',courseID(name),'areas',area,'folders',folder,'links']
async function listLinks(path){
 const snap=await FB.getDocs(FB.collection(db,...path))
 return snap.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(a.unit+' '+a.title).localeCompare(b.unit+' '+b.title,'es',{numeric:true}))
}
async function saveLink(path,id,x){
 const obj={title:x.title.trim(),unit:x.unit.trim(),url:safeDrive(x.url)}
 if(!obj.title)throw Error('Escribe un título.')
 if(id)return FB.updateDoc(FB.doc(db,...path,id),obj)
 return FB.addDoc(FB.collection(db,...path),obj)
}
function saveBlob(blob,name){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=name
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function excel(rows,role){
 const ns='http://schemas.openxmlformats.org',s=ns+'/spreadsheetml/2006/main',rel=ns+'/officeDocument/2006/relationships'
 const relationship=(type,target)=>'<Relationships xmlns="'+ns+'/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/'+type+'" Target="'+target+'"/></Relationships>'
 const data=[['Correo','Primer nombre','Segundo nombre','Apellido paterno','Apellido materno','Nacimiento','Prefijo','WhatsApp',role==='admin'?'Cargo':'Curso','Estado'],...rows.map(r=>[r.id,r.first,r.middle,r.paternal,r.maternal,r.birth,r.prefix,r.phone,r.assignment,r.enabled?'Activo':'Suspendido'])]
 const xml=data.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>'<c r="'+String.fromCharCode(65+j)+(i+1)+'" t="inlineStr"><is><t>'+String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;')+'</t></is></c>').join('')+'</row>').join('')
 const parts={
 '[Content_Types].xml':'<Types xmlns="'+ns+'/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
 '_rels/.rels':relationship('officeDocument','xl/workbook.xml'),
 'xl/workbook.xml':'<workbook xmlns="'+s+'" xmlns:r="'+rel+'"><sheets><sheet name="'+cfg.sheets[role]+'" sheetId="1" r:id="rId1"/></sheets></workbook>',
 'xl/_rels/workbook.xml.rels':relationship('worksheet','worksheets/sheet1.xml'),
 'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+s+'"><cols><col min="1" max="8" width="30" customWidth="1"/><col min="9" max="10" width="36" customWidth="1"/></cols><sheetData>'+xml+'</sheetData><autoFilter ref="A1:J'+data.length+'"/></worksheet>'
 }
 const short=n=>[n&255,n>>>8&255],long=n=>[...short(n),...short(n>>>16)]
 let offset=0,central=[],out=[]
 for(const [k,v] of Object.entries(parts)){
 const name=enc.encode(k),bytes=enc.encode(v)
 let crc=-1
 for(const ch of bytes){crc^=ch;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 const base=[...short(20),...long(0),...long(0x58210000),...long(~crc),...long(bytes.length),...long(bytes.length),...short(name.length),0,0]
 const head=new Uint8Array([...long(0x04034b50),...base,...name])
 out.push(head,bytes)
 central.push(...long(0x02014b50),20,0,...base,...long(0),...long(0),0,0,...long(offset),...name)
 offset+=head.length+bytes.length
 }
 out.push(new Uint8Array(central),new Uint8Array([...long(0x06054b50),...long(0),5,0,5,0,...long(central.length),...long(offset),0,0]))
 return new Response(new Blob(out),{headers:{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':'attachment; filename="'+cfg.sheets[role].replaceAll('é','e')+'.xlsx"'}})
}
