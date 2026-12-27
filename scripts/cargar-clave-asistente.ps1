<#
  Carga la clave de OpenRouter del asistente en el VPS, sin que quede escrita
  en ningún lado de tu computadora ni en el historial.

  Uso (desde PowerShell, en la carpeta del proyecto):
    powershell -ExecutionPolicy Bypass -File scripts\cargar-clave-asistente.ps1

  Necesita acceso por SSH al servidor (el mismo que se usa para el dashboard).
#>
param([string]$Servidor = 'root@2.25.185.242')

$segura = Read-Host 'Pegá la clave de OpenRouter (empieza con sk-or-) y apretá Enter' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($segura)
try {
  $clave = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr).Trim()
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
}
if (-not $clave.StartsWith('sk-or-')) {
  Write-Host 'Eso no parece una clave de OpenRouter (empiezan con sk-or-). No cargué nada.' -ForegroundColor Yellow
  exit 1
}

$clave | ssh $Servidor ecomws-clave
$clave = $null
if ($LASTEXITCODE -eq 0) {
  Write-Host 'Listo. Abrí el espacio y probá el botón Asistente.' -ForegroundColor Green
} else {
  Write-Host 'No se pudo cargar. Revisá el mensaje de arriba.' -ForegroundColor Red
}
