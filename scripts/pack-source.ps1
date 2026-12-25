# BestNav 开源发布打包脚本（Windows PowerShell）
# 仅打包源码与配置，自动排除运行时数据、依赖、构建产物与商业打包文件
#
# 用法：
#   powershell -ExecutionPolicy Bypass -File scripts\pack-source.ps1
#
# 产物：
#   release\bestnav-source-<时间戳>.zip

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$stage = Join-Path $env:TEMP ("bestnav-pack-" + [guid]::NewGuid().ToString('N'))
$releaseDir = Join-Path $root 'release'
New-Item -ItemType Directory -Path $stage | Out-Null
New-Item -ItemType Directory -Path $releaseDir -Force | Out-Null

# robocopy 退出码 0-7 均为成功（1 表示有文件复制）
function Copy-Tree {
    param(
        [string]$Src,
        [string]$Dst,
        [string[]]$ExcludeDirs = @(),
        [string[]]$ExcludeFiles = @()
    )
    if (-not (Test-Path $Src)) { throw "源目录不存在: $Src" }
    $rbArgs = @($Src, $Dst, '/E', '/NFL', '/NDL', '/NJH', '/NJS', '/NP')
    if ($ExcludeDirs.Count -gt 0)   { $rbArgs += '/XD'; $rbArgs += $ExcludeDirs }
    if ($ExcludeFiles.Count -gt 0)  { $rbArgs += '/XF'; $rbArgs += $ExcludeFiles }
    & robocopy @rbArgs | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "robocopy 失败: $Src -> $Dst (exit $LASTEXITCODE)" }
    $global:LASTEXITCODE = 0
}

try {
    Write-Host "=== 收集源码（不含数据/依赖/构建产物）==="

    # ---- 目录 ----
    Copy-Tree (Join-Path $root 'src')        (Join-Path $stage 'src')
    Copy-Tree (Join-Path $root 'public')     (Join-Path $stage 'public')
    Copy-Tree (Join-Path $root 'scripts')    (Join-Path $stage 'scripts')
    Copy-Tree (Join-Path $root 'deploy')     (Join-Path $stage 'deploy')
    Copy-Tree (Join-Path $root 'nginx')      (Join-Path $stage 'nginx')

    # server 源码：排除依赖与运行时数据（密钥/书签/日志全在这里）
    Copy-Tree (Join-Path $root 'server')     (Join-Path $stage 'server') `
        -ExcludeDirs @('node_modules', 'data') -ExcludeFiles @('*.log')

    # 飞牛打包工程：排除 .fpk 成品、fnpack.exe 及试运行残留的空 data 目录
    Copy-Tree (Join-Path $root 'fpk-project') (Join-Path $stage 'fpk-project') `
        -ExcludeDirs @('data', 'node_modules') -ExcludeFiles @('*.fpk', 'fnpack.exe', '*.log')

    # 群晖打包工程：排除 package.tgz 成品
    Copy-Tree (Join-Path $root 'spk-project') (Join-Path $stage 'spk-project') `
        -ExcludeDirs @() -ExcludeFiles @('*.tgz')

    # ---- 根目录文件 ----
    $rootFiles = @(
        'index.html', 'package.json', 'package-lock.json',
        'tsconfig.json', 'tsconfig.node.json', 'vite.config.ts',
        'LICENSE', 'README.md',
        'Dockerfile', 'docker-compose.yml', '.dockerignore', '.gitignore'
    )
    foreach ($f in $rootFiles) {
        $src = Join-Path $root $f
        if (Test-Path $src) { Copy-Item $src (Join-Path $stage $f) }
        else { Write-Warning "根目录文件缺失，已跳过: $f" }
    }

    # ---- 安全校验：打包前再扫一遍敏感文件 ----
    # 注意 src\data\ 是合法源码目录（图标数据），不误报；只拦截 server 下的 data 目录
    $danger = Get-ChildItem $stage -Recurse -Force |
        Where-Object {
            ($_.PSIsContainer -and $_.Name -in @('node_modules') -and $_.FullName -notmatch '\\node_modules\\') -or
            ($_.PSIsContainer -and $_.Name -eq 'data' -and $_.FullName -match 'server') -or
            (-not $_.PSIsContainer -and $_.Name -in @('.jwt_secret', 'auth.json', 'userdata.json', 'visitors.json', 'activity.json'))
        }
    if ($danger) {
        $danger | ForEach-Object { Write-Host "  发现敏感/冗余文件: $($_.FullName.Substring($stage.Length))" }
        throw "打包内容包含敏感文件，已中止。请检查排除规则。"
    }
    Write-Host "=== 安全校验通过：无 data/、node_modules、密钥文件 ==="

    # ---- 压缩 ----
    # 用系统 bsdtar 生成 zip：条目分隔符为 /，Linux/Mac 解压正常
    # （Compress-Archive 在 PowerShell 5.1 会写反斜杠分隔符，跨平台解压会出问题）
    $zipName = "bestnav-source-" + (Get-Date -Format 'yyyyMMdd-HHmm') + ".zip"
    $zipPath = Join-Path $releaseDir $zipName
    $tar = Join-Path $env:SystemRoot 'System32\tar.exe'
    if (Test-Path $tar) {
        & $tar -a -c -f $zipPath -C $stage . | Out-Null
        if ($LASTEXITCODE -ne 0) { throw "tar 打包失败 (exit $LASTEXITCODE)" }
    } else {
        Write-Warning "未找到系统 tar，回退 Compress-Archive（反斜杠分隔符，Linux 解压可能异常）"
        $items = Get-ChildItem -Path $stage -Force   # -Force 确保包含 .gitignore 等隐藏文件
        Compress-Archive -Path $items.FullName -DestinationPath $zipPath -Force
    }

    $size = '{0:N1} MB' -f ((Get-Item $zipPath).Length / 1MB)
    Write-Host "=== 打包完成: $zipPath ($size) ==="
} finally {
    Remove-Item $stage -Recurse -Force -ErrorAction SilentlyContinue
}
