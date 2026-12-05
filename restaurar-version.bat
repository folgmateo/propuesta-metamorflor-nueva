@echo off
rem Vuelve las FOTOS de la web de MetamorFlor (galeria y fotos de la pagina) a una version anterior.
rem No borra historia: crea un cambio nuevo, y antes guarda un respaldo para poder deshacerlo.
rem Uso: doble clic                         -> elige de una lista
rem      restaurar-version.bat --deshacer   -> deshace la ultima restauracion
rem      restaurar-version.bat --todo       -> restaura tambien el diseno (todo el codigo)
rem Archivo solo en ASCII y con fin de linea CRLF a proposito: asi cmd no se confunde.
setlocal EnableExtensions DisableDelayedExpansion
chcp 65001 >nul
title Restaurar version - MetamorFlor

if defined METAMORFLOR_REPO (set "REPO=%METAMORFLOR_REPO%") else (set "REPO=%USERPROFILE%\MetamorFlor-web")
if defined METAMORFLOR_REMOTE (set "REMOTE=%METAMORFLOR_REMOTE%") else (set "REMOTE=https://github.com/folgmateo/propuesta-metamorflor-nueva.git")
set "SITE=https://folgmateo.github.io/propuesta-metamorflor-nueva/"
set "ACTIONS=https://github.com/folgmateo/propuesta-metamorflor-nueva/actions"
set "ROBOT=github-actions[bot]"
set "RUTAS=fotos-galeria fotos-pagina"
set "LISTA=%TEMP%\metamorflor-versiones-%RANDOM%.txt"
set "LOG=%TEMP%\metamorflor-push-%RANDOM%.log"
set "TODO="
set "DESHACER="

rem Este .bat se copia a TEMP y se corre desde alli: Git puede cambiar o borrar el original
rem mientras corre (cmd lo lee por partes). AQUI guarda la carpeta de este archivo antes del shift de abajo.
set "AQUI=%~dp0"
if defined MF_COPIA goto :ya_copia
if not exist "%AQUI%.git" goto :ya_copia
set "COPIA=%TEMP%\metamorflor-restaurar-%RANDOM%.bat"
copy /y "%~f0" "%COPIA%" >nul 2>&1
if errorlevel 1 goto :ya_copia
set "MF_COPIA=1"
call "%COPIA%" %*
set "CODIGO=%errorlevel%"
del "%COPIA%" >nul 2>&1
exit /b %CODIGO%
:ya_copia

rem Argumentos
:args
if "%~1"=="" goto :args_fin
if /i "%~1"=="--todo" (set "TODO=1") else if /i "%~1"=="--deshacer" (set "DESHACER=1") else goto :args_malo
shift
goto :args
:args_fin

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
rem Respaldos hechos desde otra computadora
git -C "%REPO%" fetch -q --tags origin >nul 2>&1

if defined DESHACER goto :deshacer

rem 3. Lista de versiones. Columnas: tipo (T respaldo, A actual, C cambio), ref, fecha, autor, texto
git -C "%REPO%" for-each-ref "--sort=-refname" "--sort=-creatordate" "--count=15" "--format=T%%09%%(refname:short)%%09%%(creatordate:format-local:%%Y-%%m-%%d %%H:%%M)%%09-%%09%%(contents:subject)" "refs/tags/respaldo-*" >"%LISTA%"
git -C "%REPO%" log -1 "--date=format-local:%%Y-%%m-%%d %%H:%%M" "--format=A%%x09%%H%%x09%%ad%%x09%%an%%x09%%s" HEAD >>"%LISTA%"
git -C "%REPO%" log -14 --skip=1 "--date=format-local:%%Y-%%m-%%d %%H:%%M" "--format=C%%x09%%H%%x09%%ad%%x09%%an%%x09%%s" HEAD >>"%LISTA%"
echo.
echo Respaldos:
findstr /b /c:"T" "%LISTA%" >nul
if errorlevel 1 echo   - todavia no hay respaldos -
rem El numero de cada linea lo pone findstr /n (asi no hace falta contar dentro del for)
for /f "usebackq tokens=1* delims=:" %%n in (`findstr /n "^" "%LISTA%"`) do for /f "tokens=1-5 delims=	" %%p in ("%%o") do (
  if "%%p"=="T" echo   %%n^) %%r  %%q  - %%t
  if "%%p"=="A" (echo.& echo Cambios recientes:)
  if "%%p%%s"=="A%ROBOT%" echo   %%n^) %%r  ^(robot de fotos^) %%t  ^(version actual^)
  if "%%p"=="A" if not "%%s"=="%ROBOT%" echo   %%n^) %%r  %%t  ^(version actual^)
  if "%%p%%s"=="C%ROBOT%" echo   %%n^) %%r  ^(robot de fotos^) %%t
  if "%%p"=="C" if not "%%s"=="%ROBOT%" echo   %%n^) %%r  %%t
)

echo.
set "ELEC="
set /p "ELEC=Escribe el numero de la version (Enter o 0 = cancelar): "
if not defined ELEC goto :cancelado
set "ELEC=%ELEC:"=%"
if "%ELEC%"=="0" goto :cancelado
rem Solo vale un numero exacto de la lista: cualquier otra cosa no coincide con ninguna linea
set "TIPO="
for /f "usebackq tokens=1* delims=:" %%n in (`findstr /n "^" "%LISTA%"`) do if "%%n"=="%ELEC%" for /f "tokens=1-3 delims=	" %%p in ("%%o") do (
  set "TIPO=%%p"
  set "REF=%%q"
  set "FECHA=%%r"
)
if not defined TIPO goto :elec_mala
echo.
if "%TIPO%"=="T" goto :elegido_respaldo
set "ETIQ=%REF:~0,7% del %FECHA%"
echo Elegiste la version del %FECHA%.
goto :confirmar
:elegido_respaldo
set "ETIQ=%REF%"
echo Elegiste el respaldo %REF% del %FECHA%.
goto :confirmar

rem 3b. Deshacer: el respaldo mas nuevo que empieza con "Antes de restaurar"
:deshacer
git -C "%REPO%" for-each-ref "--sort=-refname" "--sort=-creatordate" "--format=%%(contents:subject)%%09%%(refname:short)%%09%%(creatordate:format-local:%%Y-%%m-%%d %%H:%%M)" "refs/tags/respaldo-*" >"%LISTA%"
set "REF="
for /f "usebackq tokens=1-3 delims=	" %%a in (`findstr /b /c:"Antes de restaurar" "%LISTA%"`) do if not defined REF (
  set "ASUNTO=%%a"
  set "REF=%%b"
  set "FECHA=%%c"
)
if not defined REF goto :nada_que_deshacer
rem Si lo que se deshace fue un --todo, se deshace todo
if not "%ASUNTO:(todo)=%"=="%ASUNTO%" set "TODO=1"
set "ETIQ=%REF%"
echo.
echo Se va a deshacer la ultima restauracion: la web vuelve a como estaba el %FECHA%, respaldo %REF%.

:confirmar
if defined TODO goto :confirmar_todo
echo Solo se cambian las FOTOS (galeria y fotos de la pagina); el diseno de la web no se toca.
goto :confirmar_si
:confirmar_todo
rem Con --todo se borra y se vuelve a poner todo el arbol: este .bat no puede estar dentro
if /i "%AQUI%"=="%REPO%\" goto :desde_repo
set "RUTAS=."
echo ATENCION: se restaura TODO. Las fotos y tambien el diseno de la web vuelven a esa version.
:confirmar_si
echo Nada se borra de forma definitiva: puedes deshacer.
set "OK="
set /p "OK=Para continuar escribe SI y pulsa Enter (cualquier otra cosa cancela): "
if not defined OK goto :cancelado
set "OK=%OK:"=%"
if /i not "%OK%"=="SI" goto :cancelado
if not defined TODO goto :comparar
set "OK="
set /p "OK=Seguro? El diseno de la web tambien vuelve atras. Escribe SI otra vez: "
if not defined OK goto :cancelado
set "OK=%OK:"=%"
if /i not "%OK%"=="SI" goto :cancelado

rem 4. Hay algo que cambiar?
:comparar
git -C "%REPO%" diff --quiet HEAD "%REF%" -- %RUTAS%
if not errorlevel 1 goto :ya_actual

rem 5. Respaldo del estado actual (lo que permite deshacer)
call :identidad
set "MSG=Antes de restaurar %ETIQ%"
if defined TODO set "MSG=%MSG% (todo)"
call :crear_respaldo
if errorlevel 1 goto :err_respaldo
git -C "%REPO%" push -q origin "refs/tags/%RESPALDO%" >"%LOG%" 2>&1
if errorlevel 1 goto :respaldo_local
echo Respaldo guardado: %RESPALDO%
goto :restaurar
:respaldo_local
type "%LOG%"
findstr /i /c:"authentication" /c:"could not read username" /c:"403" /c:"denied" /c:"terminal prompts disabled" "%LOG%" >nul
if not errorlevel 1 goto :err_login_nada
echo Aviso: el respaldo %RESPALDO% quedo solo en esta computadora (no se pudo subir a GitHub).

rem 6. Restaurar y subir. Si GitHub tiene algo mas nuevo (por ejemplo el robot de fotos), se rehace encima.
set "INTENTO=1"
:restaurar
call :restaurar_rutas
if errorlevel 1 goto :err_restaurar
git -C "%REPO%" diff --cached --quiet
if not errorlevel 1 goto :ya_actual
git -C "%REPO%" commit -q -m "Restaurar version %ETIQ%"
if errorlevel 1 goto :err_git
git -C "%REPO%" push >"%LOG%" 2>&1
if not errorlevel 1 goto :hecho
findstr /i /c:"authentication" /c:"could not read username" /c:"403" /c:"denied" /c:"terminal prompts disabled" "%LOG%" >nul
if not errorlevel 1 goto :err_login
if "%INTENTO%"=="2" goto :err_subir
git -C "%REPO%" fetch -q origin
if errorlevel 1 goto :err_subir
git -C "%REPO%" reset -q --keep "@{u}"
if errorlevel 1 goto :err_subir
set "INTENTO=2"
echo El primer intento de subir fallo; se reintenta ...
goto :restaurar

:hecho
echo.
echo Listo. En unos 2 minutos la web muestra esa version: %SITE%
echo (puedes ver el avance en %ACTIONS%).
echo Si quieres deshacerlo: restaurar-version.bat --deshacer
echo (o abre restaurar-version y elige el primer respaldo "Antes de restaurar ...").
goto :salir_ok

rem ---------- Subrutinas ----------

rem Deja en el indice y en la carpeta las RUTAS exactamente como en REF
:restaurar_rutas
git -C "%REPO%" rm -rq --ignore-unmatch -- %RUTAS%
if errorlevel 1 exit /b 1
if defined TODO goto :restaurar_todo
call :restaurar_ruta fotos-galeria
if errorlevel 1 exit /b 1
call :restaurar_ruta fotos-pagina
exit /b
:restaurar_todo
git -C "%REPO%" checkout "%REF%" -- .
exit /b
:restaurar_ruta
git -C "%REPO%" cat-file -e "%REF%:%1" >nul 2>&1
if errorlevel 1 exit /b 0
git -C "%REPO%" checkout "%REF%" -- %1
exit /b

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
:args_malo
echo No entiendo "%~1". Usa: restaurar-version.bat  (o con --deshacer, o con --todo)
goto :salir_error
:cancelado
echo.
echo Cancelado: no se cambio nada.
goto :salir_ok
:elec_mala
echo.
echo "%ELEC%" no es un numero de la lista. No se cambio nada.
goto :salir_error
:nada_que_deshacer
echo.
echo No hay ninguna restauracion para deshacer.
goto :salir_ok
:desde_repo
echo.
echo Para restaurar TODO usa la copia de restaurar-version.bat del Escritorio,
echo no la que esta dentro de "%REPO%". No se cambio nada.
goto :salir_error
:ya_actual
echo.
echo Esa version ya es la actual. No se cambio nada.
goto :salir_ok
:err_respaldo
echo.
echo No se pudo crear el respaldo de seguridad; no se cambio nada.
goto :salir_error
:err_login_nada
call :msg_login
echo No se cambio nada.
goto :salir_error
:err_login
type "%LOG%"
call :msg_login
goto :salir_error
:err_restaurar
echo.
echo No se pudo restaurar esa version. Avisale a Mateo.
goto :salir_error
:err_git
echo.
echo No se pudo guardar el cambio en Git.
goto :salir_error
:err_subir
type "%LOG%"
echo.
echo No se pudo subir a GitHub. Revisa tu conexion a internet y vuelve a intentarlo.
echo El cambio quedo guardado en "%REPO%" y se subira la proxima vez.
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
