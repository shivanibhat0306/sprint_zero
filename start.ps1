# Mini Actual - start the whole app on Windows with one command.
# Run from the repo folder:  powershell -ExecutionPolicy Bypass -File .\start.ps1
$ErrorActionPreference = "Stop"
$root = $PSScriptRoot

Write-Host "1/4 Setting up the Python backend..."
Set-Location "$root\server"
if (-not (Test-Path ".venv")) { python -m venv .venv }
& ".\.venv\Scripts\python.exe" -m pip install --quiet -r requirements.txt

Write-Host "2/4 Loading demo data..."
& ".\.venv\Scripts\python.exe" seed.py

Write-Host "3/4 Starting the backend on http://localhost:8000 (in its own window - keep it open)..."
Start-Process -FilePath "$root\server\.venv\Scripts\python.exe" `
  -ArgumentList "-m", "uvicorn", "main:app", "--port", "8000" `
  -WorkingDirectory "$root\server"

Write-Host "4/4 Starting the frontend on http://localhost:5173 ..."
Set-Location "$root\client"
if (-not (Test-Path "node_modules")) { npm install }
Start-Process "http://localhost:5173"
npm run dev
