import fs from 'node:fs'
import path from 'node:path'

const resultDir = path.resolve('test-results')
fs.mkdirSync(resultDir, { recursive: true })
const dbBase = path.join(resultDir, 'e2e.sqlite')
for (const suffix of ['', '-shm', '-wal']) {
  fs.rmSync(`${dbBase}${suffix}`, { force: true })
}

process.env.PORT = process.env.E2E_PORT || '8788'
process.env.HOST = '127.0.0.1'
process.env.DB_PATH = dbBase

await import('../server/index.js')
