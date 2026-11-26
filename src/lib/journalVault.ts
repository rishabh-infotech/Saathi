export type JournalEntry = { id: string; createdAt: string; body: string }

type StoredVault = { version: 1; salt: string; iv: string; ciphertext: string }
const VAULT_KEY = 'saathi-journal-vault-v1'
const encoder = new TextEncoder()
const decoder = new TextDecoder()

const toBase64 = (value: Uint8Array) => btoa(String.fromCharCode(...value))
const fromBase64 = (value: string) => Uint8Array.from(atob(value), char => char.charCodeAt(0))
const bufferOf = (value: Uint8Array) => value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength) as ArrayBuffer

async function keyFor(password: string, salt: Uint8Array) {
  const material = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: bufferOf(salt), iterations: 210_000, hash: 'SHA-256' }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}

export function hasJournalVault() { return Boolean(localStorage.getItem(VAULT_KEY)) }

export async function unlockJournal(password: string): Promise<JournalEntry[]> {
  const raw = localStorage.getItem(VAULT_KEY)
  if (!raw) return []
  try {
    const vault = JSON.parse(raw) as StoredVault
    const key = await keyFor(password, fromBase64(vault.salt))
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bufferOf(fromBase64(vault.iv)) }, key, bufferOf(fromBase64(vault.ciphertext)))
    return JSON.parse(decoder.decode(plain)) as JournalEntry[]
  } catch {
    throw new Error('That password could not unlock your private journal.')
  }
}

export async function saveJournal(password: string, entries: JournalEntry[]) {
  const existing = localStorage.getItem(VAULT_KEY)
  let salt: Uint8Array
  if (existing) salt = fromBase64((JSON.parse(existing) as StoredVault).salt)
  else { salt = crypto.getRandomValues(new Uint8Array(16)) }
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await keyFor(password, salt)
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: bufferOf(iv) }, key, encoder.encode(JSON.stringify(entries)))
  const vault: StoredVault = { version: 1, salt: toBase64(salt), iv: toBase64(iv), ciphertext: toBase64(new Uint8Array(encrypted)) }
  localStorage.setItem(VAULT_KEY, JSON.stringify(vault))
}

export function legacyJournalEntries(): JournalEntry[] {
  try {
    const entries = JSON.parse(localStorage.getItem('saathi-journal-entries') || '[]') as string[]
    const old = localStorage.getItem('saathi-journal')
    const all = old && !entries.includes(old) ? [old, ...entries] : entries
    return all.filter(Boolean).map((body, index) => ({ id: `legacy-${index}`, createdAt: new Date().toISOString(), body }))
  } catch { return [] }
}

export function clearLegacyJournal() {
  localStorage.removeItem('saathi-journal-entries')
  localStorage.removeItem('saathi-journal')
}
