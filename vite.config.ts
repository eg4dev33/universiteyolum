import account from './api/account.mjs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import type { PreviewServer, ViteDevServer } from 'vite'
import handlePrograms from './api/yok-programs.mjs'

function attachProgramApi(server: ViteDevServer | PreviewServer) {
  server.middlewares.use('/api/account', account)
  server.middlewares.use('/api/yok-programs', (req, res, next) => {
    const response = {
      setHeader: res.setHeader.bind(res),
      status(code: number) {
        res.statusCode = code
        return this
      },
      json(body: unknown) {
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        res.end(JSON.stringify(body))
      },
    }
    handlePrograms(req, response).catch(next)
  })
}

export default defineConfig({
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.private/**', '**/*.sqlite*'] } },
  plugins: [react(), {
    name: 'local-yok-programs',
    configureServer: attachProgramApi,
    configurePreviewServer: attachProgramApi,
  }],
})

