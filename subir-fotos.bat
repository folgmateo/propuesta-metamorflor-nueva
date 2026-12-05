@echo off
rem Sube fotos a la galeria de MetamorFlor (carpeta fotos-galeria). Solo necesita Git.
rem Para las fotos fijas de la pagina (banner, vino1...) usa subir-fotos-pagina.bat.
rem Uso: arrastra fotos o carpetas encima de este archivo, o pon las fotos en
rem      MetamorFlor-fotos-para-subir (en tu carpeta de usuario) y dale doble clic.
rem      Para quitar una foto:  subir-fotos.bat --quitar "nombre.jpg"
rem Archivo solo en ASCII y con fin de linea CRLF a proposito: asi cmd no se confunde.
setlocal EnableExtensions DisableDelayedExpansion
chcp 65001 >nul
title Subir fotos - MetamorFlor

if defined METAMORFLOR_REPO (set "REPO=%METAMORFLOR_REPO%") else (set "REPO=%USERPROFILE%\MetamorFlor-web")
if defined METAMORFLOR_REMOTE (set "REMOTE=%METAMORFLOR_REMOTE%") else (set "REMOTE=https://github.com/folgmateo/propuesta-metamorflor-nueva.git")
for %%I in ("%REPO%") do set "INBOX=%%~dpIMetamorFlor-fotos-para-subir"
set "SITE=https://folgmateo.github.io/propuesta-metamorflor-nueva/"
set "ACTIONS=https://github.com/folgmateo/propuesta-metamorflor-nueva/actions"
set "LISTA=%TEMP%\metamorflor-subidas-%RANDOM%.txt"
set "LOG=%TEMP%\metamorflor-push-%RANDOM%.log"
set "NUEVAS=0"
set "USA_INBOX="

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
if not exist "%REPO%\fotos-galeria\" mkdir "%REPO%\fotos-galeria"
type nul >"%LISTA%"

rem Si una vez anterior no se pudo subir (sin internet), se sube ahora lo pendiente
set "PEND=0"
for /f %%C in ('git -C "%REPO%" rev-list --count "@{u}..HEAD" 2^>nul') do set "PEND=%%C"
if "%PEND%"=="0" goto :sin_pendientes
echo Quedaron cambios sin subir de una vez anterior; subiendolos ...
call :publicar
if errorlevel 1 goto :salir_error
echo Cambios pendientes subidos.
:sin_pendientes

if /i "%~1"=="--quitar" goto :quitar
if "%~1"=="" goto :inbox

rem 3. Fotos arrastradas (archivos o carpetas)
:args
if "%~1"=="" goto :copiado
set "ATTR=%~a1"
if not exist "%~1" goto :args_falta
if /i "%ATTR:~0,1%"=="d" goto :args_carpeta
call :una "%~f1"
goto :args_sig
:args_carpeta
for %%F in ("%~f1\*") do call :una "%%~fF"
goto :args_sig
:args_falta
echo Aviso: no se encontro "%~1".
:args_sig
shift
goto :args

rem 3b. Sin argumentos: carpeta MetamorFlor-fotos-para-subir
:inbox
set "USA_INBOX=1"
if not exist "%INBOX%\" mkdir "%INBOX%"
set "HAY="
for %%F in ("%INBOX%\*.jpg" "%INBOX%\*.jpeg" "%INBOX%\*.png" "%INBOX%\*.heic" "%INBOX%\*.heif" "%INBOX%\*.webp") do set "HAY=1"
if defined HAY goto :inbox_copiar
start "" explorer "%INBOX%"
echo.
echo La carpeta "%INBOX%" esta vacia:
echo pon tus fotos aqui y vuelve a abrir subir-fotos.
goto :salir_ok
:inbox_copiar
for %%F in ("%INBOX%\*") do call :una "%%~fF"

rem 5. Nada nuevo
:copiado
if not "%NUEVAS%"=="0" goto :guardar
call :mover
echo.
echo No hay fotos nuevas para subir.
goto :salir_ok

rem 6. Guardar y subir
:guardar
call :identidad
set "MSG=Respaldo automatico antes de subir fotos"
call :respaldo_auto
git -C "%REPO%" add -- fotos-galeria
if errorlevel 1 goto :err_git
git -C "%REPO%" commit -q -m "Fotos: %NUEVAS% nuevas"
if errorlevel 1 goto :err_git
call :publicar
if errorlevel 1 goto :salir_error
rem 7 y 8
call :mover
echo.
echo Listo: %NUEVAS% fotos subidas. En unos 2 minutos aparecen en %SITE%
echo (puedes ver el avance en %ACTIONS%).
goto :salir_ok

rem Modo quitar
:quitar
if "%~2"=="" goto :quitar_uso
set "NOMBRE=%~nx2"
if not exist "%REPO%\fotos-galeria\%NOMBRE%" goto :quitar_falta
call :identidad
set "MSG=Respaldo automatico antes de quitar una foto"
call :respaldo_auto
git -C "%REPO%" rm -q -- "fotos-galeria/%NOMBRE%"
if errorlevel 1 goto :err_git
git -C "%REPO%" commit -q -m "Fotos: quitar %NOMBRE%"
if errorlevel 1 goto :err_git
call :publicar
if errorlevel 1 goto :salir_error
echo.
echo Listo: "%NOMBRE%" quitada. En unos 2 minutos desaparece de %SITE%
echo (puedes ver el avance en %ACTIONS%).
goto :salir_ok
:quitar_uso
echo Escribe el nombre de la foto a quitar, por ejemplo: subir-fotos.bat --quitar "ramo.jpg"
goto :salir_error
:quitar_falta
echo No hay ninguna foto llamada "%NOMBRE%" en la galeria.
goto :salir_error

rem ---------- Subrutinas ----------

rem 4. Copia una foto a fotos-galeria\ (omite repetidas, renombra si el nombre ya existe con otra foto)
:una
set "SRC=%~f1"
set "NOMBRE=%~nx1"
set "BASE=%~n1"
set "EXT=%~x1"
set "ES_FOTO="
for %%E in (.jpg .jpeg .png .heic .heif .webp) do if /i "%~x1"=="%%E" set "ES_FOTO=1"
if not defined ES_FOTO goto :una_ignorar
if %~z1 GTR 99614720 goto :una_grande
set "DEST=%REPO%\fotos-galeria\%NOMBRE%"
set "N=2"
:una_buscar
if not exist "%DEST%" goto :una_copiar
fc /b "%SRC%" "%DEST%" >nul 2>&1
if not errorlevel 1 goto :una_ya
set "DEST=%REPO%\fotos-galeria\%BASE% (%N%)%EXT%"
set /a N+=1
goto :una_buscar
:una_copiar
copy /y "%SRC%" "%DEST%" >nul
if errorlevel 1 goto :una_error
for %%D in ("%DEST%") do echo Agregada: %%~nxD
set /a NUEVAS+=1
>>"%LISTA%" echo "%SRC%"
exit /b 0
:una_ya
echo "%NOMBRE%" ya estaba subida.
>>"%LISTA%" echo "%SRC%"
exit /b 0
:una_ignorar
echo Se ignora "%NOMBRE%": no es una foto JPG, PNG, HEIC o WEBP.
exit /b 0
:una_grande
echo Se omite "%NOMBRE%": pesa mas de 95 MB y GitHub no la acepta.
exit /b 0
:una_error
echo No se pudo copiar "%NOMBRE%".
exit /b 0

rem Respaldo automatico del estado actual antes de cambiar fotos (tag respaldo-...) con el mensaje MSG.
rem Solo si HEAD no tiene ya uno. Nunca bloquea la subida.
:respaldo_auto
for /f %%T in ('git -C "%REPO%" tag --points-at HEAD --list "respaldo-*"') do exit /b 0
call :crear_respaldo
if errorlevel 1 goto :respaldo_auto_mal
git -C "%REPO%" push -q origin "refs/tags/%RESPALDO%" >nul 2>&1
if errorlevel 1 goto :respaldo_auto_local
echo Respaldo guardado: %RESPALDO%
exit /b 0
:respaldo_auto_local
echo Respaldo guardado solo en esta computadora, no se pudo subir a GitHub: %RESPALDO%
exit /b 0
:respaldo_auto_mal
echo Aviso: no se pudo guardar el respaldo automatico; se sigue con la subida.
exit /b 0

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
echo.
echo GitHub necesita que inicies sesion. En Windows se abre una ventana para entrar
echo con tu cuenta de GitHub; aceptala y vuelve a intentarlo.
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
echo Las fotos ya quedaron guardadas en "%REPO%" y se subiran la proxima vez.
exit /b 1

rem 7. Mueve las fotos ya subidas a MetamorFlor-fotos-para-subir\ya-subidas (no borra nada)
:mover
if not defined USA_INBOX exit /b 0
if not exist "%INBOX%\ya-subidas\" mkdir "%INBOX%\ya-subidas"
for /f "usebackq delims=" %%L in ("%LISTA%") do call :mover_uno "%%~L"
exit /b 0
:mover_uno
set "D=%INBOX%\ya-subidas\%~nx1"
set "N=2"
:mover_buscar
if not exist "%D%" goto :mover_ok
set "D=%INBOX%\ya-subidas\%~n1 (%N%)%~x1"
set /a N+=1
goto :mover_buscar
:mover_ok
move /y "%~1" "%D%" >nul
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
:err_git
echo.
echo No se pudo guardar el cambio en Git.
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
