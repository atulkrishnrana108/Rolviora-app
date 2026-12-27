$ErrorActionPreference = 'Stop'
try {
    if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw 'Git for Windows is required.' }
    $base = Join-Path ([IO.Path]::GetTempPath()) ('Rolviora-Update-' + [guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $base | Out-Null
    $repo = Join-Path $base 'repo'
    Write-Host 'Downloading the latest GitHub project...'
    & git clone --branch main --single-branch 'https://github.com/atulkrishnrana108/skillmatch-app.git' $repo
    if ($LASTEXITCODE -ne 0) { throw 'Git clone failed.' }
    & git -C $repo merge-base --is-ancestor e44b83fbc4824dcb0005cc378d4683945a101d92 HEAD
    if ($LASTEXITCODE -ne 0) { throw 'The expected GitHub history was not found. Stop and request an updated file.' }
    $app = Join-Path $repo 'resume-job-matcher'
    $layout = Join-Path $app 'src\app\layout.tsx'
    $navbar = Join-Path $app 'src\components\Navbar.tsx'
    foreach ($path in @($layout, $navbar)) {
        if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { throw "Expected source file missing: $path" }
        $content = [IO.File]::ReadAllText($path)
        if (-not $content.Contains('SkillMatch') -and -not $content.Contains('Rolviora')) { throw "Unexpected branding in $path" }
    }
    # Replace only visible text. Keep component names, storage keys, URLs and verification files unchanged.
    $edits = @(
        @{ File='src\app\layout.tsx'; Old='SkillMatch —'; New='Rolviora —' },
        @{ File='src\app\layout.tsx'; Old='>SkillMatch<'; New='>Rolviora<' },
        @{ File='src\app\layout.tsx'; Old='© 2026 SkillMatch'; New='© 2026 Rolviora' },
        @{ File='src\components\Navbar.tsx'; Old='>SkillMatch<span'; New='>Rolviora<span' },
        @{ File='src\app\career\page.tsx'; Old='>SkillMatch<'; New='>Rolviora<' },
        @{ File='src\components\ChatLauncher.tsx'; Old='SkillMatch guide'; New='Rolviora guide' },
        @{ File='src\components\AiChat.tsx'; Old='SkillMatch or general questions'; New='Rolviora or general questions' },
        @{ File='src\components\ColorPicker.tsx'; Old='Personalize SkillMatch'; New='Personalize Rolviora' },
        @{ File='src\components\hero\SkillMatchHero3D.tsx'; Old='Interactive 3D SkillMatch career scene'; New='Interactive 3D Rolviora career scene' },
        @{ File='src\app\resume-builder\page.tsx'; Old='valid SkillMatch draft file'; New='valid Rolviora draft file' },
        @{ File='src\lib\report-pdf.ts'; Old='SkillMatch / Resume Report'; New='Rolviora / Resume Report' },
        @{ File='src\lib\ai-chat.ts'; Old='inside SkillMatch'; New='inside Rolviora' }
    )
    $changed = @()
    $utf8 = New-Object System.Text.UTF8Encoding($false)
    foreach ($edit in $edits) {
        $path = Join-Path $app $edit.File
        if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { continue }
        $content = [IO.File]::ReadAllText($path)
        if ($content.Contains($edit.Old)) {
            [IO.File]::WriteAllText($path, $content.Replace($edit.Old, $edit.New), $utf8)
            $relative = 'resume-job-matcher/' + $edit.File.Replace('\', '/')
            if ($changed -notcontains $relative) { $changed += $relative }
        }
    }
    if ($changed.Count -eq 0) { Write-Host 'No matching branding changes were needed.'; return }
    $newNav = [IO.File]::ReadAllText($navbar)
    $newLayout = [IO.File]::ReadAllText($layout)
    if (-not $newNav.Contains('Rolviora') -or -not $newLayout.Contains('Rolviora')) { throw 'The main brand did not match the expected layout. Nothing was published.' }
    & git -C $repo add -- $changed
    if ($LASTEXITCODE -ne 0) { throw 'Could not prepare changes.' }
    & git -C $repo diff --cached --stat
    Write-Host ''
    Write-Host 'This will publish the branding update to GitHub main and trigger Vercel.'
    Write-Host 'It does not fix resume privacy or change deployment protection.'
    $answer = Read-Host 'Type PUBLISH to continue, or press Enter to stop'
    if ($answer -cne 'PUBLISH') { Write-Host 'Stopped. Nothing was published.'; return }
    $name = & git -C $repo config --get user.name
    if (-not $name) {
        $name = Read-Host 'Git commit author name'
        if (-not $name) { throw 'A commit author name is required.' }
        & git -C $repo config --local user.name $name
        if ($LASTEXITCODE -ne 0) { throw 'Could not set commit name.' }
    }
    $email = & git -C $repo config --get user.email
    if (-not $email) {
        Write-Host 'The commit author email may be visible in the public repository. You can use your GitHub noreply email.'
        $email = Read-Host 'Git commit author email'
        if (-not $email) { throw 'A commit author email is required.' }
        & git -C $repo config --local user.email $email
        if ($LASTEXITCODE -ne 0) { throw 'Could not set commit email.' }
    }
    & git -C $repo commit -m 'Rename visible SkillMatch branding to Rolviora'
    if ($LASTEXITCODE -ne 0) { throw 'Commit failed.' }
    & git -C $repo push origin HEAD:main
    if ($LASTEXITCODE -ne 0) { throw 'Push failed. No force push was attempted.' }
    Write-Host 'Published to GitHub. Check the latest Vercel deployment.' -ForegroundColor Green
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
} finally {
    if ($base) { Write-Host "Local working copy: $base" }
    [void](Read-Host 'Press Enter to close')
}
