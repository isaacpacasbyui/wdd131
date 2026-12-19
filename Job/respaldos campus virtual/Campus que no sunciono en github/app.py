import os, sqlite3, time, secrets, hashlib, unicodedata, re, io, getpass
from pathlib import Path
from datetime import date
from contextlib import contextmanager
from fastapi import FastAPI, Request, Response, HTTPException, UploadFile
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill

ROOT = Path(__file__).resolve().parent
DATA = Path(os.getenv('CAMPUS_DATA', ROOT/'privado')).resolve()
DATA.mkdir(mode=0o700, parents=True, exist_ok=True)
if DATA.is_relative_to(ROOT/'web'):
    raise RuntimeError('Usa una carpeta privada fuera de web.')
ORIGIN = os.getenv('CAMPUS_ORIGIN','').rstrip('/')
STRICT = bool(ORIGIN or os.getenv('CAMPUS_STRICT'))
COURSES = ['Inglés inicial','Inglés elemental','Inglés intermedio','Inglés intermedio alto','Inglés avanzado','Conversación básica','Conversación intermedia','Conversación avanzada','Inglés para profesionales','Matemáticas','Física','Cálculo','Estadística','Álgebra','Circuitos eléctricos','Electrotecnia','Instalaciones eléctricas','Automatización','Habilidades para el éxito','Comunicación','Liderazgo']
POSTS = ['Secretaria','Secretario','Gerente']
SHEETS = {'student':'Estudiantes','teacher':'Personal académico','admin':'Personal administrativo'}
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.mount('/web',StaticFiles(directory=ROOT/'web'))

@contextmanager
def db():
    con = sqlite3.connect(DATA/'campus.sqlite3',timeout=15)
    con.row_factory = sqlite3.Row
    try:
        with con:
            yield con
    finally:
        con.close()

with db() as d:
    d.executescript("""
    CREATE TABLE IF NOT EXISTS manager(name TEXT, secret TEXT);
    CREATE TABLE IF NOT EXISTS people(id INTEGER PRIMARY KEY, role TEXT, first TEXT, middle TEXT,
    paternal TEXT, maternal TEXT, birth TEXT, prefix TEXT, phone TEXT, assignment TEXT,
    identity TEXT, secret TEXT, UNIQUE(role,identity));
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, uid INTEGER, expires REAL);
    CREATE TABLE IF NOT EXISTS assets(id TEXT PRIMARY KEY, course TEXT, section TEXT, name TEXT, size INTEGER);
    CREATE TABLE IF NOT EXISTS attempts(ip TEXT, stamp REAL);
    """)

def digest(value,salt=None):
    salt=salt or secrets.token_hex(16)
    return salt+':'+hashlib.scrypt(value.encode(),salt=salt.encode(),n=2**17,r=8,p=1,maxmem=256*1024**2).hex()

def matches(value,hashed):
    return bool(hashed) and secrets.compare_digest(digest(value,hashed.split(':')[0]),hashed)

def check(ok, msg='Acceso restringido.', status=403):
    if not ok:
        raise HTTPException(status,msg)

def identity(first,last,year):
    return '|'.join(''.join(c for c in unicodedata.normalize('NFD',s.casefold()) if c.isalnum()) for s in [first,last,year])

@app.middleware('http')
async def protect(req:Request,call_next):
    host=req.headers.get('host','')
    allowed=('https://'+host==ORIGIN if ORIGIN else re.fullmatch(r'(localhost|127\.0\.0\.1|testserver)(:\d+)?',host))
    if not allowed or (req.method!='GET' and (req.headers.get('x-campus')!='1' or req.headers.get('origin',ORIGIN or 'http://'+host)!=(ORIGIN or 'http://'+host))):
        return JSONResponse({'detail':'Origen no permitido.'},403)
    res=await call_next(req)
    res.headers.update({'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
        'Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'"})
    return res

@app.get('/')
def home():
    return FileResponse(ROOT/'web/index.html')

def session(req,d,optional=False):
    sid=req.cookies.get('campus','')
    s=d.execute('SELECT uid FROM sessions WHERE token=? AND expires>?',(sid,time.time())).fetchone()
    if not s:
        if optional: return None
        raise HTTPException(401,'Ingresa de nuevo para continuar.')
    if s[0]==0:
        return dict(id=0,role='owner',assignment='Gerente general',first=d.execute('SELECT name FROM manager').fetchone()[0])
    return dict(d.execute('SELECT id,role,assignment,first FROM people WHERE id=?',(s[0],)).fetchone())

@app.get('/api')
def state(req:Request):
    with db() as d:
        return dict(user=session(req,d,True),courses=COURSES,posts=POSTS,sheets=SHEETS,strict=STRICT,folders=list(library.courses.values()))

class Login(BaseModel):
    role:str
    first:str=''
    paternal:str=''
    year:str=''
    course:str=''
    password:str=Field('',max_length=256)

@app.post('/login')
def login(x:Login,req:Request,res:Response):
    ip=req.client.host
    now=time.time()
    with db() as d:
        d.execute('DELETE FROM attempts WHERE stamp<?',(now-300,))
        check(d.execute('SELECT count(*) FROM attempts WHERE ip=?',(ip,)).fetchone()[0]<12,'Demasiados intentos. Espera cinco minutos.',429)
        n=d.execute('INSERT INTO attempts VALUES(?,?)',(ip,now)).lastrowid
    with db() as d:
        msg='Datos de acceso incorrectos. Revisa tu información.'
        if x.role=='owner':
            row=d.execute('SELECT secret FROM manager').fetchone()
            check(row and matches(x.password,row[0]),msg)
            uid=0
        else:
            p=d.execute('SELECT * FROM people WHERE role=? AND identity=?',(x.role,identity(x.first,x.paternal,x.year))).fetchone()
            check(p and (not STRICT or matches(x.password,p['secret'])),msg)
            if x.role=='student':
                check(p['assignment']==x.course,'No estás inscrito/a en este curso.')
            uid=p['id']
        token=secrets.token_urlsafe(32)
        d.execute('DELETE FROM attempts WHERE rowid=?',(n,))
        d.execute('DELETE FROM sessions WHERE token=? OR expires<?',(req.cookies.get('campus',''),now))
        d.execute('INSERT INTO sessions VALUES(?,?,?)',(token,uid,now+14400))
        res.set_cookie('campus',token,max_age=14400,httponly=True,secure=bool(ORIGIN),samesite='strict')
        return True

@app.post('/logout')
def logout(req:Request,res:Response):
    with db() as d:
        d.execute('DELETE FROM sessions WHERE token=?',(req.cookies.get('campus',''),))
    res.delete_cookie('campus')
    return True

def permission(u,role):
    check(role in SHEETS and (u['role']=='owner' or (u['role']=='admin' and (role!='admin' or u['assignment']=='Gerente'))))

fields='id,first,middle,paternal,maternal,birth,prefix,phone,assignment'
@app.get('/records/{role}')
def records(role:str,req:Request,excel:bool=False):
    with db() as d:
        permission(session(req,d),role)
        rows=[dict(r) for r in d.execute('SELECT '+fields+' FROM people WHERE role=? ORDER BY paternal,first',(role,))]
    if not excel: return rows
    book=Workbook()
    sheet=book.active
    sheet.title=SHEETS[role]
    sheet.append(['ID','Primer nombre','Segundo nombre','Apellido paterno','Apellido materno','Nacimiento','Prefijo','WhatsApp','Cargo' if role=='admin' else 'Curso'])
    for cell in sheet[1]:
        cell.font=Font(color='FFFFFF',bold=True)
        cell.fill=PatternFill('solid',fgColor='122C55')
        sheet.column_dimensions[cell.column_letter].width=36 if cell.column==9 else 21
    for row in rows:
        sheet.append(list(row.values()))
    sheet.freeze_panes='B2'
    sheet.auto_filter.ref=sheet.dimensions
    out=io.BytesIO()
    book.save(out)
    return Response(out.getvalue(),media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',headers={'Content-Disposition':f'attachment; filename="{SHEETS[role].replace("é","e")}.xlsx"'})

class Person(BaseModel):
    id:int|None=None
    first:str
    middle:str=''
    paternal:str
    maternal:str
    birth:date
    prefix:str
    phone:str
    assignment:str
    confirmed:bool=False
    reset:bool=False

@app.post('/records/{role}')
def save(role:str,x:Person,req:Request):
    with db() as d:
        u=session(req,d)
        permission(u,role)
        names=[s.strip() for s in (x.first,x.middle,x.paternal,x.maternal)]
        check(names[1] or x.confirmed,'Confirma si tiene segundo nombre.',400)
        for i,s in enumerate(names):
            if i==1 and not s: continue
            check(s and s[0].isalpha() and len(s)<=70 and all(c.isalpha() or c in " -’'" for c in s),'Revisa los nombres y apellidos.',400)
        check(date(1900,1,1)<=x.birth<date.today(),'Fecha inválida.',400)
        check(re.fullmatch(r'\+[1-9][0-9]{0,3}',x.prefix) and re.fullmatch('[0-9]{6,14}',x.phone) and len(x.prefix+x.phone)<=16,'Revisa el número de WhatsApp.',400)
        check(x.assignment in (POSTS if role=='admin' else COURSES[:9] if role=='student' else COURSES),'Elige una opción válida.',400)
        key=identity(names[0],names[2],str(x.birth.year))
        values=(*names,x.birth,x.prefix,x.phone,x.assignment,key)
        code=secrets.token_urlsafe(10) if STRICT and (not x.id or x.reset) else None
        secret=digest(code) if code else None
        try:
            if x.id:
                check(x.id!=u['id'] or u['role']!='admin' or x.assignment==u['assignment'],'No puedes cambiar tu propio cargo.')
                check(d.execute('UPDATE people SET first=?,middle=?,paternal=?,maternal=?,birth=?,prefix=?,phone=?,assignment=?,identity=?,secret=coalesce(?,secret) WHERE id=? AND role=?',(*values,secret,x.id,role)).rowcount)
                d.execute('DELETE FROM sessions WHERE uid=?',(x.id,))
            else:
                d.execute('INSERT INTO people(first,middle,paternal,maternal,birth,prefix,phone,assignment,identity,secret,role) VALUES(?,?,?,?,?,?,?,?,?,?,?)',(*values,secret,role))
        except sqlite3.IntegrityError:
            raise HTTPException(409,'Ya existe ese acceso en esta hoja. Revisa el nombre, el apellido y el año de nacimiento.')
        return {'code':code}

def access(u,course,section,write=False):
    check(course in COURSES and section in ('student','teacher'))
    if u['role']=='owner': return
    check(u['assignment']==course and (u['role']=='teacher' or (not write and u['role']=='student' and section=='student')))

from materiales import Library, KEY, TYPES, FOLDERS, valid
library=Library(DATA if 'CAMPUS_DATA' in os.environ else ROOT,COURSES)

@app.get('/files/{course}/{section}')
def files(course:str,section:str,req:Request,category:str=''):
    with db() as d:
        access(session(req,d),course,section)
        check(not category or category in FOLDERS,'Categoría desconocida.',400)
        old=[dict(r) for r in d.execute('SELECT * FROM assets WHERE course=? AND section=? ORDER BY rowid DESC',(course,section))]
    for r in old:
        r['category']=TYPES.get(Path(r['name']).suffix.lower(),'Libros')
    items=[]
    if course in library.courses:
        for folder in ([category] if category else FOLDERS[:3]):
            items.extend(item for _,item in library.scan(course,section,folder))
        items.sort(key=lambda x:(x['unit'].casefold(),x['name'].casefold()) if category else -x['modified'])
    return items+[r for r in old if not category or category==r['category']]

@app.post('/files/{course}/{section}')
def upload(course:str,section:str,req:Request,file:UploadFile,category:str=''):
    with db() as d:
        access(session(req,d),course,section,True)
        name=file.filename or ''
        ext=Path(name).suffix.lower()
        check(valid(ext,file.file.read(16)) and len(name)<=180 and not re.search(r'[\x00-\x1f]',name),'Selecciona un PDF, MP3 o MP4 válido.',400)
        file.file.seek(0)
        if course in library.courses:
            dest=category or TYPES[ext]
            check(dest in (TYPES[ext],'Examenes'),'Usa la categoría correspondiente al formato.',400)
            try:
                library.save(course,section,dest,name,file.file)
            except OSError:
                raise HTTPException(400,'No se pudo guardar. Revisa el espacio, los permisos y la longitud del nombre.')
            return True
        key=secrets.token_hex(20)
        path=DATA/key
        try:
            with path.open('xb') as f:
                while chunk:=file.file.read(1024*1024):
                    f.write(chunk)
                    check(f.tell()<=1024**3,'Máximo 1 GB por archivo.',413)
            d.execute('INSERT INTO assets VALUES(?,?,?,?,?)',(key,course,section,name,path.stat().st_size))
            d.commit()
        except Exception:
            path.unlink(missing_ok=True)
            raise
    return True

@app.get('/download/{key}')
def download(key:str,req:Request):
    with db() as d:
        u=session(req,d)
        if KEY.fullmatch(key):
            path,item=library.locate(key,u,access)
            return FileResponse(path,filename=item['name'])
        row=d.execute('SELECT * FROM assets WHERE id=?',(key,)).fetchone()
        check(row)
        access(u,row['course'],row['section'])
        return FileResponse(DATA/key,filename=row['name'])

@app.delete('/asset/{key}')
def remove(key:str,req:Request):
    with db() as d:
        if KEY.fullmatch(key):
            path,_=library.locate(key,session(req,d),access,True)
            try:
                library.retire(path)
            except OSError:
                raise HTTPException(409,'Cierra el archivo en Windows y vuelve a intentarlo.')
            return True
        row=d.execute('SELECT * FROM assets WHERE id=?',(key,)).fetchone()
        check(row)
        access(session(req,d),row['course'],row['section'],True)
        d.execute('DELETE FROM assets WHERE id=?',(key,))
    (DATA/key).unlink(missing_ok=True)
    return True

if __name__=='__main__':
    import sys, uvicorn
    with db() as d:
        if not d.execute('SELECT 1 FROM manager').fetchone() or '--clave' in sys.argv:
            while True:
                password=getpass.getpass('Cesar Pacas · Nueva clave de gerencia general (12 caracteres o más): ')
                if len(password)>=12 and len(password)<=256 and password==getpass.getpass('Repite la clave: '): break
                print('Revisa la longitud y la confirmación.')
            d.execute('DELETE FROM manager')
            d.execute('DELETE FROM sessions WHERE uid=0')
            d.execute('INSERT INTO manager VALUES(?,?)',('Cesar Pacas',digest(password)))
    if not ORIGIN:
        import threading, webbrowser
        threading.Timer(1.5,lambda:webbrowser.open('http://127.0.0.1:8000')).start()
    uvicorn.run(app,host='127.0.0.1',port=8000)
