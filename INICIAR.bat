@echo off
chcp 65001 >nul
title Carta de bebidas - En funcionamiento
color 0A

cd /d "%~dp0"

rem Los datos y las fotos se guardan en la carpeta datos-carta
set "CARTA_DATA_DIR=%~dp0datos-carta"

rem Escuchar en toda la red para que los clientes la vean desde su celular por WiFi
set "HOSTNAME=0.0.0.0"
set "PORT=3000"

echo.
echo  ============================================================
echo    CARTA DE BEBIDAS
echo  ============================================================
echo.

rem Localiza Node.js aunque no este en el PATH de esta ventana
call "%~dp0_buscar-node.bat"

if not defined NPM_CMD (
    color 0C
    echo    No se encontro Node.js en esta computadora.
    echo.
    echo    Ejecuta primero:  COMPROBAR-NODE.bat
    echo    Te dira exactamente que hacer.
    echo.
    pause
    exit /b 1
)

if not exist ".next" (
    color 0C
    echo    La aplicacion todavia no esta preparada.
    echo.
    echo    Ejecuta primero:  INSTALAR.bat
    echo.
    pause
    exit /b 1
)

echo    En esta computadora:
echo       http://localhost:3000
echo.

rem Mostrar la direccion para entrar desde el celular por WiFi
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do (
    for /f "tokens=1" %%b in ("%%a") do (
        if not defined IP_LAN set "IP_LAN=%%b"
    )
)
if defined IP_LAN (
    echo    Desde tu celular o tablet ^(mismo WiFi^):
    echo       http://%IP_LAN%:3000
    echo.
    echo    Para cambiar botellas y precios entra a:
    echo       http://localhost:3000/admin
    echo.
)

echo    ------------------------------------------------------------
echo    NO CIERRES ESTA VENTANA mientras la carta este encendida.
echo    Para apagarla, cierra esta ventana.
echo    ------------------------------------------------------------
echo.
echo    Iniciando... espera unos segundos.
echo.

start "" http://localhost:3000

call "%NPM_CMD%" start

echo.
echo    La carta se detuvo.
pause
