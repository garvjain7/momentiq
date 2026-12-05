$ErrorActionPreference = "Stop"

Write-Host "Momentiq Supabase setup"
Write-Host "This links your Supabase project and applies the checked-in table and Storage migration."

$envFile = Join-Path $PSScriptRoot "..\.env"
$projectUrl = $null
if (Test-Path $envFile) {
  foreach ($entry in Get-Content $envFile) {
    if ($entry -match '^\s*(NEXT_PUBLIC_SUPABASE_URL|SUPABASE_PROJECT_REF|SUPABASE_ACCESS_TOKEN)\s*=\s*(.*)\s*$') {
      $key = $Matches[1]
      $value = $Matches[2].Trim().Trim('"').Trim("'")
      if ($key -eq "NEXT_PUBLIC_SUPABASE_URL") { $projectUrl = $value }
      if ($key -eq "SUPABASE_PROJECT_REF") { $env:SUPABASE_PROJECT_REF = $value }
      if ($key -eq "SUPABASE_ACCESS_TOKEN") { $env:SUPABASE_ACCESS_TOKEN = $value }
    }
  }
}

$projectRef = $env:SUPABASE_PROJECT_REF
if ([string]::IsNullOrWhiteSpace($projectRef)) {
  if ($projectUrl) { $projectRef = ([uri]$projectUrl).Host.Split('.')[0] }
  else { $projectRef = Read-Host "Supabase project reference (from the project's URL)" }
}
if ([string]::IsNullOrWhiteSpace($projectRef)) {
  throw "Project reference is required."
}

if ([string]::IsNullOrWhiteSpace($env:SUPABASE_ACCESS_TOKEN)) {
  npx --yes supabase@latest login
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

npx --yes supabase@latest link --project-ref $projectRef
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

npx --yes supabase@latest db push --remote
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "Momentiq's experiences table and private file bucket are ready."
