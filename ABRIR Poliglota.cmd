@echo off
chcp 65001 >nul 2>&1
title Poliglota Clinico - servidor local
cd /d "%~dp0"

echo.
echo   POLIGLOTA CLINICO
echo   =================
echo.
echo   Buscando Python...

set "PY="
where py >nul 2>&1 && set "PY=py"
if not defined PY ( where python >nul 2>&1 && set "PY=python" )
if not defined PY ( if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" set "PY=%LOCALAPPDATA%\Programs\Python\Python312\python.exe" )

if not defined PY goto SINPYTHON

echo   Python encontrado. Arrancando el servidor en el puerto 8765...
start "" /b "%PY%" -m http.server 8765 >nul 2>&1
timeout /t 2 /nobreak >nul
start "" "http://localhost:8765/"

echo.
echo   Listo. La app se ha abierto en tu navegador:
echo.
echo       http://localhost:8765/
echo.
echo   DEJA ESTA VENTANA ABIERTA mientras estudias.
echo   Al cerrarla se apaga el servidor.
echo.
pause >nul
exit /b

:SINPYTHON
echo   No he encontrado Python. Abro la app directamente desde el disco.
echo   (Funciona igual, pero sin modo sin conexion ni instalacion en el movil.)
echo.
start "" "%~dp0index.html"
timeout /t 4 /nobreak >nul
exit /b
