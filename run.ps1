Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$port = 8080
if ($args.Count -gt 0) {
  try { $port = [int]$args[0] } catch { $port = 8080 }
}

Write-Host "Compiling NEXUS ARENA server..."
New-Item -ItemType Directory -Force -Path ".\out" | Out-Null

javac -encoding UTF-8 -d ".\out" ".\server\NexusArenaServer.java"

Write-Host "Starting on http://localhost:$port/"
java -cp ".\out" server.NexusArenaServer $port

