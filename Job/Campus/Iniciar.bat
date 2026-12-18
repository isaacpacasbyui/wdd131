@echo off
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
 py -3 -m venv .venv || python -m venv .venv || goto error
)
if not exist ".venv\listo" (
 .venv\Scripts\python.exe -m pip install -r requirements.txt || goto error
 echo listo > .venv\listo
)
.venv\Scripts\python.exe app.py %*
pause
exit /b
:error
echo Instala Python 3.12 con pip y revisa tu conexion a Internet.
pause
