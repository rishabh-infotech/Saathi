/**
 * Creates a reusable local Root CA and a LAN-aware development certificate.
 * OpenSSL is used because its PEM, DER and PFX outputs work with browsers,
 * Windows, Android, iOS, macOS and Linux without another runtime dependency.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
export const projectRoot = path.resolve(scriptDir, '..')
export const certDir = path.join(projectRoot, 'certs')
export const caDir = path.join(certDir, 'ca')
const caKey = path.join(caDir, 'ca.key')
const caCrt = path.join(caDir, 'ca.crt')
const caCer = path.join(caDir, 'ca.cer')
const caConfig = path.join(caDir, '.ca-openssl.cnf')
const serverKey = path.join(certDir, 'server.key')
const serverCrt = path.join(certDir, 'server.crt')
const fullchain = path.join(certDir, 'fullchain.pem')
const serverPfx = path.join(certDir, 'server.pfx')
const configPath = path.join(certDir, '.server-openssl.cnf')
const THIRTY_DAYS_SECONDS = 30 * 24 * 60 * 60

function openssl(args, options = {}) {
  try {
    return execFileSync('openssl', args, {
      cwd: projectRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
      ...options,
    })
  } catch (error) {
    const detail = error.stderr?.toString().trim() || error.message
    throw new Error(`OpenSSL failed: ${detail}`)
  }
}

function validHostname() {
  const value = os.hostname().toLowerCase().replace(/[^a-z0-9.-]/g, '-')
  return value.replace(/^-+|-+$/g, '') || 'saathi-dev'
}

export function currentNetwork() {
  const addresses = new Set()
  for (const entries of Object.values(os.networkInterfaces())) {
    for (const entry of entries ?? []) {
      if (entry.family !== 'IPv4' || entry.internal || entry.address.startsWith('169.254.')) continue
      addresses.add(entry.address)
    }
  }
  return { hostname: validHostname(), ips: [...addresses].sort() }
}

export function networkFingerprint() {
  const { hostname, ips } = currentNetwork()
  return `${hostname}|${ips.join(',')}`
}

function certificateSans(file) {
  const output = openssl(['x509', '-in', file, '-noout', '-ext', 'subjectAltName'])
  return {
    ips: new Set([...output.matchAll(/IP Address:([0-9a-fA-F:.]+)/g)].map((match) => match[1])),
    dns: new Set([...output.matchAll(/DNS:([^,\s]+)/g)].map((match) => match[1].toLowerCase())),
  }
}

function certificateIsUsable(network) {
  if (![serverKey, serverCrt].every(existsSync)) return false
  try {
    // A certificate is renewed before browsers start warning about expiry.
    execFileSync('openssl', ['x509', '-in', serverCrt, '-checkend', String(THIRTY_DAYS_SECONDS), '-noout'], { stdio: 'ignore', windowsHide: true })
    execFileSync('openssl', ['verify', '-CAfile', caCrt, serverCrt], { stdio: 'ignore', windowsHide: true })
    const sans = certificateSans(serverCrt)
    const requiredDns = ['localhost', '*.localhost', network.hostname, `${network.hostname}.local`]
    return network.ips.every((ip) => sans.ips.has(ip)) && requiredDns.every((dns) => sans.dns.has(dns))
  } catch {
    return false
  }
}

function ensureRootCA() {
  mkdirSync(caDir, { recursive: true })
  if (existsSync(caCrt) && !existsSync(caKey)) {
    throw new Error(`Root CA certificate exists but its private key is missing in ${caDir}. Restore ca.key; it will not be overwritten automatically.`)
  }
  if (!existsSync(caKey)) {
    openssl(['genpkey', '-algorithm', 'RSA', '-pkeyopt', 'rsa_keygen_bits:3072', '-out', caKey])
  }
  if (!existsSync(caCrt)) {
    writeFileSync(caConfig, `[req]\nprompt = no\ndistinguished_name = dn\nx509_extensions = v3_ca\n\n[dn]\nCN = Saathi Local Development Root CA\n\n[v3_ca]\nbasicConstraints = critical,CA:TRUE\nkeyUsage = critical,keyCertSign,cRLSign\nsubjectKeyIdentifier = hash\n`, 'utf8')
    openssl(['req', '-x509', '-new', '-sha256', '-key', caKey, '-out', caCrt, '-days', '1825', '-config', caConfig])
    console.log('Created Root CA certificate (valid for 5 years).')
  } else {
    console.log('Reusing existing Root CA; private key was not changed.')
  }
  openssl(['x509', '-in', caCrt, '-outform', 'DER', '-out', caCer])
}

function serverConfig(network) {
  const dns = ['localhost', network.hostname, `${network.hostname}.local`, '*.localhost']
  const ips = ['127.0.0.1', '::1', ...network.ips]
  const altNames = [
    ...dns.map((name, index) => `DNS.${index + 1} = ${name}`),
    ...ips.map((address, index) => `IP.${index + 1} = ${address}`),
  ].join('\n')
  return `[req]\ndistinguished_name = dn\nreq_extensions = v3_req\nprompt = no\n\n[dn]\nCN = ${network.hostname}.local\n\n[v3_req]\nbasicConstraints = critical,CA:FALSE\nkeyUsage = critical,digitalSignature,keyEncipherment\nextendedKeyUsage = serverAuth\nsubjectAltName = @alt_names\n\n[alt_names]\n${altNames}\n`
}

function generateServerCertificate(network) {
  mkdirSync(certDir, { recursive: true })
  writeFileSync(configPath, serverConfig(network), 'utf8')
  for (const file of [serverKey, serverCrt, fullchain, serverPfx, path.join(certDir, '.server.csr')]) {
    rmSync(file, { force: true })
  }
  const csr = path.join(certDir, '.server.csr')
  openssl(['genpkey', '-algorithm', 'RSA', '-pkeyopt', 'rsa_keygen_bits:3072', '-out', serverKey])
  openssl(['req', '-new', '-key', serverKey, '-out', csr, '-config', configPath])
  openssl(['x509', '-req', '-in', csr, '-CA', caCrt, '-CAkey', caKey, '-CAcreateserial', '-out', serverCrt, '-days', '397', '-sha256', '-extfile', configPath, '-extensions', 'v3_req'])
  rmSync(csr, { force: true })
  console.log(`Generated server certificate for: ${network.ips.join(', ') || 'no LAN IPv4 address found'}`)
}

function writeServerArtifacts() {
  writeFileSync(fullchain, `${readFileSync(serverCrt, 'utf8').trim()}\n${readFileSync(caCrt, 'utf8').trim()}\n`)
  const password = process.env.SAATHI_CERT_PASSWORD || 'changeit'
  openssl(['pkcs12', '-export', '-out', serverPfx, '-inkey', serverKey, '-in', serverCrt, '-certfile', caCrt, '-passout', 'env:SAATHI_CERT_PASSWORD'], {
    env: { ...process.env, SAATHI_CERT_PASSWORD: password },
  })
}

export function ensureCertificates() {
  ensureRootCA()
  const network = currentNetwork()
  if (certificateIsUsable(network)) {
    console.log('Server certificate already covers the current network and remains valid for at least 30 days.')
  } else {
    generateServerCertificate(network)
  }
  writeServerArtifacts()
  return network
}

export function printHttpsUrls(port) {
  const { hostname, ips } = currentNetwork()
  console.log('\nTrusted HTTPS URLs:')
  console.log(`  https://localhost:${port}`)
  console.log(`  https://${hostname}:${port}`)
  console.log(`  https://${hostname}.local:${port}`)
  for (const ip of ips) console.log(`  https://${ip}:${port}`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    ensureCertificates()
    console.log(`\nInstall this public CA certificate on each device: ${caCer}`)
  } catch (error) {
    console.error(`HTTPS certificate setup failed: ${error.message}`)
    process.exitCode = 1
  }
}
