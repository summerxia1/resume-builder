import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'

// 「简历撰写」目录（绝对路径）
const RESUME_DIR = '/Users/xiaxue/Nutstore Files/obsidian/简历相关/简历撰写'

/** 读取简历目录下的所有 .md 文件（每次调用都重新读盘） */
function readResumeFiles(): { name: string; content: string; mtime: number }[] {
  try {
    if (!fs.existsSync(RESUME_DIR)) return []
    return fs
      .readdirSync(RESUME_DIR)
      .filter((f) => f.endsWith('.md'))
      .map((f) => {
        const fullPath = path.join(RESUME_DIR, f)
        const stat = fs.statSync(fullPath)
        return {
          name: f,
          content: fs.readFileSync(fullPath, 'utf-8'),
          mtime: stat.mtimeMs,
        }
      })
  } catch (err) {
    console.error('[virtual-resumes] 读取简历目录失败:', err)
    return []
  }
}

// 自定义 Vite 插件：启动时读取简历文件 + 提供刷新端点
function virtualResumeModule() {
  const virtualId = 'virtual:resumes'
  const resolvedId = '\0' + virtualId

  return {
    name: 'virtual-resumes',
    resolveId(id: string) {
      if (id === virtualId) return resolvedId
    },
    load(id: string) {
      if (id !== resolvedId) return
      const files = readResumeFiles().map(({ name, content }) => ({ name, content }))
      return `export const resumeFiles = ${JSON.stringify(files)};`
    },
    configureServer(server: any) {
      // 监听简历目录的文件变更（用于将来支持 HMR）
      server.watcher.add(RESUME_DIR)

      // 提供一个 REST 端点用于「刷新」按钮 - 每次请求都实时读盘
      server.middlewares.use('/api/resumes', (req: any, res: any, next: any) => {
        if (req.method !== 'GET') return next()
        try {
          const files = readResumeFiles()
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate')
          res.setHeader('Access-Control-Allow-Origin', '*')
          res.end(JSON.stringify({ files, timestamp: Date.now() }))
        } catch (err) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: String(err) }))
        }
      })

      // 提供一个 REST 端点用于「更新到源文件」按钮 - 写入 .md 文件到磁盘
      server.middlewares.use('/api/resumes/save', (req: any, res: any, next: any) => {
        if (req.method !== 'POST') return next()
        let body = ''
        req.on('data', (chunk: any) => {
          body += chunk
          // 防御：限制 body 大小（1MB）
          if (body.length > 1024 * 1024) {
            res.statusCode = 413
            res.end(JSON.stringify({ error: 'Payload too large' }))
            req.destroy()
          }
        })
        req.on('end', () => {
          try {
            const payload = JSON.parse(body) as { name?: string; content?: string }
            if (!payload.name || typeof payload.content !== 'string') {
              res.statusCode = 400
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: '缺少 name 或 content 字段' }))
              return
            }
            // 防止路径遍历攻击：只允许 .md 文件，且必须在 RESUME_DIR 内
            if (!/^[\w\u4e00-\u9fa5\-\s\.\(\)（）]+\.md$/.test(payload.name)) {
              res.statusCode = 400
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: '文件名不合法' }))
              return
            }
            const filePath = path.join(RESUME_DIR, payload.name)
            const resolvedPath = path.resolve(filePath)
            if (!resolvedPath.startsWith(path.resolve(RESUME_DIR) + path.sep) && resolvedPath !== path.resolve(RESUME_DIR)) {
              res.statusCode = 403
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: '禁止访问该路径' }))
              return
            }
            // 写盘前自动备份到 *.md.bak；写失败时回滚
            // 防止序列化器 bug / 误操作 / 磁盘满 等场景永久破坏源文件
            let backup: string | null = null
            if (fs.existsSync(resolvedPath)) {
              backup = resolvedPath + '.bak'
              fs.copyFileSync(resolvedPath, backup)
            }
            try {
              fs.writeFileSync(resolvedPath, payload.content, 'utf-8')
            } catch (writeErr) {
              if (backup && fs.existsSync(backup)) {
                try {
                  fs.copyFileSync(backup, resolvedPath)
                } catch {
                  /* 回滚也失败就让外层 catch 报 */
                }
              }
              throw writeErr
            }
            res.setHeader('Content-Type', 'application/json')
            res.setHeader('Access-Control-Allow-Origin', '*')
            res.end(JSON.stringify({ ok: true, name: payload.name, size: payload.content.length, backup }))
          } catch (err) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: String(err) }))
          }
        })
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), virtualResumeModule()],
  server: {
    fs: {
      // 允许 Vite 访问项目外的简历目录
      allow: [
        path.resolve(__dirname, '..', '..', '简历撰写'),
        path.resolve(__dirname),
      ],
    },
    watch: {
      ignored: ['**/.git/**', '**/node_modules/**'],
    },
  },
})