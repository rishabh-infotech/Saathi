import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ensureCertificates, caDir } from './local-https.mjs'

const caCer = path.join(caDir, 'ca.cer')
const caCrt = path.join(caDir, 'ca.crt')
const install = process.argv.includes('--install')

function instructions() {
  console.log(`\nDevice trust instructions\n\nAndroid\n1. Copy ${caCer} to the phone.\n2. Settings > Security > Install certificate > CA certificate.\n3. Select the file and confirm. (Some apps intentionally do not trust user CAs.)\n\niPhone/iPad\n1. Send or download ${path.basename(caCer)} to the device and install the profile.\n2. Settings > General > About > Certificate Trust Settings.\n3. Enable full trust for “Saathi Local Development Root CA”.\n\nOther laptops\nInstall ca.cer/ca.crt into the operating system’s trusted Root Certification Authorities store.\n`)
}

try {
  ensureCertificates()
  if (!install) {
    instructions()
  } else if (process.platform === 'win32') {
    // The current-user store works in Chrome/Edge without elevation. Try it
    // first so local development does not require administrator access.
    const userResult = spawnSync('certutil', ['-user', '-addstore', '-f', 'Root', caCer], { stdio: 'inherit', windowsHide: false })
    if (userResult.status !== 0) throw new Error('certutil could not install the Root CA in your Windows user trust store.')
    console.log('Root CA installed in the Windows Current User trust store. Close and reopen the browser completely before testing HTTPS.')
    console.log('For all Windows accounts, rerun this command from an Administrator PowerShell to install into Local Machine Root as well.')
  } else if (process.platform === 'darwin') {
    const result = spawnSync('sudo', ['security', 'add-trusted-cert', '-d', '-r', 'trustRoot', '-k', '/Library/Keychains/System.keychain', caCrt], { stdio: 'inherit' })
    if (result.status !== 0) throw new Error('macOS trust installation failed. Administrator approval is required.')
  } else {
    const target = '/usr/local/share/ca-certificates/saathi-local-dev-ca.crt'
    const copy = spawnSync('sudo', ['install', '-m', '0644', caCrt, target], { stdio: 'inherit' })
    const update = copy.status === 0 && spawnSync('sudo', ['update-ca-certificates'], { stdio: 'inherit' })
    if (!update || update.status !== 0) throw new Error('Linux trust installation failed. A Debian/Ubuntu-style update-ca-certificates setup and administrator rights are required.')
  }
  instructions()
} catch (error) {
  console.error(`Trust setup failed: ${error.message}`)
  process.exitCode = 1
}
