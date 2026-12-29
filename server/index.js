import { createApp } from './app.js'

const port = Number(process.env.PORT || 8787)
const host = process.env.HOST || '127.0.0.1'
const { app, close } = createApp()

const server = app.listen(port, host, () => {
  console.log(`[ai-atlas] API + static server: http://${host}:${port}`)
})

function shutdown() {
  server.close(() => {
    close()
    process.exit(0)
  })
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
