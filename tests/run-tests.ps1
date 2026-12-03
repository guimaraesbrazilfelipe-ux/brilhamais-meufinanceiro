$ErrorActionPreference = 'Stop'
$root = if ($PSScriptRoot) { Split-Path -Parent $PSScriptRoot } else { (Get-Location).Path }
Set-Location $root

$pages = @('index.html','lancamentos.html','contas-fixas.html','agenda.html','relatorios.html','historico.html','planejamento.html','conquistas.html','configuracoes.html','legal.html','offline.html','vendas.html')

# 1. JSON validation
$null = Get-Content 'vercel.json' -Raw | ConvertFrom-Json
$null = Get-Content 'manifest.json' -Raw | ConvertFrom-Json
Write-Host "[OK] JSON valid: vercel.json, manifest.json"

# 2. CSP & HTML checks
$inlineScripts = 0; $inlineStyles = 0; $inlineHandlers = 0
foreach ($p in $pages) {
    $c = Get-Content $p -Raw -Encoding UTF8
    $inlineScripts += ([regex]::Matches($c, '<script(?![^>]*\bsrc=)[^>]*>', 'IgnoreCase')).Count
    $inlineStyles  += ([regex]::Matches($c, '<style\b', 'IgnoreCase')).Count
    $inlineHandlers += ([regex]::Matches($c, '\son[a-z]+\s*=', 'IgnoreCase')).Count
}
if ($inlineScripts -gt 0 -or $inlineStyles -gt 0 -or $inlineHandlers -gt 0) {
    throw "CSP violation: inlineScripts=$inlineScripts inlineStyles=$inlineStyles inlineHandlers=$inlineHandlers"
}
Write-Host "[OK] CSP HTML clean: inlineScripts=0 inlineStyles=0 inlineHandlers=0"

$legalPlaceholders = (Select-String -Path 'legal.html' -Pattern '\[Preencher:').Count
if ($legalPlaceholders -gt 0) { throw "legal.html still has $legalPlaceholders placeholders" }
Write-Host "[OK] legal.html has 0 placeholders"

# 3. sw.js PRECACHE_ASSETS check
$swContent = Get-Content 'sw.js' -Raw -Encoding UTF8
$m = [regex]::Match($swContent, 'PRECACHE_ASSETS\s*=\s*\[(.*?)\]', 'Singleline')
if (-not $m.Success) { throw "PRECACHE_ASSETS not found in sw.js" }
$assets = [regex]::Matches($m.Groups[1].Value, '"([^"]+)"') | ForEach-Object { $_.Groups[1].Value }
$missing = @()
foreach ($a in $assets) {
    if ($a -eq './') { continue }
    $clean = ($a -replace '^\./','') -replace '\?.*$',''
    if (-not (Test-Path $clean)) { $missing += $a }
}
if ($missing.Count -gt 0) { throw "Missing sw.js assets: $($missing -join ', ')" }
Write-Host "[OK] sw.js PRECACHE_ASSETS: $($assets.Count) assets verified, 0 missing"

# 4. Headless Edge unit + E2E tests
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if (-not (Test-Path $edge)) { throw "Microsoft Edge not found at $edge" }

$userDataDir = Join-Path $env:TEMP "edge_ci_$(Get-Random)"
$port = Get-Random -Minimum 9250 -Maximum 9499
Write-Host "[INFO] Starting Edge headless on port $port..."
$proc = Start-Process -FilePath $edge -ArgumentList "--headless=new","--disable-gpu","--remote-debugging-port=$port","--user-data-dir=$userDataDir","--disable-extensions","about:blank" -PassThru
$targets = $null
for ($i = 0; $i -lt 20; $i++) {
    Start-Sleep -Milliseconds 400
    try {
        $targets = Invoke-RestMethod -Uri "http://127.0.0.1:$port/json/list" -TimeoutSec 2
        if ($targets) { break }
    } catch {}
}
if (-not $targets) { throw "Edge CDP did not respond on port $port" }
Write-Host "[INFO] CDP target ready"
try {
    $pageTarget = $targets | Where-Object { $_.type -eq 'page' } | Select-Object -First 1
    $ws = New-Object System.Net.WebSockets.ClientWebSocket
    $ct = New-Object System.Threading.CancellationToken
    $ws.ConnectAsync([Uri]$pageTarget.webSocketDebuggerUrl, $ct).Wait()
    Write-Host "[INFO] WebSocket connected"

    $events = New-Object System.Collections.ArrayList
    function Send-CDP($id, $method, $params) {
        $obj = @{ id = $id; method = $method; params = $params } | ConvertTo-Json -Depth 10 -Compress
        $bytes = [System.Text.Encoding]::UTF8.GetBytes($obj)
        $seg = New-Object System.ArraySegment[byte] -ArgumentList @(,$bytes)
        $ws.SendAsync($seg, [System.Net.WebSockets.WebSocketMessageType]::Text, $true, $ct).Wait(5000) | Out-Null
        $deadline = (Get-Date).AddSeconds(8)
        while ((Get-Date) -lt $deadline) {
            $buf = New-Object byte[] 65536
            $ms = New-Object System.IO.MemoryStream
            do {
                $rseg = New-Object System.ArraySegment[byte] -ArgumentList @(,$buf)
                $task = $ws.ReceiveAsync($rseg, $ct)
                if (-not $task.Wait(5000)) { throw "CDP ReceiveAsync timeout on $method ($id)" }
                $res = $task.Result
                $ms.Write($buf, 0, $res.Count)
            } while (-not $res.EndOfMessage)
            $msg = [System.Text.Encoding]::UTF8.GetString($ms.ToArray()) | ConvertFrom-Json
            if ($msg.method) { $null = $events.Add($msg) }
            if ($msg.id -eq $id) { return $msg }
        }
        throw "CDP response timeout for $method ($id)"
    }

    $null = Send-CDP 1 "Runtime.enable" @{}
    $null = Send-CDP 2 "Page.enable" @{}
    Write-Host "[INFO] CDP domains enabled"; Write-Host "[INFO] Navigating to index.html..."
    $cwd = $root -replace '\\','/'
    $msgId = 10

    # Unit tests on index.html
    $null = Send-CDP ($msgId++) "Page.navigate" @{ url = "file:///$cwd/index.html" }
    for ($w = 0; $w -lt 20; $w++) {
        Start-Sleep -Milliseconds 250
        $chk = Send-CDP ($msgId++) "Runtime.evaluate" @{ expression = "document.readyState === 'complete' && typeof suggestCategoryFromText === 'function'"; returnByValue = $true }
        if ($chk.result.result.value -eq $true) { break }
    }
    Write-Host "[INFO] Running unit tests..."; $unitJs = [System.IO.File]::ReadAllText((Resolve-Path 'tests/unit-tests.js').Path)
    $unitRes = Send-CDP ($msgId++) "Runtime.evaluate" @{ expression = $unitJs; returnByValue = $true }
    $unitJson = $unitRes.result.result.value | ConvertFrom-Json
    Write-Host "[UNIT] total=$($unitJson.total) passed=$($unitJson.passed) failed=$($unitJson.failed)"
    if ($unitJson.failed -gt 0) {
        $unitJson.results | Where-Object { -not $_.pass } | ForEach-Object { Write-Host "  FAIL: $($_.name) -> $($_.error)" }
        throw "Unit tests failed"
    }

    # E2E across all 11 pages
    $totalErrs = 0
    $overflowFails = 0
    foreach ($vp in @(@{name='Desktop-1440';w=1440;h=900}, @{name='Laptop-1024';w=1024;h=768}, @{name='Mobile-390';w=390;h=844}, @{name='Mobile-360';w=360;h=800})) {
        $null = Send-CDP ($msgId++) "Emulation.setDeviceMetricsOverride" @{ width=$vp.w; height=$vp.h; deviceScaleFactor=1; mobile=($vp.name -like 'Mobile*') }
        foreach ($p in $pages) {
            $events.Clear()
            $null = Send-CDP ($msgId++) "Page.navigate" @{ url = "file:///$cwd/$p" }
            Start-Sleep -Milliseconds 450
            $res = Send-CDP ($msgId++) "Runtime.evaluate" @{ expression = "JSON.stringify({ ov: document.documentElement.scrollWidth <= window.innerWidth })"; returnByValue = $true }
            $ov = ($res.result.result.value | ConvertFrom-Json).ov
            $excs = @($events | Where-Object { $_.method -eq 'Runtime.exceptionThrown' }).Count
            $totalErrs += $excs
            if (-not $ov) { $overflowFails++ }
            Write-Host "$($vp.name) | $p | errs=$excs | ov=$ov"
        }
    }
    if ($totalErrs -gt 0 -or $overflowFails -gt 0) {
        throw "E2E failed: JS exceptions=$totalErrs overflowFails=$overflowFails"
    }
    Write-Host "[OK] All 11 pages passed Desktop & Mobile with 0 JS errors and 0 overflow"
    try { $ws.CloseAsync([System.Net.WebSockets.WebSocketCloseStatus]::NormalClosure, "", $ct).Wait() } catch {}
} finally {
    if ($proc -and -not $proc.HasExited) { Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue }
    if (Test-Path $userDataDir) { Remove-Item $userDataDir -Recurse -Force -ErrorAction SilentlyContinue }
}

