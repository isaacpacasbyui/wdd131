const el=id=>document.getElementById(id)
const utf=fflate.strToU8
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
function pack(data,name){
 const blob=new Blob([fflate.zipSync(data,{level:5})],{type:'application/zip'})
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function read(){
 const input=el('conf').value.trim()
 const owner=el('uid').value.trim()
 if(/private_key|PRIVATE KEY|service_account|client_email|password/i.test(input))throw Error('No pegues secretos. Usa exclusivamente la configuración de una app web.')
 const firebase={}
 for(const k of ['apiKey','appId','authDomain','projectId','messagingSenderId']){
  const match=input.match(new RegExp('(?:^|[,{\\s])["\']?'+k+'["\']?\\s*:\\s*["\']([^"\']+)["\']'))
  if(match)firebase[k]=match[1]
 }
 const id=firebase.projectId
 if(!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(id||'')||firebase.authDomain!==id+'.firebaseapp.com'||!/^AIza[\w-]{25,}$/.test(firebase.apiKey||'')||!/^1:\d+:web:[\da-z]+$/i.test(firebase.appId||''))throw Error('No se reconoce la configuración. Copia el objeto firebaseConfig completo de la aplicación web.')
 if(!/^[a-zA-Z0-9_-]{20,64}$/.test(owner))throw Error('Copia el UID desde la fila de tu cuenta de gerencia en Authentication → Usuarios.')
 return {firebase,owner}
}
function clear(){
 el('commands').hidden=true;el('empty').hidden=false;el('snippet').hidden=true
 for(const k of ['message','copied','cm'])el(k).textContent=''
}
el('conf').oninput=el('uid').oninput=clear
el('prepare').onclick=()=>{
 clear()
 try{
 const cfg=read(),id=cfg.firebase.projectId
 const data=Object.fromEntries(Object.entries(template.campus).map(([k,v])=>[k,bytes(v)]))
 data['public/config.js']=utf('window.PLIS = '+JSON.stringify(cfg,null,2)+';\n')
 data['firestore.rules']=utf(fflate.strFromU8(data['firestore.rules']).replace('UID_GERENCIA',cfg.owner))
 const file='Campus-'+id+'-'+Date.now()+'.zip'
 pack(data,file)
 el('filename').textContent=file
 el('cmd').textContent='cd "$HOME" && carpeta=$(mktemp -d) && unzip -q '+file+' -d "$carpeta" && cd "$carpeta" && firebase deploy --only firestore:rules --project '+id+' && firebase deploy --only hosting --project '+id
 el('url').href=el('url').textContent='https://'+id+'.web.app/'
 el('commands').hidden=false;el('empty').hidden=true
 el('message').textContent='ZIP preparado. Continúa con el paso 3.'
 }catch(e){el('message').textContent=e.message}
}
el('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(el('cmd').textContent);el('copied').textContent='Copiado.'}
 catch{const range=document.createRange();range.selectNodeContents(el('cmd'));const selection=getSelection();selection.removeAllRanges();selection.addRange(range);el('copied').textContent='Pulsa Ctrl+C.'}
}
el('catalog').onclick=()=>{
 try{
 const url='https://'+read().firebase.projectId+'.web.app/'
 const data={}
 for(const [k,v] of Object.entries(template.catalog))data[k]=utf(fflate.strFromU8(bytes(v)).replaceAll('../Campus/web/',url))
 data['Job/Campus/web/index.html']=utf('<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url='+url+'"><title>Campus PlisCompany</title><a href="'+url+'">Abrir Campus virtual</a></html>')
 pack(data,'Enlaces_GitHub.zip')
 el('snippet').textContent='<a class="campus-link" href="'+url+'">Campus virtual</a>'
 el('snippet').hidden=false;el('cm').textContent='Enlaces preparados. Revisa los cambios antes de subirlos.'
 }catch(e){el('cm').textContent=e.message}
}
