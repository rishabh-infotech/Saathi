import http from 'node:http'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { ensureCertificates, caDir, currentNetwork } from './local-https.mjs'

const port = Number(process.env.SAATHI_CA_PORT || 8080)
ensureCertificates()
const certificate = readFileSync(path.join(caDir, 'ca.cer'))

http.createServer((request, response) => {
  if (request.url !== '/ca') {
    response.writeHead(404); response.end('Not found'); return
  }
  response.writeHead(200, { 'Content-Type': 'application/pkix-cert', 'Content-Disposition': 'attachment; filename="saathi-local-dev-ca.cer"' })
  response.end(certificate)
}).listen(port, '0.0.0.0', () => {
  const { ips } = currentNetwork()
  console.log(`CA download server: http://localhost:${port}/ca`)
  for (const ip of ips) console.log(`CA download server: http://${ip}:${port}/ca`)
  console.log('Use only on a trusted LAN, then stop this process.')
})
