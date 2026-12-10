import fs from 'node:fs';
import path from 'node:path';

const tauriDir = path.resolve('src-tauri');
const confPath = path.join(tauriDir, 'tauri.conf.json');
const libRsPath = path.join(tauriDir, 'src', 'lib.rs');
const sidecarBinPath = path.join(
  tauriDir,
  'binaries',
  'whimsy-gl-engine-x86_64-pc-windows-msvc.exe'
);

if (!fs.existsSync(confPath)) {
  console.error('[WhimsyGL] src-tauri/tauri.conf.json belum ada.');
  process.exit(1);
}

const conf = JSON.parse(fs.readFileSync(confPath, 'utf8'));
conf.identifier = 'com.whimsysculpt.app';
if (conf.app && Array.isArray(conf.app.windows) && conf.app.windows[0]) {
  conf.app.windows[0].width = 1280;
  conf.app.windows[0].height = 800;
}

const hasSidecarBin = fs.existsSync(sidecarBinPath);
if (hasSidecarBin) {
  conf.bundle = conf.bundle || {};
  conf.bundle.externalBin = ['binaries/whimsy-gl-engine'];
}

fs.writeFileSync(confPath, JSON.stringify(conf, null, 2));

if (hasSidecarBin && fs.existsSync(libRsPath)) {
  let libRs = fs.readFileSync(libRsPath, 'utf8');
  if (!libRs.includes('WHIMSY_GL_SIDECAR')) {
    const helperCode = `
// WHIMSY_GL_SIDECAR
#[cfg(target_os = "windows")]
fn spawn_whimsy_gl_engine() {
  use std::os::windows::process::CommandExt;
  const CREATE_NO_WINDOW: u32 = 0x08000000;
  let Ok(exe) = std::env::current_exe() else { return; };
  let Some(dir) = exe.parent() else { return; };
  let candidates = [
    dir.join("whimsy-gl-engine.exe"),
    dir.join("whimsy-gl-engine-x86_64-pc-windows-msvc.exe"),
    dir.join("binaries").join("whimsy-gl-engine-x86_64-pc-windows-msvc.exe"),
  ];
  for path in candidates {
    if path.exists() {
      let _ = std::process::Command::new(path)
        .args(["--parent-pid", &std::process::id().to_string()])
        .creation_flags(CREATE_NO_WINDOW)
        .spawn();
      break;
    }
  }
}
#[cfg(not(target_os = "windows"))]
fn spawn_whimsy_gl_engine() {}
`;

    if (libRs.includes('.setup(|app| {')) {
      libRs = libRs.replace(
        '.setup(|app| {',
        '.setup(|app| {\n      spawn_whimsy_gl_engine();'
      );
    } else if (libRs.includes('tauri::Builder::default()')) {
      libRs = libRs.replace(
        'tauri::Builder::default()',
        'tauri::Builder::default()\n    .setup(|_app| {\n      spawn_whimsy_gl_engine();\n      Ok(())\n    })'
      );
    }
    libRs = helperCode + '\n' + libRs;
    fs.writeFileSync(libRsPath, libRs, 'utf8');
  }
}

console.log(
  hasSidecarBin
    ? '[WhimsyGL] Tauri sidecar C++ OpenGL engine siap dibundel.'
    : '[WhimsyGL] Binary C++ belum ditemukan, lanjut build Tauri standar.'
);
