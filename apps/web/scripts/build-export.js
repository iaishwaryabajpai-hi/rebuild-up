const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const appDir = path.join(__dirname, '..');
const apiDir = path.join(appDir, 'src/app/api');
const tempDir = path.join(appDir, 'src/app_api_temp');

let moved = false;
try {
  if (fs.existsSync(apiDir)) {
    console.log('[build-export] Temporarily stepping API routes aside for static export...');
    fs.renameSync(apiDir, tempDir);
    moved = true;
  }
  console.log('[build-export] Running next build (generating static out/)...');
  execSync('npx next build', {
    cwd: appDir,
    stdio: 'inherit',
    env: { ...process.env, NEXT_EXPORT: 'true' },
  });
  console.log('[build-export] Build complete! Static site is ready in out/');
} finally {
  if (moved && fs.existsSync(tempDir)) {
    console.log('[build-export] Restoring API routes for local development...');
    fs.renameSync(tempDir, apiDir);
  }
}
