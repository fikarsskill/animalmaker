@echo off
setlocal EnableExtensions

echo ==========================================
echo   WhimsySculpt - Build .EXE (Tauri + C++ OpenGL)
echo ==========================================
echo [CATATAN] Pastikan install dependencies dan selaraskan esbuild@^^0.28.0
echo           lebih dulu sebelum compile agar tidak terjadi error beda versi.
echo           C++ OpenGL Engine dikompilasi tanpa SSE4.2/AVX agar aman di VPS lama.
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
echo [1/5] Menginstall dependencies Node.js dan menyelaraskan esbuild...
call npm install --legacy-peer-deps
if errorlevel 1 goto :fail

call npm install "esbuild@^0.28.0" --save-dev
if errorlevel 1 goto :fail

echo [2/5] Menginstall Tauri CLI...
call npm install -D @tauri-apps/cli --legacy-peer-deps
if errorlevel 1 goto :fail

echo [3/5] Mengompilasi C++ OpenGL 4.3 Compute Engine (baseline x86-64, tanpa SSE4.2)...
set "CPP_BUILT=0"
if not exist "native-gl-engine" mkdir "native-gl-engine"

where cl >nul 2>nul
if not errorlevel 1 goto :compile_msvc

set "VSWHERE=%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe"
if exist "%VSWHERE%" (
  for /f "usebackq tokens=*" %%i in (`"%VSWHERE%" -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath`) do set "VSINSTALL=%%i"
)
if defined VSINSTALL (
  if exist "%VSINSTALL%\VC\Auxiliary\Build\vcvars64.bat" (
    call "%VSINSTALL%\VC\Auxiliary\Build\vcvars64.bat" >nul 2>nul
  )
)

where cl >nul 2>nul
if not errorlevel 1 goto :compile_msvc

where g++ >nul 2>nul
if not errorlevel 1 goto :compile_mingw

echo [PERINGATAN] Compiler cl.exe atau g++ tidak ditemukan, melewati kompilasi C++ OpenGL...
goto :prepare_tauri

:compile_msvc
cl.exe /nologo /O2 /EHsc /MT /DWIN32_LEAN_AND_MEAN /DNOMINMAX native-gl-engine\whimsy_gl_engine.cpp /Fe:native-gl-engine\whimsy-gl-engine.exe /Fo:native-gl-engine\whimsy_gl_engine.obj /link opengl32.lib gdi32.lib user32.lib ws2_32.lib
if errorlevel 1 goto :fail
del /q native-gl-engine\whimsy_gl_engine.obj >nul 2>nul
set "CPP_BUILT=1"
goto :prepare_tauri

:compile_mingw
g++ -O2 -std=c++17 -march=x86-64 -mno-sse4.2 -mno-avx -mno-avx2 -static -o native-gl-engine\whimsy-gl-engine.exe native-gl-engine\whimsy_gl_engine.cpp -lopengl32 -lgdi32 -luser32 -lws2_32
if errorlevel 1 goto :fail
set "CPP_BUILT=1"

:prepare_tauri
if exist "src-tauri\tauri.conf.json" goto :skip_init

echo [4/5] Menyiapkan konfigurasi Tauri (src-tauri)...
call npx tauri init --ci --app-name "WhimsySculpt" --window-title "WhimsySculpt" --frontend-dist "../dist" --dev-url "http://localhost:3000" --before-dev-command "npm run dev" --before-build-command "npm run build"
if errorlevel 1 goto :fail
goto :wire_sidecar

:skip_init
echo [4/5] Folder src-tauri sudah ada, menyelaraskan sidecar C++ OpenGL...

:wire_sidecar
if "%CPP_BUILT%"=="1" (
  if not exist "src-tauri\binaries" mkdir "src-tauri\binaries"
  copy /Y "native-gl-engine\whimsy-gl-engine.exe" "src-tauri\binaries\whimsy-gl-engine-x86_64-pc-windows-msvc.exe" >nul
)
node native-gl-engine\setup-tauri-sidecar.mjs
if errorlevel 1 goto :fail

:build_exe
echo [5/5] Mem-build aplikasi menjadi .exe (build pertama butuh beberapa menit)...
call npx tauri build
if errorlevel 1 goto :fail

echo.
echo ==========================================
echo   BERHASIL!
echo   File .exe    : src-tauri\target\release\WhimsySculpt.exe
echo   OpenGL GPU   : native-gl-engine\whimsy-gl-engine.exe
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
echo Catatan: Pastikan Visual Studio Build Tools (C++ Desktop Development) terpasang,
echo dan esbuild@^^0.28.0 sudah selaras (npm install --legacy-peer-deps ^&^& npm install "esbuild@^^0.28.0" --save-dev).
pause
exit /b 1
