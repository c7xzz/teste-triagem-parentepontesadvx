@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"

if not exist "package.json" (
  echo ERRO: coloque este arquivo na mesma pasta do package.json do projeto PPAdv.
  pause
  exit /b 1
)

if not exist ".env.local" (
  echo ERRO: arquivo .env.local nao encontrado. Conclua o INSTALAR-PPADV.cmd primeiro.
  pause
  exit /b 1
)

rem Docker so e necessario quando o banco e local; com banco na nuvem (Neon) pula esta etapa.
findstr /r /c:"^DATABASE_URL=.*localhost" /c:"^DATABASE_URL=.*127\.0\.0\.1" .env.local >nul
if errorlevel 1 (
  echo [1/2] Banco de dados na nuvem detectado no .env.local - Docker nao e necessario.
  goto iniciar_app
)
echo [1/2] Iniciando o banco de dados PostgreSQL local...
docker compose up -d --wait
if errorlevel 1 (
  echo.
  echo ERRO: nao foi possivel iniciar o PostgreSQL.
  echo Confira se o Docker Desktop esta aberto e funcionando.
  pause
  exit /b 1
)
:iniciar_app

echo.
echo [2/2] Iniciando o PPAdv...
echo Acesse http://localhost:3000
echo Painel: http://localhost:3000/admin/login
echo Mantenha esta janela aberta durante o uso.
echo Para encerrar: Ctrl+C

echo.
call npm.cmd run dev
if errorlevel 1 (
  echo.
  echo ERRO: falha ao executar npm run dev.
  echo Verifique se a instalacao foi concluida e se a porta 3000 esta livre.
)
pause
endlocal
