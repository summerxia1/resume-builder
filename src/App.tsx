import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useReactToPrint } from 'react-to-print';
import { Download, AlertCircle, Wand2, RotateCcw } from 'lucide-react';
// @ts-ignore - 虚拟模块，由 vite.config.ts 注入
import { resumeFiles } from 'virtual:resumes';
import { mockResumeData } from './mockData';
import { createResumeFile, type ResumeFile } from './markdownParser';
import { serializeResumeToMarkdown } from './markdownSerializer';
import { ResumeForm } from './components/ResumeForm';
import { ResumePreview } from './components/ResumePreview';
import { FilePicker } from './components/FilePicker';

function App() {
  const [files, setFiles] = useState<ResumeFile[]>([]);
  const [currentFileName, setCurrentFileName] = useState<string>('');
  const [data, setData] = useState(mockResumeData);
  const [isOverflow, setIsOverflow] = useState(false);
  const [compactLevel, setCompactLevel] = useState(0);
  const [isCompacting, setIsCompacting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  // 初始化加载简历文件（用虚拟模块，启动快）
  const loadFiles = useCallback(() => {
    const parsed = (resumeFiles as { name: string; content: string }[]).map((f) =>
      createResumeFile(f.name, f.content)
    );
    setFiles(parsed);
    if (parsed.length > 0 && !currentFileName) {
      setCurrentFileName(parsed[0].name);
      setData(parsed[0].data);
    } else if (currentFileName) {
      const cur = parsed.find((f) => f.name === currentFileName);
      if (cur) setData(cur.data);
    }
  }, [currentFileName]);

  useEffect(() => {
    loadFiles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** 手动刷新：实时从磁盘读取（绕过虚拟模块缓存） */
  const handleRefresh = useCallback(async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      const res = await fetch(`/api/resumes?t=${Date.now()}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { files: { name: string; content: string }[]; timestamp: number };
      const parsed = json.files.map((f) => createResumeFile(f.name, f.content));
      setFiles(parsed);
      // 保留当前选择，并刷新数据
      if (currentFileName) {
        const cur = parsed.find((f) => f.name === currentFileName);
        if (cur) {
          setData(cur.data);
        } else if (parsed.length > 0) {
          // 当前文件不存在了，切换到第一个
          setCurrentFileName(parsed[0].name);
          setData(parsed[0].data);
        }
      } else if (parsed.length > 0) {
        setCurrentFileName(parsed[0].name);
        setData(parsed[0].data);
      }
    } catch (err) {
      console.error('[refresh] 读取简历失败:', err);
      alert('刷新失败：' + String(err));
    } finally {
      setIsRefreshing(false);
    }
  }, [currentFileName, isRefreshing]);

  /** 「更新到源文件」：把当前表单数据序列化后写回 Obsidian 的 .md 文件 */
  const handleSave = useCallback(async () => {
    if (!currentFileName) {
      alert('请先在文件选择器中选择一个简历文件');
      return;
    }
    if (isSaving) return;
    const ok = confirm(
      `确认将当前编辑的内容覆盖到源文件「${currentFileName}」？\n\n` +
      `此操作会修改 Obsidian 中的源 .md 文件，刷新页面后仍可恢复。`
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
      console.log('[save] 写入成功', json);
      alert(`✅ 已同步到源文件「${currentFileName}」\n大小：${json.size} 字符`);
    } catch (err) {
      console.error('[save] 失败:', err);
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
      setData(f.data);
      setCompactLevel(0); // 切换文件时重置压缩等级
    }
  };

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `${data.name}-简历`,
  });

  // 检测是否溢出 A4
  useEffect(() => {
    const checkOverflow = () => {
      if (printRef.current) {
        const height = printRef.current.scrollHeight;
        setIsOverflow(height > 1123);
      }
    };
    checkOverflow();
    setTimeout(checkOverflow, 150);
  }, [data, compactLevel]);

  // 「智能一页」自动压缩
  const handleSmartFit = useCallback(async () => {
    if (isCompacting || !printRef.current) return;
    setIsCompacting(true);
    try {
      let level = 0;
      // 最多尝试 4 级压缩
      for (let i = 0; i < 5; i++) {
        setCompactLevel(i);
        // 等待浏览器重排
        await new Promise((r) => setTimeout(r, 120));
        if (!printRef.current) break;
        const height = printRef.current.scrollHeight;
        if (height <= 1123) {
          level = i;
          break;
        }
        if (i === 4) {
          level = 4; // 已经是最大压缩级别
        }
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
          onRefresh={handleRefresh}
          onSave={handleSave}
          isRefreshing={isRefreshing}
          isSaving={isSaving}
        />

        <ResumeForm data={data} onChange={setData} />
      </div>

      {/* 右侧预览 */}
      <div className="w-1/2 h-full flex flex-col no-print flex-shrink-0">
        <div className="bg-white border-b border-gray-200 px-6 py-3 flex justify-between items-center shadow-sm z-10">
          <div className="text-sm text-gray-500 flex items-center">
            实时预览 (A4 比例)
            {compactLevel > 0 && (
              <span className="ml-3 text-blue-600 font-medium">智能压缩 Lv.{compactLevel}</span>
            )}
            {isOverflow && (
              <span className="ml-3 text-red-500 font-medium">⚠️ 超出 1 页</span>
            )}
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
            {/* 溢出辅助线 */}
            <div
              className="absolute left-[-20px] right-[-20px] border-t-2 border-dashed border-red-500 pointer-events-none z-20 flex justify-end"
              style={{ top: '1122.5px', opacity: isOverflow ? 1 : 0 }}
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