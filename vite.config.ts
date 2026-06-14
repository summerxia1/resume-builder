import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'

// 「简历撰写」目录（绝对路径）
const RESUME_DIR = '/Users/xiaxue/Nutstore Files/obsidian/简历相关/简历撰写'

// 自定义 Vite 插件：在每次请求时读取简历目录下的 .md 文件内容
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
      // 实时读取磁盘（用户修改文件后，浏览器刷新即可看到最新内容）
      let files: { name: string; content: string }[] = []
      try {
        if (fs.existsSync(RESUME_DIR)) {
          files = fs
            .readdirSync(RESUME_DIR)
            .filter((f) => f.endsWith('.md'))
            .map((f) => ({
              name: f,
              content: fs.readFileSync(path.join(RESUME_DIR, f), 'utf-8'),
            }))
        }
      } catch (err) {
        console.error('[virtual-resumes] 读取简历目录失败:', err)
      }
      return `export const resumeFiles = ${JSON.stringify(files)};`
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
    // 监听简历目录的变更
    watch: {
      ignored: ['**/.git/**', '**/node_modules/**'],
    },
  },
})