# 简历排版工具 (Resume Builder)

左右分栏的 A4 一页纸简历编辑器：左侧结构化表单，右侧严格 A4 比例实时预览，
原生 PDF 导出（不是图片扫描，ATS 友好），可直接写回 Obsidian 的 .md 源文件。

![预览示意](public/favicon.svg)

## 功能特性

### 编辑与预览
- **左右分栏布局**：左侧结构化数据输入，右侧 A4 纸比例实时预览
- **A4 严格分页**：210mm × 297mm 物理比例，溢出自动红色提示
- **撤回/重做**：Cmd/Ctrl + Z / Shift+Z，全局可触发
- **section 动态顺序**：markdown 里 `## ` 的出现顺序就是渲染顺序，不用手动拖

### 智能一页（自动压缩字号塞一页）
- 一键把多行简历压到 1 张 A4
- 7 档压缩（Lv.0 原版 → Lv.6 最紧），智能选择刚好放下又不至于太挤的档位
- 字体、行距、padding、段距、标题大小按档位联动调整
- 走完所有档位仍超阈值时控制台 warn（不会假装成功）

### 证件照
- 右上角可上传证件照缩略图
- base64 按简历文件名存到 `localStorage`，刷新不丢
- 不写进 .md：避免 .md 被 base64 撑爆，也兼容妙搭等不回写 .md 的部署

### 一键写回源文件
- 编辑后点「更新到源文件」直接覆盖 Obsidian 里的 .md
- 写盘前自动备份到 `*.md.bak`，写失败时回滚
- 路径白名单 + 文件名正则防路径遍历

### 排版规范
- **字号层级清晰**：姓名 > 板块标题（18px）> 职位名（14px）> 正文（13px）
- **标题到横线统一 2px**，所有 section 共用同一组规则
- **条目间距 = 行高 + 3px**（多行条目 24/20/18/16px，单行条目 8/6/6/4px）
- **模块间距 28/22/18/12px**，section 之间 25-30px 呼吸空间
- **跨平台字体栈**：Mac 苹方/Windows 微软雅黑/Linux 文泉驿，英文 Calibri/Helvetica
- 教育条目用浅灰 `·` 分隔（参照通用简历模板风格）

### PDF 导出
- 使用 `@media print` 生成可复制可检索的文本 PDF
- 浏览器原生打印对话框，「另存为 PDF」即可
- 文字可选中、可被 ATS 解析，不是图片

## 技术栈

- **React 19** + **Vite 8** + **TypeScript**
- **Tailwind CSS 3**
- [`react-to-print`](https://github.com/MatthewHerbst/react-to-print)（PDF 导出）
- 静态部署无后端（`virtual:resumes` 虚拟模块仅 dev 注入）

## 项目结构

```
resume-builder/
├── src/
│   ├── components/
│   │   ├── ResumeForm.tsx        # 左侧表单
│   │   ├── ResumePreview.tsx     # 右侧 A4 预览（含排版规范）
│   │   └── FilePicker.tsx        # 顶部文件选择 + 上传 .md
│   ├── App.tsx                   # 主应用（智能一页 / 持久化 / 撤回）
│   ├── markdownParser.ts         # .md → ResumeData
│   ├── markdownSerializer.ts     # ResumeData → .md
│   ├── mockData.ts               # 内置示例数据
│   ├── types.ts                  # 数据结构定义
│   ├── main.tsx                  # 入口
│   ├── index.css                 # 全局样式 + 打印样式
│   └── vite-env.d.ts             # virtual:resumes 类型声明
├── vite.config.ts                # Vite 配置 + /api/resumes 读写 .md 端点
├── test-parser.mjs               # 解析器单元测试
├── test-serialize.mjs            # 序列化 round-trip 测试
└── README.md
```

## 本地开发

```bash
npm install
npm run dev
```

打开 http://localhost:5173 即可使用。

dev 模式下 Vite 通过 `virtual:resumes` 虚拟模块从 `vite.config.ts` 里
配置的 `RESUME_DIR` 目录读取 .md 简历。修改简历后**手动点右上角"刷新"**，
即可实时读盘。

## 构建生产版本

```bash
npm run build
npm run preview
```

构建产物在 `dist/`，可直接丢到任何静态托管（Vercel / Netlify / GitHub Pages /
飞书妙搭）。**部署后只剩前端**，无"写回 .md"能力，所有编辑结果需手动复制。

## 工作流

### 从 Obsidian 写简历
1. 把 .md 简历放到 `vite.config.ts` 里 `RESUME_DIR` 指定的目录
2. `npm run dev` 启动，工具自动列出所有 .md
3. 左侧编辑，右侧实时预览
4. 点"智能一页"自动压到一页
5. 点"更新到源文件"写回 .md
6. 浏览器打印对话框 → 另存为 PDF → 投递

### 导入已有 .md
- 顶部"上传 .md"按钮，从本地选择文件直接编辑
- 适合没配置 `RESUME_DIR` 的场景

## 排版规范源码

排版规范集中在 [src/components/ResumePreview.tsx](src/components/ResumePreview.tsx) 的
`getCompactLayout(level)` 函数里，7 档压缩时所有数值集中调整：

- 智能一页的判断逻辑：[src/App.tsx](src/App.tsx) 的 `handleSmartFit`
- 字号 / 行高：[src/components/ResumePreview.tsx](src/components/ResumePreview.tsx) 顶部 `COMPACT_STYLES`
- A4 高度常量：`A4_HEIGHT_PX = 1122.5`（实际 A4），`A4_FIT_THRESHOLD = 1110`（智能一页判定）
- 字体栈：`RESUME_FONT_FAMILY`（Mac/Windows/Linux 跨平台一致）

## 测试

```bash
node test-parser.mjs        # 解析器单元测试
node test-serialize.mjs     # 序列化 round-trip 测试
```

`tsc -b --noEmit` 和 `eslint src` 都应保持 0 错误 0 警告。

## 安全

- **写盘前**自动备份到 `*.md.bak`，写失败时回滚
- 路径白名单：`RESUME_DIR` 子目录才能访问
- 文件名正则：`/^[\w\u4e00-\u9fa5\-\s\.\(\)（）]+\.md$/`
- 写盘 body 上限 1MB
- **请勿把 GitHub Personal Access Token 明文写入 remote URL**，本仓库
  remote 推荐用 `gh auth login` + `gh auth setup-git` 走 gh 凭据

## License

MIT
