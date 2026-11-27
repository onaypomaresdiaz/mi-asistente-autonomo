@echo off
setlocal
cd /d "%~dp0"

title Mi Asistente Autonomo - Panel de Control

:: Verificaciones iniciales de entorno
where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR CRITICO] Node.js no esta instalado o no se encuentra en PATH.
    echo Por favor, instala Node.js version 18 o superior desde https://nodejs.org/
    echo.
    pause
    exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [ERROR CRITICO] npm no se encuentra disponible en PATH.
    echo.
    pause
    exit /b 1
)

:MENU_PRINCIPAL
cls
echo ======================================================================
echo               MI ASISTENTE AUTONOMO - PANEL DE CONTROL
echo ======================================================================
echo Directorio de Trabajo: %CD%
echo.
echo  [1] Iniciar aplicacion - Modo simulado (Puerto 3004)
echo  [2] Iniciar aplicacion - Modo real (Puerto 3004)
echo  [3] Ejecutar pruebas automatizadas por historia de usuario
echo  [4] Salir
echo ======================================================================
set /p "OPCION_MAIN=Seleccione una opcion [1-4]: "

if "%OPCION_MAIN%"=="1" goto APP_MODO_SIMULADO
if "%OPCION_MAIN%"=="2" goto APP_MODO_REAL
if "%OPCION_MAIN%"=="3" goto SUBMENU_TESTS
if "%OPCION_MAIN%"=="4" goto SALIR

echo.
echo Opcion no valida. Intente de nuevo.
timeout /t 2 >nul
goto MENU_PRINCIPAL

:: =========================================================================
:: [1] INICIAR APLICACIÓN - MODO SIMULADO
:: =========================================================================
:APP_MODO_SIMULADO
cls
echo ======================================================================
echo         INICIANDO APLICACION - MODO SIMULADO (PUERTO 3004)
echo ======================================================================
echo.

echo [1/3] Comprobando disponibilidad del puerto 3004...
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 3004 -ErrorAction SilentlyContinue) { exit 1 } else { exit 0 }"
if errorlevel 1 (
    echo.
    echo [ADVERTENCIA] El puerto 3004 ya esta siendo utilizado por otro proceso.
    echo Por favor, libere el puerto 3004 o cierre la aplicacion previa para continuar.
    echo.
    pause
    goto MENU_PRINCIPAL
)
echo [OK] Puerto 3004 disponible.

echo [2/3] Configurando variables de entorno en MODO SIMULADO FORZADO...
set DATABASE_URL=file:./dev.db
set MOCK_AGENT=true
set NEXT_PUBLIC_FORCE_MOCK=true
set PORT=3004
set NODE_ENV=development

if not exist "prisma\dev.db" (
    echo Sincronizando base de datos prisma\dev.db...
    call npx prisma db push --skip-generate
) else (
    echo [OK] Base de datos dev.db detectada.
)

echo [3/3] Programando apertura automatica del navegador en http://localhost:3004...
start "" /b powershell -NoProfile -Command "$n = 0; while ($n -lt 60) { Start-Sleep -Milliseconds 500; $n++; try { $r = Invoke-WebRequest -Uri 'http://127.0.0.1:3004' -UseBasicParsing -TimeoutSec 10; if ($r.StatusCode -eq 200) { Start-Process 'http://localhost:3004'; break } } catch {} }"

echo.
echo ======================================================================
echo  Servidor Next.js en MODO SIMULADO en http://127.0.0.1:3004
echo  La interfaz bloqueara la seleccion accidental de modo real.
echo  Presione Ctrl + C para detener el servidor y regresar al menu.
echo ======================================================================
echo.

call node "node_modules\next\dist\bin\next" dev -p 3004 -H 127.0.0.1

echo.
echo Servidor detenido.
pause
goto MENU_PRINCIPAL

:: =========================================================================
:: [2] INICIAR APLICACIÓN - MODO REAL
:: =========================================================================
:APP_MODO_REAL
cls
echo ======================================================================
echo           INICIANDO APLICACION - MODO REAL (PUERTO 3004)
echo ======================================================================
echo.

echo [1/3] Comprobando disponibilidad del puerto 3004...
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 3004 -ErrorAction SilentlyContinue) { exit 1 } else { exit 0 }"
if errorlevel 1 (
    echo.
    echo [ADVERTENCIA] El puerto 3004 ya esta siendo utilizado por otro proceso.
    echo Por favor, libere el puerto 3004 o cierre la aplicacion previa para continuar.
    echo.
    pause
    goto MENU_PRINCIPAL
)
echo [OK] Puerto 3004 disponible.

echo [2/3] Configurando variables de entorno en MODO REAL (API en vivo)...
set DATABASE_URL=file:./dev.db
set MOCK_AGENT=false
set NEXT_PUBLIC_FORCE_MOCK=false
set PORT=3004
set NODE_ENV=development

if not exist ".env" (
    if not exist ".env.local" (
        echo.
        echo [AVISO IMPORTANTE] No se detecto archivo .env ni .env.local.
        echo Recuerde copiar .env.example a .env y agregar GEMINI_API_KEY para consultas reales.
        echo Podra auditar el estado de los conectores desde /configuracion.
        echo.
    )
)

if not exist "prisma\dev.db" (
    echo Sincronizando base de datos prisma\dev.db...
    call npx prisma db push --skip-generate
) else (
    echo [OK] Base de datos dev.db detectada.
)

echo [3/3] Programando apertura automatica del navegador en http://localhost:3004...
start "" /b powershell -NoProfile -Command "$n = 0; while ($n -lt 60) { Start-Sleep -Milliseconds 500; $n++; try { $r = Invoke-WebRequest -Uri 'http://127.0.0.1:3004' -UseBasicParsing -TimeoutSec 10; if ($r.StatusCode -eq 200) { Start-Process 'http://localhost:3004'; break } } catch {} }"

echo.
echo ======================================================================
echo  Servidor Next.js en MODO REAL en http://127.0.0.1:3004
echo  Presione Ctrl + C para detener el servidor y regresar al menu.
echo ======================================================================
echo.

call node "node_modules\next\dist\bin\next" dev -p 3004 -H 127.0.0.1

echo.
echo Servidor detenido.
pause
goto MENU_PRINCIPAL

:: =========================================================================
:: [3] SUBMENÚ DE PRUEBAS AUTOMATIZADAS PLAYWRIGHT (PUERTO 3104)
:: =========================================================================
:SUBMENU_TESTS
cls
echo ======================================================================
echo        SUBMENU: PRUEBAS AUTOMATIZADAS PLAYWRIGHT (PUERTO 3104)
echo ======================================================================
echo Modo Simulado Obligatorio ^| Base de Datos Aislada prisma\test.db
echo.
echo  [1] Ejecutar pruebas HU-01 (Definicion de objetivo y limites)
echo  [2] Ejecutar pruebas HU-02 (Planificacion estructurada y aprobacion)
echo  [3] Ejecutar pruebas HU-03 (Herramientas MCP, contratos Zod y SSRF)
echo  [4] Ejecutar pruebas HU-04 (Observabilidad y trazabilidad en tiempo real)
echo  [5] Ejecutar pruebas HU-05 (Sintesis de informe, Evals y descarga)
echo  [6] Ejecutar pruebas HU-06 (Cancelacion y recuperacion ante fallos)
echo  [7] Ejecutar pruebas HU-07 (Configuracion y diagnostico del arnes)
echo  [8] Ejecutar TODAS las pruebas implementadas (Regresion completa 26/26)
echo  [9] Volver al menu principal
echo ======================================================================
set /p "OPCION_TEST=Seleccione una opcion [1-9]: "

if "%OPCION_TEST%"=="1" goto TEST_RUN_HU01
if "%OPCION_TEST%"=="2" goto TEST_RUN_HU02
if "%OPCION_TEST%"=="3" goto TEST_RUN_HU03
if "%OPCION_TEST%"=="4" goto TEST_RUN_HU04
if "%OPCION_TEST%"=="5" goto TEST_RUN_HU05
if "%OPCION_TEST%"=="6" goto TEST_RUN_HU06
if "%OPCION_TEST%"=="7" goto TEST_RUN_HU07
if "%OPCION_TEST%"=="8" goto TEST_RUN_REGRESION
if "%OPCION_TEST%"=="9" goto MENU_PRINCIPAL

echo.
echo Opcion no valida.
timeout /t 2 >nul
goto SUBMENU_TESTS

:CHECK_PORT_3104
echo [1/2] Comprobando disponibilidad del puerto de pruebas 3104...
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 3104 -ErrorAction SilentlyContinue) { exit 1 } else { exit 0 }"
if errorlevel 1 (
    echo.
    echo [ADVERTENCIA] El puerto 3104 ya esta siendo utilizado por otro proceso.
    echo Por favor, libere el puerto 3104 antes de ejecutar las pruebas.
    echo.
    pause
    goto SUBMENU_TESTS
)
echo [OK] Puerto 3104 disponible.
goto :eof

:TEST_RUN_HU01
cls
echo ======================================================================
echo       EJECUTANDO PRUEBAS AUTOMATIZADAS HU-01 (PUERTO 3104)
echo ======================================================================
call :CHECK_PORT_3104
echo [2/2] Reseteando test.db y ejecutando suite HU-01...
call npm run test:e2e:setup >nul 2>&1
node scripts/run-qa.js hu-01
echo.
pause
goto SUBMENU_TESTS

:TEST_RUN_HU02
cls
echo ======================================================================
echo       EJECUTANDO PRUEBAS AUTOMATIZADAS HU-02 (PUERTO 3104)
echo ======================================================================
call :CHECK_PORT_3104
echo [2/2] Reseteando test.db y ejecutando suite HU-02...
call npm run test:e2e:setup >nul 2>&1
node scripts/run-qa.js hu-02
echo.
pause
goto SUBMENU_TESTS

:TEST_RUN_HU03
cls
echo ======================================================================
echo       EJECUTANDO PRUEBAS AUTOMATIZADAS HU-03 (PUERTO 3104)
echo ======================================================================
call :CHECK_PORT_3104
echo [2/2] Reseteando test.db y ejecutando suite HU-03...
call npm run test:e2e:setup >nul 2>&1
node scripts/run-qa.js hu-03
echo.
pause
goto SUBMENU_TESTS

:TEST_RUN_HU04
cls
echo ======================================================================
echo       EJECUTANDO PRUEBAS AUTOMATIZADAS HU-04 (PUERTO 3104)
echo ======================================================================
call :CHECK_PORT_3104
echo [2/2] Reseteando test.db y ejecutando suite HU-04...
call npm run test:e2e:setup >nul 2>&1
node scripts/run-qa.js hu-04
echo.
pause
goto SUBMENU_TESTS

:TEST_RUN_HU05
cls
echo ======================================================================
echo       EJECUTANDO PRUEBAS AUTOMATIZADAS HU-05 (PUERTO 3104)
echo ======================================================================
call :CHECK_PORT_3104
echo [2/2] Reseteando test.db y ejecutando suite HU-05...
call npm run test:e2e:setup >nul 2>&1
node scripts/run-qa.js hu-05
echo.
pause
goto SUBMENU_TESTS

:TEST_RUN_HU06
cls
echo ======================================================================
echo       EJECUTANDO PRUEBAS AUTOMATIZADAS HU-06 (PUERTO 3104)
echo ======================================================================
call :CHECK_PORT_3104
echo [2/2] Reseteando test.db y ejecutando suite HU-06...
call npm run test:e2e:setup >nul 2>&1
node scripts/run-qa.js hu-06
echo.
pause
goto SUBMENU_TESTS

:TEST_RUN_HU07
cls
echo ======================================================================
echo       EJECUTANDO PRUEBAS AUTOMATIZADAS HU-07 (PUERTO 3104)
echo ======================================================================
call :CHECK_PORT_3104
echo [2/2] Reseteando test.db y ejecutando suite HU-07...
call npm run test:e2e:setup >nul 2>&1
node scripts/run-qa.js hu-07
echo.
pause
goto SUBMENU_TESTS

:TEST_RUN_REGRESION
cls
echo ======================================================================
echo      EJECUTANDO TODAS LAS PRUEBAS IMPLEMENTADAS - REGRESION
echo ======================================================================
call :CHECK_PORT_3104
echo [2/2] Reseteando test.db y ejecutando suite completa (HU-01 a HU-07)...
call npm run test:e2e:setup >nul 2>&1
node scripts/run-qa.js regresion
echo.
pause
goto SUBMENU_TESTS

:: =========================================================================
:: [4] SALIR
:: =========================================================================
:SALIR
echo Saliendo del panel de control...
timeout /t 1 >nul
exit /b 0
