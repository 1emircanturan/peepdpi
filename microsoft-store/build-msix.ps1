<#
.SYNOPSIS
  peepDPI Microsoft Store (MSIX) paket oluşturma betiği.
.DESCRIPTION
  1. Frontend'i derler (npm run build) ve Rust backend'ini Store modunda (`--features store`) release olarak derler.
     Store modu:
       - Uygulama içi GitHub .exe indiricisini devre dışı bırakır (Policy 10.2.5 uyumu).
       - Uygulama manifestini `asInvoker` olarak gömer; yönetici yetkisi kullanıcı isteğiyle alınır.
  2. `microsoft-store/msix/store-identity.json` değerleriyle `AppxManifest.xml` üretir.
  3. Windows SDK `makepri.exe` + `makeappx.exe` ile `release-dist/peepDPI_<ver>_x64_store.msix` paketini üretir.
  4. İsteğe bağlı `-SelfSign` parametresiyle yalnızca yerel sideload / WACK testi için test sertifikasıyla imzalar.
     (NOT: Partner Center'a yüklerken imzasız `.msix` yüklenir; Microsoft Store paketi ücretsiz kendisi imzalar!)
#>
param(
  [switch]$SkipBuild,
  [switch]$SelfSign
)

$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $PSScriptRoot
$MsixDir = Join-Path $PSScriptRoot "msix"
$IdentityFile = Join-Path $MsixDir "store-identity.json"
$TemplateFile = Join-Path $MsixDir "AppxManifest.template.xml"
$AssetsDir = Join-Path $MsixDir "assets"
$CargoToml = Join-Path $Root "src-tauri\Cargo.toml"
$DistDir = Join-Path $Root "release-dist"
$StageDir = Join-Path $DistDir "msix-stage"

# 1. Read version from Cargo.toml
$cargoText = Get-Content -Raw -Encoding UTF8 $CargoToml
if ($cargoText -notmatch '(?m)^version\s*=\s*"(\d+\.\d+\.\d+)"') {
  throw "src-tauri/Cargo.toml içinde sürüm numarası okunamadı."
}
$SemVer = $Matches[1]
$MsixVersion = "$SemVer.0"

# 2. Read Store identity
$Identity = Get-Content -Raw -Encoding UTF8 $IdentityFile | ConvertFrom-Json
if ($Identity.versionOverride) {
  $MsixVersion = $Identity.versionOverride
}

$IsPlaceholder = ($Identity.publisher -eq "CN=00000000-0000-0000-0000-000000000000")
if ($IsPlaceholder) {
  Write-Warning "UYARI: store-identity.json henüz yer tutucu (placeholder) Publisher CN içeriyor."
  Write-Warning "Partner Center'a yüklemeden önce Ürün Kimliği sayfanızdaki gerçek Name ve Publisher değerlerini girip bu betiği tekrar çalıştırın."
}

# 3. Locate Windows SDK tools (makeappx.exe, makepri.exe, signtool.exe)
$SdkBin = Get-ChildItem "C:\Program Files (x86)\Windows Kits\10\bin\*\x64\makeappx.exe" -ErrorAction SilentlyContinue |
  Sort-Object FullName -Descending |
  Select-Object -First 1
if (-not $SdkBin) {
  throw "Windows 10/11 SDK (makeappx.exe) bulunamadı. Visual Studio Installer veya Windows SDK ile kurun."
}
$SdkDir = Split-Path -Parent $SdkBin.FullName
$MakeAppx = Join-Path $SdkDir "makeappx.exe"
$MakePri = Join-Path $SdkDir "makepri.exe"
$SignTool = Join-Path $SdkDir "signtool.exe"
Write-Host "Windows SDK bulundu: $SdkDir"

# 4. Build Frontend + Store-mode Rust binary
if (-not $SkipBuild) {
  Write-Host "[1/4] Frontend derleniyor (npm.cmd run build)..."
  Push-Location $Root
  try {
    & npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw "Frontend derlemesi başarısız." }
  } finally {
    Pop-Location
  }

  Write-Host "[2/4] Rust Store sürümü derleniyor (cargo build --release --features store)..."
  & cargo build --manifest-path $CargoToml --release --features store
  if ($LASTEXITCODE -ne 0) { throw "Rust Store derlemesi başarısız." }
}

$ExePath = Join-Path $Root "src-tauri\target\release\peepdpi.exe"
if (-not (Test-Path $ExePath)) {
  throw "Derlenmiş peepdpi.exe bulunamadı: $ExePath"
}

# 5. Stage MSIX package layout
Write-Host "[3/4] MSIX paket dizini hazırlanıyor: $StageDir"
New-Item -ItemType Directory -Force -Path $DistDir | Out-Null
if (Test-Path $StageDir) { Remove-Item -Recurse -Force $StageDir }
New-Item -ItemType Directory -Force -Path $StageDir | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $StageDir "Assets") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $StageDir "resources") | Out-Null

Copy-Item -Force $ExePath (Join-Path $StageDir "peepdpi.exe")
Copy-Item -Force -Recurse (Join-Path $Root "src-tauri\resources\*") (Join-Path $StageDir "resources\")
Copy-Item -Force (Join-Path $AssetsDir "*.png") (Join-Path $StageDir "Assets\")
Copy-Item -Force (Join-Path $Root "LICENSE") (Join-Path $StageDir "LICENSE.txt")
Copy-Item -Force (Join-Path $Root "THIRD_PARTY_LICENSES.md") (Join-Path $StageDir "THIRD_PARTY_LICENSES.txt")

# Render AppxManifest.xml (UTF-8 without BOM)
$manifest = Get-Content -Raw -Encoding UTF8 $TemplateFile
$manifest = $manifest.Replace("{{IDENTITY_NAME}}", $Identity.identityName)
$manifest = $manifest.Replace("{{PUBLISHER}}", $Identity.publisher)
$manifest = $manifest.Replace("{{VERSION}}", $MsixVersion)
$manifest = $manifest.Replace("{{DISPLAY_NAME}}", $Identity.displayName)
$manifest = $manifest.Replace("{{PUBLISHER_DISPLAY_NAME}}", $Identity.publisherDisplayName)

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$ManifestPath = Join-Path $StageDir "AppxManifest.xml"
[System.IO.File]::WriteAllText($ManifestPath, $manifest, $utf8NoBom)

# Generate resources.pri so scale-200 and altform-unplated icons resolve cleanly in Windows 10/11
if (Test-Path $MakePri) {
  $PriConfig = Join-Path $DistDir "priconfig.xml"
  & $MakePri createconfig /cf $PriConfig /dq en-US /o | Out-Null
  & $MakePri new /pr $StageDir /cf $PriConfig /mn $ManifestPath /of (Join-Path $StageDir "resources.pri") /o | Out-Null
  if (Test-Path $PriConfig) { Remove-Item -Force $PriConfig }
}

# 6. Pack .msix
$OutMsix = Join-Path $DistDir "peepDPI_${SemVer}_x64_store.msix"
if (Test-Path $OutMsix) { Remove-Item -Force $OutMsix }

Write-Host "[4/4] MakeAppx ile .msix paketi üretiliyor..."
& $MakeAppx pack /d $StageDir /p $OutMsix /o
if ($LASTEXITCODE -ne 0) { throw "MakeAppx paketleme başarısız." }

# Optional local self-signing (for local sideloading / WACK testing ONLY — NEVER upload self-signed cert requirement!)
if ($SelfSign) {
  Write-Host "Yerel test için geçici sertifika ile imzalanıyor (Publisher: $($Identity.publisher))..."
  $cert = Get-ChildItem Cert:\CurrentUser\My | Where-Object { $_.Subject -eq $Identity.publisher } | Select-Object -First 1
  if (-not $cert) {
    $cert = New-SelfSignedCertificate -Type Custom -Subject $Identity.publisher `
      -KeyUsage DigitalSignature -FriendlyName "peepDPI Local MSIX Test" `
      -CertStoreLocation "Cert:\CurrentUser\My" `
      -TextExtension @("2.5.29.37={text}1.3.6.1.5.5.7.3.3", "2.5.29.19={text}")
  }
  & $SignTool sign /fd SHA256 /sha1 $cert.Thumbprint $OutMsix
  if ($LASTEXITCODE -ne 0) { throw "SignTool imzalama başarısız." }
}

$SizeMB = [math]::Round((Get-Item $OutMsix).Length / 1MB, 2).ToString("0.00", [System.Globalization.CultureInfo]::InvariantCulture)
$Hash = (Get-FileHash -Path $OutMsix -Algorithm SHA256).Hash.ToLowerInvariant()
Write-Host ""
Write-Host "MSIX paketi hazır: $OutMsix ($SizeMB MB)"
Write-Host "SHA-256: $Hash"
if ($IsPlaceholder) {
  Write-Host "NOT: Partner Center'da isim rezervasyonu sonrası store-identity.json dosyasını güncelleyip bu betiği yeniden çalıştırın."
}
