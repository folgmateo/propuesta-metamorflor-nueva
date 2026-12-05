@echo off
rem Sube las fotos FIJAS de la pagina de MetamorFlor (carpeta fotos-pagina). Solo necesita Git.
rem El nombre de la foto decide donde aparece: banner.jpg va al inicio, vino1.png al cartel de Vinos, etc.
rem Un mismo nombre reemplaza la foto anterior aunque cambie la extension (vino1.jpg sustituye a vino1.png).
rem Uso: arrastra las fotos encima de este archivo, o ponlas en
rem      MetamorFlor-fotos-pagina-para-subir (en tu carpeta de usuario) y dale doble clic.
rem      Para quitar una foto y volver a la ilustracion:  subir-fotos-pagina.bat --quitar vino1
rem Para la galeria usa subir-fotos.bat.
rem Archivo solo en ASCII y con fin de linea CRLF a proposito: asi cmd no se confunde.
setlocal EnableExtensions DisableDelayedExpansion
chcp 65001 >nul
title Subir fotos de la pagina - MetamorFlor

if defined METAMORFLOR_REPO (set "REPO=%METAMORFLOR_REPO%") else (set "REPO=%USERPROFILE%\MetamorFlor-web")
if defined METAMORFLOR_REMOTE (set "REMOTE=%METAMORFLOR_REMOTE%") else (set "REMOTE=https://github.com/folgmateo/propuesta-metamorflor-nueva.git")
for %%I in ("%REPO%") do set "INBOX=%%~dpIMetamorFlor-fotos-pagina-para-subir"
set "SITE=https://folgmateo.github.io/propuesta-metamorflor-nueva/"
set "ACTIONS=https://github.com/folgmateo/propuesta-metamorflor-nueva/actions"
rem La misma lista que HUECOS en scripts/procesar_fotos.py
set "HUECOS=banner flores1 vino1 queso1 anillo-flores anillo-vino anillo-queso anillo-aniversario anillo-cumple anillo-sorpresa anillo-madre anillo-medida"
set "LISTA=%TEMP%\metamorflor-pagina-%RANDOM%.txt"
set "LOG=%TEMP%\metamorflor-push-%RANDOM%.log"
set "PUESTAS="
set "MALOS="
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
if not exist "%REPO%\fotos-pagina\" mkdir "%REPO%\fotos-pagina"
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

rem 3b. Sin argumentos: carpeta MetamorFlor-fotos-pagina-para-subir
:inbox
set "USA_INBOX=1"
if not exist "%INBOX%\" mkdir "%INBOX%"
set "HAY="
for %%F in ("%INBOX%\*.jpg" "%INBOX%\*.jpeg" "%INBOX%\*.png" "%INBOX%\*.heic" "%INBOX%\*.heif" "%INBOX%\*.webp") do set "HAY=1"
if defined HAY goto :inbox_copiar
start "" explorer "%INBOX%"
call :lista_huecos
echo.
echo La carpeta "%INBOX%" esta vacia:
echo pon ahi las fotos con su nombre (por ejemplo vino1.jpg) y vuelve a abrir subir-fotos-pagina.
goto :salir_ok
:inbox_copiar
for %%F in ("%INBOX%\*") do call :una "%%~fF"

rem 5. Nada nuevo
:copiado
if defined MALOS call :lista_huecos
if defined PUESTAS goto :guardar
call :mover
echo.
echo No hay fotos nuevas para subir.
goto :salir_ok

rem 6. Guardar y subir
:guardar
call :identidad
set "MSG=Respaldo automatico antes de subir fotos"
call :respaldo_auto
git -C "%REPO%" add -A -- fotos-pagina
if errorlevel 1 goto :err_git
git -C "%REPO%" commit -q -m "Fotos de la pagina: %PUESTAS%"
if errorlevel 1 goto :err_git
call :publicar
if errorlevel 1 goto :salir_error
rem 7. Las de la bandeja pasan a ya-subidas (no se borran)
call :mover
echo.
echo Listo: %PUESTAS%. En unos 2 minutos se ven en su lugar en %SITE%
echo (puedes ver el avance en %ACTIONS%).
goto :salir_ok

rem Modo quitar: el hueco vuelve a su ilustracion o fondo de siempre
:quitar
if "%~2"=="" goto :quitar_uso
call :hueco_de "%~2"
if not defined HUECO goto :quitar_malo
call :identidad
set "MSG=Respaldo automatico antes de quitar una foto"
call :respaldo_auto
call :borrar_hueco
git -C "%REPO%" add -A -- fotos-pagina
git -C "%REPO%" diff --cached --quiet
if not errorlevel 1 goto :quitar_nada
git -C "%REPO%" commit -q -m "Fotos de la pagina: quitar %HUECO%"
if errorlevel 1 goto :err_git
call :publicar
if errorlevel 1 goto :salir_error
echo.
echo Listo: "%HUECO%" quitada. En unos 2 minutos ese lugar vuelve a la ilustracion en %SITE%
echo (puedes ver el avance en %ACTIONS%).
goto :salir_ok
:quitar_uso
call :lista_huecos
echo Escribe que foto quitar, por ejemplo: subir-fotos-pagina.bat --quitar vino1
goto :salir_error
:quitar_malo
call :lista_huecos
echo "%~2" no es un nombre de la lista.
goto :salir_error
:quitar_nada
echo No habia ninguna foto para "%HUECO%".
goto :salir_ok

rem ---------- Subrutinas ----------

rem HUECO = nombre de la lista que corresponde al archivo %1 (sin importar mayusculas), o vacio
:hueco_de
set "HUECO="
for %%H in (%HUECOS%) do if /i "%%H"=="%~n1" set "HUECO=%%H"
exit /b 0

rem Borra de fotos-pagina\ todas las fotos del hueco HUECO (cualquier extension o mayuscula)
:borrar_hueco
for %%F in ("%REPO%\fotos-pagina\%HUECO%.*") do call :borrar_uno "%%~fF"
exit /b 0
:borrar_uno
set "ES_FOTO="
for %%E in (.jpg .jpeg .png .heic .heif .webp) do if /i "%~x1"=="%%E" set "ES_FOTO=1"
if not defined ES_FOTO exit /b 0
git -C "%REPO%" ls-files --error-unmatch -- "fotos-pagina/%~nx1" >nul 2>&1
if errorlevel 1 goto :borrar_suelto
git -C "%REPO%" rm -q -f -- "fotos-pagina/%~nx1" >nul
goto :borrar_dicho
:borrar_suelto
del /f /q "%~1" >nul 2>&1
:borrar_dicho
echo Se reemplaza la anterior: %~nx1
exit /b 0

rem 4. Pone una foto en su hueco de fotos-pagina\ (reemplaza la anterior del mismo hueco)
:una
set "SRC=%~f1"
set "NOMBRE=%~nx1"
set "EXT="
for %%E in (.jpg .jpeg .png .heic .heif .webp) do if /i "%~x1"=="%%E" set "EXT=%%E"
if not defined EXT goto :una_ignorar
call :hueco_de "%~1"
if not defined HUECO goto :una_malo
if %~z1 GTR 99614720 goto :una_grande
set "DEST=%REPO%\fotos-pagina\%HUECO%%EXT%"
if not exist "%DEST%" goto :una_copiar
fc /b "%SRC%" "%DEST%" >nul 2>&1
if errorlevel 1 goto :una_copiar
echo "%NOMBRE%" ya estaba puesta como %HUECO%.
>>"%LISTA%" echo "%SRC%"
exit /b 0
:una_copiar
call :borrar_hueco
copy /y "%SRC%" "%DEST%" >nul
if errorlevel 1 goto :una_error
echo Puesta: %HUECO% (desde "%NOMBRE%")
>>"%LISTA%" echo "%SRC%"
if not defined PUESTAS goto :una_primera
echo , %PUESTAS%, | find /i ", %HUECO%," >nul
if not errorlevel 1 exit /b 0
set "PUESTAS=%PUESTAS%, %HUECO%"
exit /b 0
:una_primera
set "PUESTAS=%HUECO%"
exit /b 0
:una_ignorar
echo Se ignora "%NOMBRE%": no es una foto JPG, PNG, HEIC o WEBP.
exit /b 0
:una_malo
echo Se omite "%NOMBRE%": su nombre no es de la lista (no se sube a la galeria).
set "MALOS=1"
exit /b 0
:una_grande
echo Se omite "%NOMBRE%": pesa mas de 95 MB y GitHub no la acepta.
exit /b 0
:una_error
echo No se pudo copiar "%NOMBRE%".
exit /b 0

:lista_huecos
echo.
echo Nombres validos (da igual la extension y las mayusculas):
for %%H in (%HUECOS%) do echo   %%H
echo La tabla con el lugar de cada uno esta en COMO-SUBIR-FOTOS.md.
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

rem 7. Mueve las fotos ya subidas a MetamorFlor-fotos-pagina-para-subir\ya-subidas (no borra nada)
:mover
if not defined USA_INBOX exit /b 0
if not exist "%INBOX%\ya-subidas\" mkdir "%INBOX%\ya-subidas"
for /f "usebackq delims=" %%L in ("%LISTA%") do call :mover_uno "%%~L"
exit /b 0
:mover_uno
if not exist "%~1" exit /b 0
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
