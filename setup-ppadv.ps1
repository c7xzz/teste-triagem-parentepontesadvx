# PPAdv - instalador de desenvolvimento local para Windows 10/11.
# Executar pelo arquivo INSTALAR-PPADV.cmd, a partir da pasta extraida.
# Nao publica o sistema na internet e nao deve receber dados reais de clientes.

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

function Show-Step([string]$Message) {
  Write-Host ''
  Write-Host ('=' * 65) -ForegroundColor DarkCyan
  Write-Host ('PPAdv | ' + $Message) -ForegroundColor Cyan
  Write-Host ('=' * 65) -ForegroundColor DarkCyan
}

function Invoke-Checked([string]$Program, [string[]]$Arguments) {
  & $Program @Arguments
  if ($LASTEXITCODE -ne 0) {
    throw "Falha ao executar: $Program $($Arguments -join ' ') (codigo $LASTEXITCODE)."
  }
}

function Refresh-SessionPath {
  $machine = [Environment]::GetEnvironmentVariable('Path', 'Machine')
  $user = [Environment]::GetEnvironmentVariable('Path', 'User')
  $env:Path = "$machine;$user"
  $possible = @(
    (Join-Path $env:ProgramFiles 'nodejs'),
    (Join-Path $env:ProgramFiles 'Docker\Docker\resources\bin')
  )
  foreach ($item in $possible) {
    if (Test-Path $item) { $env:Path += ";$item" }
  }
}

function Has-Command([string]$Name) {
  return [bool](Get-Command $Name -ErrorAction SilentlyContinue)
}

function Ensure-WingetPackage([string]$CommandName, [string]$PackageId, [string]$OfficialUrl) {
  if (Has-Command $CommandName) { return }
  Write-Host "O programa '$CommandName' nao esta instalado ou nao foi encontrado." -ForegroundColor Yellow
  if (-not (Has-Command 'winget.exe')) {
    throw "Instale pelo site oficial ($OfficialUrl), reinicie o terminal e execute novamente o instalador. O Windows nao disponibilizou winget neste computador."
  }
  Write-Host "Tentando instalar $PackageId pelo Gerenciador de Pacotes do Windows..."
  Invoke-Checked 'winget.exe' @('install', '--exact', '--id', $PackageId, '--accept-package-agreements', '--accept-source-agreements')
  Refresh-SessionPath
  if (-not (Has-Command $CommandName)) {
    throw "Instalacao solicitada, mas '$CommandName' ainda nao esta disponivel. Reinicie o Windows (se solicitado), abra a pasta do projeto e execute INSTALAR-PPADV.cmd novamente."
  }
}

function Test-DockerReady {
  if (-not (Has-Command 'docker.exe')) { return $false }
  $oldPreference = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    & docker.exe info --format '{{.ServerVersion}}' 2>$null | Out-Null
    return ($LASTEXITCODE -eq 0)
  } catch {
    return $false
  } finally {
    $ErrorActionPreference = $oldPreference
  }
}

function Ensure-DockerReady {
  if (Test-DockerReady) { return }
  Write-Host 'Iniciando Docker Desktop (isso pode demorar na primeira inicializacao)...'
  $desktopExe = Join-Path $env:ProgramFiles 'Docker\Docker\Docker Desktop.exe'
  if (Test-Path $desktopExe) {
    Start-Process -FilePath $desktopExe -ErrorAction SilentlyContinue | Out-Null
  }
  for ($i = 0; $i -lt 40; $i++) {
    if (Test-DockerReady) { return }
    Start-Sleep -Seconds 3
  }
  throw 'O Docker Desktop nao ficou pronto. Abra o Docker Desktop e conclua a configuracao do WSL 2/licenca. Se o Windows pedir, reinicie-o. Em seguida, execute INSTALAR-PPADV.cmd novamente.'
}

function New-DatabasePassword {
  $bytes = New-Object byte[] 24
  $random = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try { $random.GetBytes($bytes) } finally { $random.Dispose() }
  return ([System.BitConverter]::ToString($bytes)).Replace('-', '').ToLowerInvariant()
}

function Read-PrivatePassword([string]$Message) {
  $secure = Read-Host $Message -AsSecureString
  $ptr = [IntPtr]::Zero
  try {
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  } finally {
    if ($ptr -ne [IntPtr]::Zero) {
      [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
    }
  }
}

function Write-Utf8NoBom([string]$Path, [string]$Value) {
  $utf8 = New-Object System.Text.UTF8Encoding($false)
  [System.IO.File]::WriteAllText($Path, $Value, $utf8)
}

try {
  $projectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
  Set-Location -LiteralPath $projectDir
  if (-not (Test-Path (Join-Path $projectDir 'package.json')) -or
      -not (Test-Path (Join-Path $projectDir 'docker-compose.yml')) -or
      -not (Test-Path (Join-Path $projectDir 'sql\001_init.sql'))) {
    throw 'Os arquivos essenciais do projeto nao foram encontrados. Extraia TODO o ZIP antes de executar o instalador.'
  }

  Show-Step '1/6 | Verificando os programas necessarios'
  Refresh-SessionPath
  Ensure-WingetPackage 'node.exe' 'OpenJS.NodeJS.LTS' 'https://nodejs.org/en/download'
  Ensure-WingetPackage 'docker.exe' 'Docker.DockerDesktop' 'https://docs.docker.com/desktop/setup/install/windows-install/'
  if (-not (Has-Command 'npm.cmd')) {
    throw 'O npm nao foi localizado. Reinstale o Node.js LTS, abra um novo terminal e tente novamente.'
  }
  $nodeVersionText = (& node.exe --version).Trim().TrimStart('v').Split('-')[0]
  $nodeVersion = [version]$nodeVersionText
  if ($nodeVersion -lt [version]'22.16.0') {
    throw "Node.js $nodeVersionText encontrado, mas o projeto exige 22.16.0 ou superior. Atualize o Node.js LTS."
  }
  Invoke-Checked 'docker.exe' @('compose', 'version')
  Ensure-DockerReady
  Write-Host "Node.js: $nodeVersionText | Docker: funcionando." -ForegroundColor Green

  Show-Step '2/6 | Configurando o banco de dados (sem apagar dados antigos)'
  $envFile = Join-Path $projectDir '.env.local'
  $composeFile = Join-Path $projectDir 'docker-compose.yml'
  if (-not (Test-Path $envFile)) {
    # Se ja existe um banco Docker e nao existe .env.local, gerar uma senha
    # nova quebraria a conexao. O instalador para em vez de apagar dados.
    $volumes = @(& docker.exe volume ls --format '{{.Name}}')
    if ($LASTEXITCODE -ne 0) { throw 'Nao foi possivel consultar os volumes do Docker.' }
    $oldVolume = @($volumes | Where-Object { $_ -match '(^|_)postgres_data$' })
    if ($oldVolume.Count -gt 0) {
      throw 'Existe um volume postgres_data antigo, mas nao existe .env.local. Para preservar seus dados, o instalador nao alterara as senhas. Recupere o .env.local original ou procure suporte tecnico.'
    }
    $composeText = [System.IO.File]::ReadAllText($composeFile)
    if (-not $composeText.Contains('POSTGRES_PASSWORD: troque-esta-senha')) {
      throw 'A configuracao docker-compose.yml foi alterada. Defina as credenciais manualmente antes de prosseguir.'
    }
    $dbPassword = New-DatabasePassword
    $envText = @(
      "DATABASE_URL=postgresql://ppadv:$dbPassword@localhost:5432/ppadv_atendimento"
      'APP_ORIGIN=http://localhost:3000'
      'PRIVATE_STORAGE_DIR=./storage/private'
      ''
    ) -join "`r`n"
    Write-Utf8NoBom $envFile $envText
    $composeText = $composeText.Replace('POSTGRES_PASSWORD: troque-esta-senha', ('POSTGRES_PASSWORD: "' + $dbPassword + '"'))
    Write-Utf8NoBom $composeFile $composeText
    Write-Host 'Credenciais do banco geradas automaticamente. O arquivo .env.local e privado.' -ForegroundColor Green
  } else {
    Write-Host 'Foi encontrado .env.local; as credenciais existentes serao preservadas.' -ForegroundColor Yellow
  }
  # Este script informa a senha do administrador somente por variaveis de
  # ambiente temporarias. Elimina seeds porventura deixados no .env.local.
  $envText = [System.IO.File]::ReadAllText($envFile)
  $cleanText = [regex]::Replace($envText, '(?m)^\s*ADMIN_SEED_(?:EMAIL|PASSWORD)\s*=.*(?:\r?\n|$)', '')
  if ($cleanText -ne $envText) { Write-Utf8NoBom $envFile $cleanText }
  $privateDir = Join-Path $projectDir 'storage\private'
  if (-not (Test-Path $privateDir)) { New-Item -ItemType Directory -Path $privateDir -Force | Out-Null }

  Show-Step '3/6 | Inicializando PostgreSQL'
  Invoke-Checked 'docker.exe' @('compose', 'up', '-d', '--wait')
  Write-Host 'PostgreSQL pronto.' -ForegroundColor Green

  Show-Step '4/6 | Instalando pacotes e validando o codigo'
  Invoke-Checked 'npm.cmd' @('install', '--no-audit', '--no-fund')
  Invoke-Checked 'npm.cmd' @('run', 'check:estrutura')
  Invoke-Checked 'npm.cmd' @('run', 'typecheck')

  Show-Step '5/6 | Criando tabelas e acesso do administrador'
  Invoke-Checked 'npm.cmd' @('run', 'db:init')
  do {
    $adminEmail = (Read-Host 'Informe o e-mail que usara para entrar no painel').Trim().ToLowerInvariant()
    if ($adminEmail -notmatch '^[^\s@]+@[^\s@]+\.[^\s@]+$') {
      Write-Host 'Digite um e-mail valido.' -ForegroundColor Yellow
    }
  } while ($adminEmail -notmatch '^[^\s@]+@[^\s@]+\.[^\s@]+$')
  do {
    Write-Host 'Escolha uma senha de administrador com no minimo 14 caracteres.'
    $adminPassword = Read-PrivatePassword 'Senha (nao aparece na tela)'
    $repeatPassword = Read-PrivatePassword 'Repita a senha'
    if ($adminPassword.Length -lt 14 -or $adminPassword -cne $repeatPassword) {
      Write-Host 'As senhas nao coincidem ou possuem menos de 14 caracteres.' -ForegroundColor Yellow
    }
  } while ($adminPassword.Length -lt 14 -or $adminPassword -cne $repeatPassword)
  try {
    $env:ADMIN_SEED_EMAIL = $adminEmail
    $env:ADMIN_SEED_PASSWORD = $adminPassword
    Invoke-Checked 'npm.cmd' @('run', 'db:admin')
  } finally {
    Remove-Item 'Env:ADMIN_SEED_EMAIL' -ErrorAction SilentlyContinue
    Remove-Item 'Env:ADMIN_SEED_PASSWORD' -ErrorAction SilentlyContinue
    $adminPassword = $null
    $repeatPassword = $null
  }

  Show-Step '6/6 | Iniciando o aplicativo'
  Write-Host 'INSTALACAO LOCAL CONCLUIDA' -ForegroundColor Green
  Write-Host 'Portal do cliente: http://localhost:3000'
  Write-Host 'Painel da equipe:  http://localhost:3000/admin/login'
  Write-Host "Administrador: $adminEmail"
  Write-Host ''
  Write-Host 'Abra o endereco no navegador depois que o Next.js indicar que esta pronto.'
  Write-Host 'Para parar o servidor, pressione Ctrl+C nesta janela.'
  Write-Host 'Para usar novamente depois, execute INICIAR-PPADV.cmd.'
  Write-Host 'AMBIENTE DE TESTES: nao cadastre dados reais de clientes.' -ForegroundColor Yellow
  Write-Host ''
  Invoke-Checked 'npm.cmd' @('run', 'dev')
  exit 0
} catch {
  Write-Host ''
  Write-Host 'O setup nao foi concluido.' -ForegroundColor Red
  Write-Host $_.Exception.Message -ForegroundColor Red
  Write-Host 'Corrija o problema e execute INSTALAR-PPADV.cmd novamente.' -ForegroundColor Yellow
  exit 1
}
