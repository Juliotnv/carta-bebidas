@echo off
chcp 65001 >nul
title Carta de bebidas - Crear portable en partes de 20 MB
color 0B

cd /d "%~dp0"

echo.
echo  ============================================================
echo    CREAR VERSION PORTABLE (.exe) DIVIDIDA EN PARTES DE 20 MB
echo  ============================================================
echo.
echo    Compila la app, crea el portable y lo divide en archivos
echo    Portable-00.parte, Portable-01.parte, ... de 20 MB, mas un
echo    UNIR-PORTABLE.bat para volver a juntarlos.
echo.
echo    Tarda entre 5 y 15 minutos la primera vez (necesita internet).
echo.
pause

echo.
echo  [0/5] Buscando Node.js...
call "%~dp0_buscar-node.bat"
if not defined NPM_CMD (
    color 0C
    echo.
    echo    No se encontro Node.js.
    echo    Ejecuta primero:  COMPROBAR-NODE.bat
    echo.
    pause
    exit /b 1
)
echo        Encontrado: %NODE_EXE%

echo.
echo  [1/5] Instalando componentes de la aplicacion...
call "%NPM_CMD%" install --no-audit --no-fund
if errorlevel 1 goto :error

echo.
echo  [2/5] Compilando la aplicacion en modo escritorio...
set BUILD_DESKTOP=1
call "%NPM_CMD%" run build
if errorlevel 1 goto :error
set BUILD_DESKTOP=

echo.
echo  [3/5] Instalando herramientas de empaquetado...
cd escritorio
call "%NPM_CMD%" install --no-audit --no-fund
if errorlevel 1 goto :error

echo.
echo  [4/5] Generando el portable (.exe)...
if exist instalador\*PORTABLE*.exe del /q instalador\*PORTABLE*.exe
call "%NPM_CMD%" run dist:portable
if errorlevel 1 goto :error

echo.
echo  [5/5] Dividiendo en partes de 20 MB...
set "EXE="
for %%F in (instalador\*PORTABLE*.exe) do set "EXE=%%~fF"
if not defined EXE (
    echo    No se encontro el .exe portable en escritorio\instalador
    goto :error
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0escritorio\dividir-en-partes.ps1" -Exe "%EXE%" -Salida "%~dp0escritorio\instalador\partes"
if errorlevel 1 goto :error

cd ..
color 0A
echo.
echo  ============================================================
echo    LISTO
echo  ============================================================
echo.
echo    Las partes estan en:
echo       escritorio\instalador\partes\
echo.
echo    Ahi veras Portable-00.parte, Portable-01.parte, ...,
echo    UNIR-PORTABLE.bat y SHA256.txt.
echo.
echo    Para tener el .exe otra vez, copia todo ese contenido a una
echo    misma carpeta y haz doble clic en UNIR-PORTABLE.bat.
echo.
start "" "%~dp0escritorio\instalador\partes"
pause
exit /b 0

:error
cd /d "%~dp0"
color 0C
echo.
echo  ============================================================
echo    OCURRIO UN ERROR
echo  ============================================================
echo.
echo    Revisa que tengas conexion a internet y vuelve a intentar.
echo    (la primera vez se descargan unos 200 MB de herramientas).
echo.
pause
exit /b 1
