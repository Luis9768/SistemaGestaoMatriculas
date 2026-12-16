# ==============================================================================
# Inicia o PostgreSQL 16 local (Docker) para desenvolvimento - perfil "dev".
# Porta publicada apenas em 127.0.0.1 via docker-compose.override.yml.
#
# Senhas: usa o valor do ambiente ou do arquivo .env, se existir; caso contrário,
# aplica valores de DESENVOLVIMENTO (nunca use estes valores em produção).
# ==============================================================================

$raiz = Split-Path -Parent $PSScriptRoot
Set-Location $raiz

$valoresDev = [ordered]@{
    POSTGRES_PASSWORD    = 'matriculas_pass'          # igual ao padrão do application-dev.properties
    REDIS_PASSWORD       = 'redis_dev_local'
    JWT_SECRET           = 'dev-local-somente-nao-usar-em-producao-0123456789'
    CORS_ALLOWED_ORIGINS = 'http://localhost:3000'
}

$envArquivo = Join-Path $raiz '.env'
$chavesNoEnvArquivo = @()
if (Test-Path $envArquivo) {
    $chavesNoEnvArquivo = Get-Content $envArquivo |
        Where-Object { $_ -match '^\s*([A-Z_][A-Z0-9_]*)\s*=\s*\S' } |
        ForEach-Object { $Matches[1] }
}

foreach ($chave in $valoresDev.Keys) {
    $noAmbiente = -not [string]::IsNullOrEmpty([Environment]::GetEnvironmentVariable($chave))
    if (-not $noAmbiente -and ($chavesNoEnvArquivo -notcontains $chave)) {
        Set-Item -Path "Env:$chave" -Value $valoresDev[$chave]
        Write-Host "  [dev] $chave nao definido: usando valor de desenvolvimento." -ForegroundColor DarkGray
    }
}

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  Iniciando PostgreSQL 16 - Sistema Gestao de Matriculas" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ""

docker compose up -d postgres
if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "[SUCESSO] PostgreSQL ativo em 127.0.0.1:5432 (somente esta maquina)." -ForegroundColor Green
    Write-Host "  Banco:   gestao_matriculas"
    Write-Host "  Usuario: matriculas_user"
    Write-Host "  Senha:   valor de POSTGRES_PASSWORD (dev: matriculas_pass)"
    Write-Host ""
    Write-Host "Backend:  cd backend ; .\mvnw.cmd spring-boot:run   (perfil dev)"
    Write-Host "Frontend: cd frontend ; npm run dev"
} else {
    Write-Host ""
    Write-Host "[AVISO] Falha ao iniciar o container. Verifique se o Docker Desktop esta aberto e ativo." -ForegroundColor Yellow
}
