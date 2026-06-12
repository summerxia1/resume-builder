# 简历排版工具 (Resume Builder)

一个左右分栏的一页纸简历排版工具，左侧编辑、右侧 A4 纸比例实时预览，支持原生 PDF 导出。

## 功能特性

- **左右分栏布局**：左侧结构化数据输入，右侧 A4 纸比例实时预览
- **A4 严格分页**：210mm × 297mm 物理比例，溢出自动红色提示
- **证件照上传**：右侧右上角可显示证件照缩略图
- **原生 PDF 导出**：使用 `@media print` 生成 ATS 友好的可复制文本 PDF（不是图片）
- **极简商务风**：1px 细分割线、深黑主标题、左右两端对齐

## 技术栈

- React 19 + Vite 8
- TypeScript
- Tailwind CSS 3
- `react-to-print`（PDF 导出）

## 项目结构

```
resume-builder/
├── src/
│   ├── components/
│   │   ├── ResumeForm.tsx       # 左侧表单
│   │   └── ResumePreview.tsx    # 右侧 A4 预览
│   ├── mockData.ts              # 初始示例数据
│   ├── types.ts                 # 数据结构定义
│   ├── App.tsx                  # 主应用
│   ├── main.tsx                 # 入口
│   └── index.css                # 全局样式 + 打印样式
├── index.html
├── tailwind.config.js
├── postcss.config.js
└── vite.config.ts
```

## 本地开发

```bash
npm install
npm run dev
```

打开 http://localhost:5173 即可使用。

## 构建生产版本

```bash
npm run build
```

## 导出 PDF 操作

1. 编辑好简历内容
2. 点击右上角"下载 PDF"按钮
3. 浏览器弹出打印对话框，选择"另存为 PDF"
4. 导出的 PDF 文字可复制、检索，ATS 友好
