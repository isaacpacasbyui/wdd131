"""Biblioteca local de los nueve cursos. Solo se recorren carpetas conocidas."""
from pathlib import Path
import os, stat, re, secrets, hashlib
from tempfile import NamedTemporaryFile
from fastapi import HTTPException

NAMES = ('A1', 'A2', 'B1', 'B2', 'C1', 'Conversacion A1-A2',
         'Conversacion B1-B2', 'Conversacion C1-C2', 'Ingles para profesionales')
ROLES = {'student':'Estudiante', 'teacher':'Profesor'}
TYPES = {'.pdf':'Libros', '.mp3':'Audios', '.mp4':'Videos'}
FOLDERS = (*TYPES.values(), 'Examenes')
LIMIT = 1024**3
KEY = re.compile(r'm([0-8])([st])([0-3])-[0-9a-f]{40}')
INVALID = re.compile(r'[<>:"/\\|?*\x00-\x1f]')

def valid(ext,head):
    return (ext=='.pdf' and head.startswith(b'%PDF-') or
            ext=='.mp4' and head[4:8]==b'ftyp' or
            ext=='.mp3' and (head[:3]==b'ID3' or len(head)>1 and head[0]==255 and head[1]&224==224))

def plain(p,folder=False):
    info=p.lstat()
    if getattr(info,'st_file_attributes',0)&stat.FILE_ATTRIBUTE_REPARSE_POINT:
        return False
    if folder:
        return stat.S_ISDIR(info.st_mode)
    return stat.S_ISREG(info.st_mode) and info.st_nlink==1

def safe_dir(base,*parts):
    path=base
    for part in parts:
        path=path/part
        path.mkdir(exist_ok=True)
        if not plain(path,True):
            raise OSError('No se permiten enlaces o uniones en '+str(path))
    return path

class Library:
    def __init__(self,base,courses):
        self.base=base
        self.courses=dict(zip(courses[:9],NAMES,strict=True))
        for course in self.courses:
            for section in ROLES:
                for category in FOLDERS:
                    self.folder(course,section,category)

    def folder(self,course,section,category):
        if category not in FOLDERS:
            raise HTTPException(400,'Categoría desconocida.')
        return safe_dir(self.base,'Materiales','Ingles',self.courses[course],ROLES[section],category)

    def scan(self,course,section,category):
        root=self.folder(course,section,category)
        prefix=f'm{list(self.courses).index(course)}{section[0]}{FOLDERS.index(category)}-'
        for parent,dirs,files in os.walk(root,followlinks=False):
            parent=Path(parent)
            allowed=[]
            for name in dirs:
                try:
                    if not name.startswith('.') and plain(parent/name,True):
                        allowed.append(name)
                except OSError:
                    continue
            dirs[:]=allowed
            for name in files:
                p=parent/name
                ext=p.suffix.lower()
                if ext not in TYPES or name.startswith(('.','~')) or INVALID.search(name):
                    continue
                try:
                    if not plain(p):
                        continue
                    info=p.stat()
                    if not 0<info.st_size<=LIMIT:
                        continue
                    with p.open('rb') as f:
                        if not valid(ext,f.read(16)):
                            continue
                except OSError:
                    continue
                relative=p.relative_to(root)
                token=f'{relative.as_posix()}|{info.st_size}|{info.st_mtime_ns}'
                key=prefix+hashlib.sha256(token.encode()).hexdigest()[:40]
                yield p,dict(id=key,course=course,section=section,name=name,
                             size=info.st_size,category=category,
                             unit='/'.join(relative.parts[:-1]),modified=info.st_mtime_ns)

    def locate(self,key,user,check_access,write=False):
        m=KEY.fullmatch(key)
        if not m:
            raise HTTPException(404,'Archivo no encontrado.')
        course=list(self.courses)[int(m[1])]
        section='student' if m[2]=='s' else 'teacher'
        check_access(user,course,section,write)
        for path,item in self.scan(course,section,FOLDERS[int(m[3])]):
            if item['id']==key:
                return path,item
        raise HTTPException(404,'El archivo cambió de ubicación. Actualiza la lista.')

    def save(self,course,section,category,name,stream):
        if (not name or name.startswith(('.','~',' ')) or INVALID.search(name) or
            re.fullmatch(r'(?i:con|prn|aux|nul|com[1-9]|lpt[1-9])',name.split('.')[0].strip())):
            raise HTTPException(400,'Cambia el nombre del archivo y vuelve a intentarlo.')
        root=self.folder(course,section,category)
        dest=root/name
        if dest.exists():
            raise HTTPException(409,'Ya hay un archivo con ese nombre. Renómbralo para conservar ambos.')
        tmp=NamedTemporaryFile(dir=root,suffix='.part',delete=False)
        try:
            with tmp:
                while chunk:=stream.read(1024*1024):
                    tmp.write(chunk)
                    if tmp.tell()>LIMIT:
                        raise HTTPException(413,'Máximo 1 GB por archivo.')
            # En Windows rename nunca sustituye un archivo existente.
            if os.name=='nt':
                os.rename(tmp.name,dest)
            else:
                os.link(tmp.name,dest)
        except FileExistsError:
            raise HTTPException(409,'El archivo ya existe.')
        finally:
            Path(tmp.name).unlink(missing_ok=True)

    def retire(self,path):
        trash=safe_dir(self.base,'Materiales','Retirados',secrets.token_hex(5))
        path.rename(trash/path.name)
