"""Prueba aislada. Instala httpx para ejecutarla."""
import os, tempfile, secrets, io
from fastapi.testclient import TestClient
from openpyxl import load_workbook
with tempfile.TemporaryDirectory() as folder:
    os.environ['CAMPUS_DATA']=folder
    os.environ.pop('CAMPUS_ORIGIN',None)
    import app
    password=secrets.token_urlsafe(24)
    with app.db() as d:
        d.execute("INSERT INTO manager VALUES(?,?)",('Cesar Pacas',app.digest(password)))
    c=TestClient(app.app,headers={'X-Campus':'1'})
    def post(url,x,status=200):
        r=c.post(url,json=x)
        assert r.status_code==status,r.text
        return r.json()
    post('/login',dict(role='owner',password=password))
    users=[]
    course=app.COURSES[0]
    for role,first,assignment in [('admin','Ana','Secretaria'),('admin','José','Gerente'),('student','Ema',course),('teacher','Luis',course)]:
        x=dict(first=first,paternal='Sol',maternal='Luna',birth='2000-01-01',phone='999999999',prefix='+593',assignment=assignment)
        post('/records/'+role,x,400)
        code=post('/records/'+role,dict(**x,confirmed=True))['code']
        users.append(dict(first=first,paternal='Sol',role=role,course=course,year='2000',password=code or ''))
    assert load_workbook(io.BytesIO(c.get('/records/student?excel=true').content)).active['B2'].value=='Ema'
    post('/login',users[0])
    assert c.get('/records/admin').status_code==403
    post('/login',users[1])
    assert c.get('/records/admin').status_code==200
    post('/login',users[3])
    base='/files/'+course+'/'
    for name,head,section in [('a.pdf',b'%PDF-','teacher'),('b.mp3',b'ID3','student'),('c.mp4',b'0000ftyp','student')]:
        assert c.post(base+section,files={'file':(name,head)}).status_code==200
    key=c.get(base+'teacher').json()[0]['id']
    post('/login',dict(users[2],course=app.COURSES[1]),403)
    post('/login',users[2])
    assert c.get('/download/'+key).status_code==403
    assert c.get('/files/'+app.COURSES[1]+'/student').status_code==403
    assert c.get('/records/student').status_code==403
    assert c.get('/download/'+c.get(base+'student').json()[0]['id']).content==b'0000ftyp'
    print('Pruebas completadas')
    from pathlib import Path
    from materiales import NAMES,ROLES,FOLDERS
    basepath=Path(folder)/'Materiales'/'Ingles'
    assert len(list(basepath.glob('*/*/*')))==72
    post('/login',dict(role='owner',password=password))
    assert c.get('/api').json()['folders']==list(NAMES)
    for i,directory in enumerate(NAMES):
        for role,group in ROLES.items():
            for cat,ext,content in [('Libros','PDF',b'%PDF-test'),('Audios','mp3',b'ID3audio'),('Videos','mp4',b'0000ftypvideo'),('Examenes','pdf',b'%PDF-exam')]:
                url=f'/files/{app.COURSES[i]}/{role}?category={cat}'
                parent=basepath/directory/group/cat
                unit=parent/'Unidad 01'
                unit.mkdir()
                path=unit/('Lección 1.'+ext)
                path.write_bytes(content)
                items=c.get(url).json()
                item=next(r for r in items if r['name']==path.name)
                assert item['unit']=='Unidad 01'
                down='/download/'+item['id']
                assert c.get(down).content==content
                path.unlink()
                assert c.get(down).status_code==404
                f=('Web.'+ext,content)
                assert c.post(url,files={'file':f}).status_code==200
                assert (parent/f[0]).read_bytes()==content
                assert c.post(url,files={'file':f}).status_code==409
                assert sum(v['name']==f[0] for v in c.get(url).json())==1
    old=secrets.token_hex(20)
    with app.db() as d:
        d.execute('INSERT INTO assets VALUES(?,?,?,?,?)',(old,course,'student','Anterior.pdf',5))
    (Path(folder)/old).write_bytes(b'%PDF-')
    books=base+'student?category=Libros'
    first=basepath/'A1'/'Estudiante'/'Libros'
    (first/'inválido.pdf').write_bytes(b'fake')
    try:
        (first/'enlace.pdf').symlink_to(basepath/'A1'/'Profesor'/'Libros'/'Web.PDF')
    except OSError:
        pass
    other=c.get('/files/'+app.COURSES[1]+'/student?category=Libros').json()[0]
    post('/login',users[2])
    assert c.get('/download/'+other['id']).status_code==403
    assert c.get('/download/'+old).content==b'%PDF-'
    assert {item['name'] for item in c.get(books).json()}=={'Web.PDF','Anterior.pdf'}
    assert c.post(books,files={'file':('otro.pdf',b'%PDF-')}).status_code==403
    key=next(r['id'] for r in c.get(books).json() if r['name']=='Web.PDF')
    assert c.delete('/asset/'+key).status_code==403
    post('/login',users[3])
    assert c.delete('/asset/'+key).status_code==200
    assert not (first/'Web.PDF').exists()
    assert list((basepath.parent/'Retirados').glob('*/Web.PDF'))
    print('72 carpetas verificadas en ambas modalidades. Permisos y biblioteca anterior correctos.')
