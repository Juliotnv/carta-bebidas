@echo off
chcp 65001 >nul
title Carta de bebidas - Probar como app de escritorio
color 0B

cd /d "%~dp0"

echo.
echo  ============================================================
echo    PROBAR LA APP DE ESCRITORIO (sin crear el instalador)
echo  ============================================================
echo.
echo    Compila la carta y la abre en su propia ventana, igual
echo    que quedara instalada. Sirve para revisarla antes de
echo    crear el .exe con CREAR-INSTALADOR-EXE.bat
echo.
echo    La primera vez tarda entre 5 y 15 minutos y necesita
echo    internet (descarga unos 200 MB de herramientas).
echo.
pause

echo.
echo  [0/4] Buscando Node.js...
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
echo  [1/4] Instalando componentes de la aplicacion...
call "%NPM_CMD%" install --no-audit --no-fund
if errorlevel 1 goto :error

echo.
echo  [2/4] Compilando la aplicacion en modo escritorio...
if exist ".next" rmdir /s /q ".next"
set BUILD_DESKTOP=1
call "%NPM_CMD%" run build
if errorlevel 1 goto :error
set BUILD_DESKTOP=

echo.
echo  [3/4] Instalando la ventana de escritorio (Electron)...
cd escritorio
call "%NPM_CMD%" install --no-audit --no-fund
if errorlevel 1 goto :error

echo.
echo  [4/4] Abriendo la carta en su ventana...
echo        Cierra la ventana de la carta para terminar la prueba.
call "%NPM_CMD%" run probar
cd ..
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
echo.
pause
exit /b 1
