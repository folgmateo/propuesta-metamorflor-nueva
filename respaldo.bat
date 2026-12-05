@echo off
rem Guarda AHORA una copia de seguridad de la web de MetamorFlor. Solo necesita Git.
rem Crea un respaldo en GitHub (se puede volver a el con restaurar-version.bat)
rem y deja un ZIP en la carpeta MetamorFlor-respaldos, junto a MetamorFlor-web.
rem Uso: doble clic                                  -> "Respaldo manual"
rem      respaldo.bat "antes de cambiar el banner"   -> "Respaldo manual: antes de cambiar el banner"
rem Archivo solo en ASCII y con fin de linea CRLF a proposito: asi cmd no se confunde.
setlocal EnableExtensions DisableDelayedExpansion
chcp 65001 >nul
title Hacer respaldo - MetamorFlor

if defined METAMORFLOR_REPO (set "REPO=%METAMORFLOR_REPO%") else (set "REPO=%USERPROFILE%\MetamorFlor-web")
if defined METAMORFLOR_REMOTE (set "REMOTE=%METAMORFLOR_REMOTE%") else (set "REMOTE=https://github.com/folgmateo/propuesta-metamorflor-nueva.git")
for %%I in ("%REPO%") do set "RESPALDOS=%%~dpIMetamorFlor-respaldos"
set "LISTA=%TEMP%\metamorflor-respaldo-%RANDOM%.txt"
set "LOG=%TEMP%\metamorflor-push-%RANDOM%.log"

rem Texto opcional del respaldo (todas las palabras, con o sin comillas)
set "NOTA="
:nota
if "%~1"=="" goto :nota_fin
set "NOTA=%NOTA% %~1"
shift
goto :nota
:nota_fin
set "MSG=Respaldo manual"
if defined NOTA set "MSG=Respaldo manual:%NOTA%"

rem 1. Git
where git >nul 2>&1
if errorlevel 1 goto :sin_git

rem 2. Copia local de la web
if exist "%REPO%\.git\" goto :actualizar
echo Primera vez: descargando la web en "%REPO%" ...
git clone "%REMOTE%" "%REPO%"
if errorlevel 1 goto :err_red
goto :listo_repo
:actualizar
echo Actualizando la copia de la web ...
git -C "%REPO%" pull --rebase --autostash
if errorlevel 1 goto :err_red
:listo_repo

rem Si una vez anterior no se pudo subir (sin internet), se sube ahora lo pendiente
set "PEND=0"
for /f %%C in ('git -C "%REPO%" rev-list --count "@{u}..HEAD" 2^>nul') do set "PEND=%%C"
if "%PEND%"=="0" goto :sin_pendientes
echo Quedaron cambios sin subir de una vez anterior; subiendolos ...
call :publicar
if errorlevel 1 goto :salir_error
echo Cambios pendientes subidos.
:sin_pendientes

rem 3. Respaldo en GitHub
call :identidad
call :crear_respaldo
if errorlevel 1 goto :err_respaldo
git -C "%REPO%" push -q origin "refs/tags/%RESPALDO%" >"%LOG%" 2>&1
if errorlevel 1 goto :respaldo_local
echo Respaldo guardado en GitHub: %RESPALDO%
goto :zip
:respaldo_local
type "%LOG%"
findstr /i /c:"authentication" /c:"could not read username" /c:"403" /c:"denied" /c:"terminal prompts disabled" "%LOG%" >nul
if not errorlevel 1 call :msg_login
echo.
echo Aviso: el respaldo %RESPALDO% quedo guardado solo en esta computadora
echo (no se pudo subir a GitHub).

rem 4. ZIP local
:zip
set "ZIP=%RESPALDOS%\metamorflor-%RESPALDO:respaldo-=%.zip"
if not exist "%RESPALDOS%\" mkdir "%RESPALDOS%"
git -C "%REPO%" archive --format=zip -o "%ZIP%" HEAD
if errorlevel 1 goto :zip_fallo
echo Copia en ZIP: %ZIP%
goto :terminado
:zip_fallo
echo Aviso: no se pudo crear el ZIP en "%RESPALDOS%".
:terminado
echo.
echo Listo: respaldo "%RESPALDO%".
echo Para volver a esta version abre restaurar-version y elige "%RESPALDO%" de la lista.
goto :salir_ok

rem ---------- Subrutinas ----------

rem Crea el tag anotado respaldo-AAAA-MM-DD-HHMM (o -2, -3...) en HEAD con el mensaje MSG.
rem Deja el nombre en RESPALDO. La hora se le pide a Git (date y time de cmd cambian con el idioma
rem de Windows): se la pedimos a PowerShell, que ya viene con Windows.
:crear_respaldo
set "RESPALDO="
set "RELOJ="
for /f %%S in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd-HHmm"') do set "RELOJ=%%S"
if not defined RELOJ exit /b 1
set "RBASE=respaldo-%RELOJ%"
set "RESPALDO=%RBASE%"
set "RN=2"
:crear_buscar
git -C "%REPO%" rev-parse -q --verify "refs/tags/%RESPALDO%" >nul 2>&1
if errorlevel 1 goto :crear_tag
set "RESPALDO=%RBASE%-%RN%"
set /a RN+=1
goto :crear_buscar
:crear_tag
git -C "%REPO%" tag -a "%RESPALDO%" -m "%MSG%" HEAD
if errorlevel 1 exit /b 1
exit /b 0

:identidad
git -C "%REPO%" config user.name >nul 2>&1
if errorlevel 1 git -C "%REPO%" config user.name "Mateo Folgar"
git -C "%REPO%" config user.email >nul 2>&1
if errorlevel 1 git -C "%REPO%" config user.email "folgmateo@users.noreply.github.com"
exit /b 0

:publicar
git -C "%REPO%" push >"%LOG%" 2>&1
if not errorlevel 1 exit /b 0
type "%LOG%"
findstr /i /c:"authentication" /c:"could not read username" /c:"403" /c:"denied" /c:"terminal prompts disabled" "%LOG%" >nul
if errorlevel 1 goto :publicar_reintento
call :msg_login
exit /b 1
:publicar_reintento
echo El primer intento de subir fallo; se reintenta ...
git -C "%REPO%" pull --rebase --autostash
if errorlevel 1 goto :publicar_fallo
git -C "%REPO%" push
if not errorlevel 1 exit /b 0
:publicar_fallo
echo.
echo No se pudo subir a GitHub. Revisa tu conexion a internet y vuelve a intentarlo.
echo Los cambios quedaron guardados en "%REPO%" y se subiran la proxima vez.
exit /b 1

:msg_login
echo.
echo GitHub necesita que inicies sesion. En Windows se abre una ventana para entrar
echo con tu cuenta de GitHub; aceptala y vuelve a intentarlo.
exit /b 0

rem ---------- Errores y salida ----------
:sin_git
echo Falta instalar Git: descargalo en https://git-scm.com/install/windows
echo (o en Mac: https://git-scm.com/install/mac) y vuelve a intentarlo.
goto :salir_error
:err_red
echo.
echo No se pudo descargar o actualizar la web. Revisa tu conexion a internet
echo o que hayas iniciado sesion en GitHub, y vuelve a intentarlo.
goto :salir_error
:err_respaldo
echo.
echo No se pudo crear el respaldo.
goto :salir_error

:salir_ok
del "%LISTA%" "%LOG%" >nul 2>&1
echo.
pause
exit /b 0
:salir_error
del "%LISTA%" "%LOG%" >nul 2>&1
echo.
pause
exit /b 1
