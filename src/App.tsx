import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useReactToPrint } from 'react-to-print';
import { Download, AlertCircle, Wand2, RotateCcw, Undo2, Redo2 } from 'lucide-react';
// 虚拟模块，类型在 src/vite-env.d.ts 中声明；运行时由 vite.config.ts 注入
// （仅本地 dev 可用，妙搭等静态部署下 import.meta 仍能解析但返回空数组）
import { resumeFiles as initialResumeFiles } from 'virtual:resumes';
import { mockResumeData } from './mockData';
import { createResumeFile, type ResumeFile } from './markdownParser';
import type { ResumeData } from './types';
import { serializeResumeToMarkdown } from './markdownSerializer';
import { ResumeForm } from './components/ResumeForm';
import { ResumePreview, MAX_COMPACT_LEVEL } from './components/ResumePreview';
import { FilePicker } from './components/FilePicker';

// A4 在 96dpi 下的实际像素高度：297mm × 96dpi / 25.4mm/inch ≈ 1122.52px
// 预览用 1122.5 作边界红线的视觉指示。
// 智能一页用更保守的 1110px 作"已放下"的判定，给打印时的字体度量/边距差留约 3mm 安全余量。
const A4_HEIGHT_PX = 1122.5;
const A4_FIT_THRESHOLD = 1110;

// 撤回/重做：历史栈最大保留步数
const MAX_HISTORY = 50;

// 检测是否在本地 dev 环境（有后端 API）；如果是部署到妙搭等静态环境就没有 API
const HAS_LOCAL_API = (() => {
  try {
    return typeof initialResumeFiles !== 'undefined' && Array.isArray(initialResumeFiles);
  } catch {
    return false;
  }
})();

// 照片（base64 dataURL）按文件名存到 localStorage，避免刷新后丢失
// 选 localStorage 而非写进 .md：1) .md 文本里塞 base64 会非常臃肿；
// 2) 妙搭部署/上传文件场景下 .md 不会被回写，只有 localStorage 能跨刷新存活。
const AVATAR_STORAGE_KEY = 'resume-builder:avatars';

function getStoredAvatar(fileName: string): string {
  if (!fileName) return '';
  try {
    const raw = localStorage.getItem(AVATAR_STORAGE_KEY);
    if (!raw) return '';
    const map = JSON.parse(raw) as Record<string, string>;
    return map[fileName] || '';
  } catch {
    return '';
  }
}

function setStoredAvatar(fileName: string, avatar: string) {
  if (!fileName) return;
  try {
    const raw = localStorage.getItem(AVATAR_STORAGE_KEY);
    const map: Record<string, string> = raw ? JSON.parse(raw) : {};
    if (avatar) {
      map[fileName] = avatar;
    } else {
      delete map[fileName];
    }
    localStorage.setItem(AVATAR_STORAGE_KEY, JSON.stringify(map));
  } catch (err) {
    console.warn('[avatar] 持久化到 localStorage 失败:', err);
  }
}

function withStoredAvatar(fileName: string, d: ResumeData): ResumeData {
  const stored = getStoredAvatar(fileName);
  if (stored && d.avatar !== stored) {
    return { ...d, avatar: stored };
  }
  return d;
}

function App() {
  const [files, setFiles] = useState<ResumeFile[]>(() => {
    if (HAS_LOCAL_API) {
      return (initialResumeFiles as { name: string; content: string }[]).map((f) =>
        createResumeFile(f.name, f.content)
      );
    }
    return [];
  });
  const [currentFileName, setCurrentFileName] = useState<string>(() => {
    if (HAS_LOCAL_API && Array.isArray(initialResumeFiles) && initialResumeFiles.length > 0) {
      return initialResumeFiles[0].name;
    }
    return '';
  });
  const [data, setData] = useState(() => {
    if (HAS_LOCAL_API && Array.isArray(initialResumeFiles) && initialResumeFiles.length > 0) {
      const first = initialResumeFiles[0];
      return withStoredAvatar(first.name, createResumeFile(first.name, first.content).data);
    }
    return mockResumeData;
  });
  const [isOverflow, setIsOverflow] = useState(false);
  const [compactLevel, setCompactLevel] = useState(0);
  const [isCompacting, setIsCompacting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  // 撤回/重做：历史栈
  const dataRef = useRef<ResumeData>(data);
  const historyRef = useRef<ResumeData[]>([]);
  const futureRef = useRef<ResumeData[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  // 渲染结束后把最新 data 同步到 ref，便于 updateData 读取上一个状态
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  /** 清空历史栈（切换/上传/刷新简历时调用） */
  const resetHistory = useCallback(() => {
    historyRef.current = [];
    futureRef.current = [];
    setCanUndo(false);
    setCanRedo(false);
  }, []);

  /** 通过表单改动更新数据：自动写入历史栈 */
  const updateData = useCallback((next: ResumeData) => {
    historyRef.current.push(dataRef.current);
    if (historyRef.current.length > MAX_HISTORY) {
      historyRef.current.shift();
    }
    futureRef.current = [];
    dataRef.current = next;
    setData(next);
    setCanUndo(true);
    setCanRedo(false);
  }, []);

  const undo = useCallback(() => {
    if (historyRef.current.length === 0) return;
    const prev = historyRef.current.pop()!;
    futureRef.current.push(dataRef.current);
    dataRef.current = prev;
    setData(prev);
    setCanUndo(historyRef.current.length > 0);
    setCanRedo(true);
  }, []);

  const redo = useCallback(() => {
    if (futureRef.current.length === 0) return;
    const next = futureRef.current.pop()!;
    historyRef.current.push(dataRef.current);
    dataRef.current = next;
    setData(next);
    setCanUndo(true);
    setCanRedo(futureRef.current.length > 0);
  }, []);

  /** 手动刷新：从 /api/resumes 实时读盘 */
  const handleRefresh = useCallback(async () => {
    if (!HAS_LOCAL_API || isRefreshing) return;
    setIsRefreshing(true);
    try {
      const res = await fetch(`/api/resumes?t=${Date.now()}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { files: { name: string; content: string }[]; timestamp: number };
      const parsed = json.files.map((f) => createResumeFile(f.name, f.content));
      setFiles(parsed);
      if (currentFileName) {
        const cur = parsed.find((f) => f.name === currentFileName);
        if (cur) {
          const merged = withStoredAvatar(cur.name, cur.data);
          setData(merged);
          dataRef.current = merged;
          resetHistory();
        } else if (parsed.length > 0) {
          setCurrentFileName(parsed[0].name);
          const merged = withStoredAvatar(parsed[0].name, parsed[0].data);
          setData(merged);
          dataRef.current = merged;
          resetHistory();
        }
      } else if (parsed.length > 0) {
        setCurrentFileName(parsed[0].name);
        const merged = withStoredAvatar(parsed[0].name, parsed[0].data);
        setData(merged);
        dataRef.current = merged;
        resetHistory();
      }
    } catch (err) {
      console.error('[refresh] 读取简历失败:', err);
      alert('刷新失败：' + String(err));
    } finally {
      setIsRefreshing(false);
    }
  }, [currentFileName, isRefreshing, resetHistory]);

  /** 处理本地 .md 文件上传（用于妙搭部署后的纯前端场景） */
  const handleUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result as string;
      const resumeFile = createResumeFile(file.name, content);
      // 替换或新增到列表
      setFiles((prev) => {
        const idx = prev.findIndex((f) => f.name === file.name);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = resumeFile;
          return next;
        }
        return [...prev, resumeFile];
      });
      setCurrentFileName(file.name);
      const merged = withStoredAvatar(file.name, resumeFile.data);
      setData(merged);
      dataRef.current = merged;
      resetHistory();
    };
    reader.readAsText(file, 'utf-8');
  }, [resetHistory]);

  /** 「更新到源文件」：写回 Obsidian 的 .md 文件 */
  const handleSave = useCallback(async () => {
    if (!HAS_LOCAL_API) {
      // 妙搭部署环境下，改为下载 .md 文件
      const content = serializeResumeToMarkdown(data);
      const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = currentFileName || 'resume.md';
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    if (!currentFileName) {
      alert('请先在文件选择器中选择一个简历文件');
      return;
    }
    if (isSaving) return;
    const ok = confirm(
      `确认将当前编辑的内容覆盖到源文件「${currentFileName}」？\n\n` +
      `此操作会修改 Obsidian 中的源 .md 文件。`
    );
    if (!ok) return;

    setIsSaving(true);
    try {
      const content = serializeResumeToMarkdown(data);
      const res = await fetch('/api/resumes/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: currentFileName, content }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      const json = (await res.json()) as { ok: boolean; name: string; size: number };
      alert(`✅ 已同步到源文件「${currentFileName}」\n大小：${json.size} 字符`);
    } catch (err) {
      alert('❌ 保存失败：' + String(err));
    } finally {
      setIsSaving(false);
    }
  }, [currentFileName, data, isSaving]);

  const fileItems = useMemo(
    () => files.map((f) => ({ name: f.name, displayName: f.displayName })),
    [files]
  );

  const handleFileChange = (name: string) => {
    setCurrentFileName(name);
    const f = files.find((x) => x.name === name);
    if (f) {
      const merged = withStoredAvatar(f.name, f.data);
      setData(merged);
      dataRef.current = merged;
      setCompactLevel(0);
      resetHistory();
    }
  };

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `${data.name}-简历`,
  });

  // 溢出检测
  useEffect(() => {
    const checkOverflow = () => {
      if (printRef.current) {
        const height = printRef.current.scrollHeight;
        setIsOverflow(height > A4_FIT_THRESHOLD);
      }
    };
    checkOverflow();
    setTimeout(checkOverflow, 150);
  }, [data, compactLevel]);

  // 键盘快捷键：Ctrl/⌘+Z 撤回、Ctrl/⌘+Shift+Z / Ctrl/⌘+Y 重做
  // 在输入框/文本域内让浏览器原生撤回工作，外层才触发全局撤回
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const isMod = e.metaKey || e.ctrlKey;
      if (!isMod) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const editable = target?.isContentEditable || tag === 'input' || tag === 'textarea';
      if (editable) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [undo, redo]);

  // 把照片按当前文件名持久化到 localStorage，刷新后能自动恢复
  useEffect(() => {
    if (currentFileName) {
      setStoredAvatar(currentFileName, data.avatar || '');
    }
  }, [data.avatar, currentFileName]);

  // 智能一页
  const handleSmartFit = useCallback(async () => {
    if (isCompacting || !printRef.current) return;
    setIsCompacting(true);
    try {
      let level = 0;
      let lastHeight = 0;
      // 从 0 一路试到 MAX_COMPACT_LEVEL（包含），用第一次满足阈值的档位
      for (let i = 0; i <= MAX_COMPACT_LEVEL; i++) {
        setCompactLevel(i);
        await new Promise((r) => setTimeout(r, 120));
        if (!printRef.current) break;
        const height = printRef.current.scrollHeight;
        lastHeight = height;
        if (height <= A4_FIT_THRESHOLD) {
          level = i;
          break;
        }
      }
      // 走完所有档位仍超过阈值 → 强制停在最高档，警告用户该精简内容了
      if (level === 0 && lastHeight > A4_FIT_THRESHOLD) {
        level = MAX_COMPACT_LEVEL;
        console.warn(
          `[smart-fit] 已用最紧排版 Lv.${MAX_COMPACT_LEVEL}，` +
          `仍超出 A4 ${(lastHeight - A4_HEIGHT_PX).toFixed(0)}px，建议精简内容`
        );
      }
      setCompactLevel(level);
    } finally {
      setIsCompacting(false);
    }
  }, [isCompacting]);

  const handleResetCompact = () => setCompactLevel(0);

  return (
    <div className="flex h-screen w-screen bg-gray-100 overflow-hidden font-sans">
      {/* 左侧表单 */}
      <div className="w-1/2 h-full overflow-y-auto border-r border-gray-300 p-6 no-print flex-shrink-0">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold text-gray-800">简历编辑器</h1>
          {isOverflow && (
            <div className="flex items-center text-red-600 bg-red-50 px-3 py-1 rounded-full text-sm font-medium border border-red-200">
              <AlertCircle size={16} className="mr-1" />
              内容已超出单页 A4
            </div>
          )}
        </div>

        <FilePicker
          files={fileItems}
          current={currentFileName}
          onChange={handleFileChange}
          onRefresh={HAS_LOCAL_API ? handleRefresh : undefined}
          onSave={handleSave}
          onUpload={handleUpload}
          isRefreshing={isRefreshing}
          isSaving={isSaving}
        />

        <ResumeForm data={data} onChange={updateData} />

        <div className="sticky bottom-0 left-0 right-0 pt-4 pb-2 bg-gray-100 space-y-2">
          <div className="flex gap-2">
            <button
              onClick={undo}
              disabled={!canUndo}
              className="flex-1 flex items-center justify-center bg-white border border-gray-300 text-gray-700 px-3 py-2 rounded-md hover:bg-gray-50 transition-colors shadow-sm text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed"
              title="撤回 (Ctrl/⌘ + Z)"
            >
              <Undo2 size={14} className="mr-1" />
              撤回
            </button>
            <button
              onClick={redo}
              disabled={!canRedo}
              className="flex-1 flex items-center justify-center bg-white border border-gray-300 text-gray-700 px-3 py-2 rounded-md hover:bg-gray-50 transition-colors shadow-sm text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed"
              title="重做 (Ctrl/⌘ + Shift + Z)"
            >
              <Redo2 size={14} className="mr-1" />
              重做
            </button>
          </div>
          <button
            onClick={handleSmartFit}
            disabled={isCompacting}
            className="w-full flex items-center justify-center bg-blue-600 text-white px-4 py-3 rounded-md hover:bg-blue-700 transition-colors shadow-sm text-sm font-medium disabled:opacity-50"
            title="按左侧栏最新内容自动调整排版"
          >
            <Wand2 size={16} className="mr-2" />
            {isCompacting ? '正在排版...' : '立即排版'}
          </button>
        </div>
      </div>

      {/* 右侧预览 */}
      <div className="w-1/2 h-full flex flex-col no-print flex-shrink-0">
        <div className="bg-white border-b border-gray-200 px-6 py-3 flex justify-between items-center shadow-sm z-10">
          <div className="text-sm text-gray-500 flex items-center">
            实时预览 (A4 比例)
            {compactLevel > 0 && (
              <span className="ml-3 text-blue-600 font-medium">智能压缩 Lv.{compactLevel}</span>
            )}
            {isOverflow && <span className="ml-3 text-red-500 font-medium">⚠️ 超出 1 页</span>}
          </div>
          <div className="flex items-center gap-2">
            {compactLevel > 0 && (
              <button
                onClick={handleResetCompact}
                className="flex items-center bg-gray-100 text-gray-700 px-3 py-2 rounded hover:bg-gray-200 transition-colors text-sm"
                title="恢复原始排版"
              >
                <RotateCcw size={14} className="mr-1" />
                还原
              </button>
            )}
            <button
              onClick={handleSmartFit}
              disabled={isCompacting}
              className="flex items-center bg-blue-600 text-white px-3 py-2 rounded hover:bg-blue-700 transition-colors shadow-sm text-sm disabled:opacity-50"
              title="自动调整字号和行距，让内容刚好一页"
            >
              <Wand2 size={14} className="mr-1" />
              {isCompacting ? '压缩中...' : '智能一页'}
            </button>
            <button
              onClick={() => handlePrint()}
              className="flex items-center bg-black text-white px-3 py-2 rounded hover:bg-gray-800 transition-colors shadow-sm text-sm"
            >
              <Download size={14} className="mr-1" />
              下载 PDF
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto bg-gray-200 p-8 flex justify-center">
          <div className="relative">
            <div
              className="absolute left-[-20px] right-[-20px] border-t-2 border-dashed border-red-500 pointer-events-none z-20 flex justify-end"
              style={{ top: `${A4_HEIGHT_PX}px`, opacity: isOverflow ? 1 : 0 }}
            >
              <span className="bg-red-500 text-white text-xs px-2 py-1 mt-1 rounded shadow-sm">
                A4 纸底边界限
              </span>
            </div>

            <div className="shadow-2xl bg-white relative">
              <ResumePreview data={data} ref={printRef} compactLevel={compactLevel} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;