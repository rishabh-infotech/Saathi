import { spawn, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ensureCertificates, networkFingerprint, printHttpsUrls, projectRoot } from './local-https.mjs'

const port = Number(process.env.SAATHI_PORT || 5175)
const viteEntry = path.join(projectRoot, 'node_modules', 'vite', 'bin', 'vite.js')
let vite
let fingerprint = networkFingerprint()

function stopVite() {
  if (!vite || vite.exitCode !== null) return
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(vite.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
  else vite.kill('SIGTERM')
}

function startVite() {
  if (!existsSync(viteEntry)) throw new Error('Vite is not installed. Run npm install first.')
  vite = spawn(process.execPath, [viteEntry, '--host', '0.0.0.0', '--port', String(port)], {
    cwd: projectRoot,
    stdio: 'inherit',
    windowsHide: false,
    env: { ...process.env, SAATHI_HTTPS: '1', SAATHI_PORT: String(port) },
  })
  vite.on('exit', (code) => {
    if (code && !process.exitCode) console.error(`Vite exited with code ${code}.`)
  })
}

try {
  ensureCertificates()
  printHttpsUrls(port)
  startVite()
} catch (error) {
  console.error(`Unable to start trusted HTTPS development: ${error.message}`)
  process.exit(1)
}

setInterval(() => {
  const next = networkFingerprint()
  if (next === fingerprint) return
  fingerprint = next
  console.log('\nNetwork interfaces changed. Updating certificate and restarting Vite…')
  try {
    ensureCertificates()
    stopVite()
    startVite()
    printHttpsUrls(port)
  } catch (error) {
    console.error(`Certificate update failed; restart is needed after fixing the error: ${error.message}`)
  }
}, 30_000).unref()

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => { stopVite(); process.exit(0) })
}
