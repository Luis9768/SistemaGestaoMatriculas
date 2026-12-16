@echo off
setlocal
rem ==============================================================================
rem Inicia o PostgreSQL 16 local (Docker) para desenvolvimento - perfil "dev".
rem Porta publicada apenas em 127.0.0.1 via docker-compose.override.yml.
rem Senhas: usa o ambiente ou o .env; senao, aplica valores de DESENVOLVIMENTO.
rem ==============================================================================
cd /d "%~dp0.."

call :padrao POSTGRES_PASSWORD matriculas_pass
call :padrao REDIS_PASSWORD redis_dev_local
call :padrao JWT_SECRET dev-local-somente-nao-usar-em-producao-0123456789
call :padrao CORS_ALLOWED_ORIGINS http://localhost:3000

echo ========================================================
echo   Iniciando PostgreSQL 16 - Sistema Gestao de Matriculas
echo ========================================================
echo.
docker compose up -d postgres
if %errorlevel% neq 0 (
    echo.
    echo [AVISO] Nao foi possivel iniciar o container Docker.
    echo Verifique se o Docker Desktop esta aberto e em execucao no Windows.
    echo.
) else (
    echo.
    echo [SUCESSO] PostgreSQL ativo em 127.0.0.1:5432 ^(somente esta maquina^).
    echo   Banco:   gestao_matriculas
    echo   Usuario: matriculas_user
    echo   Senha:   valor de POSTGRES_PASSWORD ^(dev: matriculas_pass^)
    echo.
)
pause
exit /b 0

:padrao
rem %1 = variavel, %2 = valor de desenvolvimento
if defined %1 exit /b 0
if exist ".env" (
    findstr /r /b /c:"%1=." ".env" >nul 2>&1 && exit /b 0
)
set "%1=%2"
echo   [dev] %1 nao definido: usando valor de desenvolvimento.
exit /b 0
