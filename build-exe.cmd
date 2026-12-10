@echo off
setlocal EnableExtensions

echo ==========================================
echo   WhimsySculpt - Build .EXE (Tauri Rust)
echo ==========================================
echo [CATATAN] Pastikan install dependencies dan selaraskan esbuild@^^0.28.0
echo           lebih dulu sebelum compile agar tidak terjadi error beda versi.
echo.

where node >nul 2>nul
if errorlevel 1 goto :no_node

where cargo >nul 2>nul
if not errorlevel 1 goto :has_rust

echo [INFO] Rust belum terpasang. Mencoba install Rustup lewat winget...
where winget >nul 2>nul
if errorlevel 1 goto :no_rust

winget install -e --id Rustlang.Rustup --accept-package-agreements --accept-source-agreements
if exist "%USERPROFILE%\.cargo\bin\cargo.exe" set "PATH=%USERPROFILE%\.cargo\bin;%PATH%"

where cargo >nul 2>nul
if errorlevel 1 goto :restart_cmd

:has_rust
REM Catatan: Jalankan npm install --legacy-peer-deps lalu selaraskan esbuild@^0.28.0 sebelum compile
REM agar versi biner/JS esbuild cocok dan tidak error saat vite/tauri build.
echo [1/4] Menginstall dependencies Node.js dan menyelaraskan esbuild...
call npm install --legacy-peer-deps
if errorlevel 1 goto :fail

call npm install "esbuild@^0.28.0" --save-dev
if errorlevel 1 goto :fail

echo [2/4] Menginstall Tauri CLI...
call npm install -D @tauri-apps/cli --legacy-peer-deps
if errorlevel 1 goto :fail

if exist "src-tauri\tauri.conf.json" goto :skip_init

echo [3/4] Menyiapkan konfigurasi Tauri (src-tauri)...
call npx tauri init --ci --app-name "WhimsySculpt" --window-title "WhimsySculpt" --frontend-dist "../dist" --dev-url "http://localhost:3000" --before-dev-command "npm run dev" --before-build-command "npm run build"
if errorlevel 1 goto :fail

node -e "const fs=require('fs');const p='src-tauri/tauri.conf.json';const c=JSON.parse(fs.readFileSync(p,'utf8'));c.identifier='com.whimsysculpt.app';if(c.app&&c.app.windows&&c.app.windows[0]){c.app.windows[0].width=1280;c.app.windows[0].height=800;}fs.writeFileSync(p,JSON.stringify(c,null,2));"
if errorlevel 1 goto :fail
goto :build_exe

:skip_init
echo [3/4] Folder src-tauri sudah ada, melewati tauri init...

:build_exe
echo [4/4] Mem-build aplikasi menjadi .exe (build pertama butuh beberapa menit)...
call npx tauri build
if errorlevel 1 goto :fail

echo.
echo ==========================================
echo   BERHASIL!
echo   File .exe    : src-tauri\target\release\WhimsySculpt.exe
echo   Installer    : src-tauri\target\release\bundle\
echo ==========================================
pause
exit /b 0

:no_node
echo [ERROR] Node.js belum terpasang. Silakan install dari https://nodejs.org
pause
exit /b 1

:no_rust
echo [ERROR] Rust dan winget tidak ditemukan.
echo Install Rust dari https://rustup.rs dan Visual Studio Build Tools (C++).
pause
exit /b 1

:restart_cmd
echo.
echo [PENTING] Rust baru saja diinstall.
echo Tutup CMD ini, buka CMD baru, lalu jalankan ulang build-exe.cmd
pause
exit /b 1

:fail
echo.
echo [GAGAL] Terjadi error saat proses build.
echo Catatan: Pastikan Visual Studio Build Tools (C++) terpasang,
echo dan esbuild@^^0.28.0 sudah selaras (npm install --legacy-peer-deps ^&^& npm install "esbuild@^^0.28.0" --save-dev).
pause
exit /b 1
