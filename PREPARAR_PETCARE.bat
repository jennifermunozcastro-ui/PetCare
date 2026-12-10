@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
where node >nul 2>&1 || goto sinnode
where npm >nul 2>&1 || goto sinnode
if exist PetCare_Revision.zip del /q PetCare_Revision.zip
echo [1/4] Instalando herramientas de React y pruebas...
call npm install
if errorlevel 1 goto error
 echo [2/4] Ejecutando pruebas y midiendo cobertura real...
call npm run coverage
if errorlevel 1 goto error
 echo [3/4] Construyendo el frontend...
call npm run build
if errorlevel 1 goto error
 echo [4/4] Preparando ZIP de revision...
powershell -NoProfile -Command "Compress-Archive -Path 'dist\*' -DestinationPath 'PetCare_Revision.zip' -Force"
if errorlevel 1 goto error
echo.
echo LISTO: PetCare_Revision.zip
echo Informe: coverage\index.html
echo No se ha cambiado el sitio publicado. Subir a public_html/revision solamente.
pause
exit /b 0
:sinnode
echo Instala Node.js LTS desde https://nodejs.org/ y vuelve a ejecutar este archivo.
pause
exit /b 1
:error
echo.
echo No se genero una nueva version aprobada. Revisa el error anterior.
echo No subas un ZIP anterior. Envia la captura de la consola.
pause
exit /b 1
