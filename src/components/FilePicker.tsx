import { useState } from 'react';
import { FileText, RefreshCw, ChevronDown, Save } from 'lucide-react';

interface FileItem {
  name: string;
  displayName: string;
}

interface Props {
  files: FileItem[];
  current: string;
  onChange: (name: string) => void;
  onRefresh: () => void;
  onSave?: () => void;
  isRefreshing?: boolean;
  isSaving?: boolean;
}

export const FilePicker: React.FC<Props> = ({ files, current, onChange, onRefresh, onSave, isRefreshing = false, isSaving = false }) => {
  const [open, setOpen] = useState(false);
  const currentFile = files.find((f) => f.name === current);

  if (files.length === 0) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 text-sm rounded p-3 mb-4">
        ⚠️ 未在「简历撰写」文件夹找到 .md 简历文件
        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          className="ml-3 inline-flex items-center text-xs text-blue-600 hover:text-blue-800 disabled:opacity-50"
        >
          <RefreshCw size={12} className={`mr-1 ${isRefreshing ? 'animate-spin' : ''}`} />
          刷新
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white p-4 rounded-lg shadow-sm mb-4">
      <div className="flex items-center justify-between mb-2 gap-2">
        <label className="block text-sm font-medium text-gray-700">当前简历文件</label>
        <div className="flex items-center gap-3">
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="flex items-center text-xs text-gray-500 hover:text-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
            title="重新读取简历文件夹（编辑了 .md 后点此）"
          >
            <RefreshCw size={12} className={`mr-1 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing ? '刷新中...' : '刷新'}
          </button>
        </div>
      </div>

      {/* 「更新到源文件」按钮 - 醒目蓝色，放顶部 */}
      <button
        onClick={onSave}
        disabled={!current || isSaving}
        className="w-full flex items-center justify-center bg-blue-600 text-white text-sm font-medium px-3 py-2 rounded hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors mb-3"
        title="把当前编辑的内容写回 Obsidian 的源 .md 文件"
      >
        <Save size={14} className={`mr-2 ${isSaving ? 'animate-pulse' : ''}`} />
        {isSaving ? '正在同步到 Obsidian...' : (current ? `更新到源文件：${current}` : '请先选择简历文件')}
      </button>
      <div className="relative">
        <button
          onClick={() => setOpen(!open)}
          className="w-full flex items-center justify-between border border-gray-300 rounded px-3 py-2 text-sm hover:border-gray-400 bg-white"
        >
          <span className="flex items-center truncate">
            <FileText size={14} className="mr-2 text-gray-500 flex-shrink-0" />
            <span className="truncate">{currentFile?.displayName || '请选择简历'}</span>
          </span>
          <ChevronDown size={14} className={`text-gray-500 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
        {open && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setOpen(false)}></div>
            <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-gray-200 rounded shadow-lg max-h-60 overflow-y-auto">
              {files.map((f) => (
                <button
                  key={f.name}
                  onClick={() => {
                    onChange(f.name);
                    setOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-100 flex items-center ${
                    f.name === current ? 'bg-blue-50 text-blue-700' : 'text-gray-700'
                  }`}
                >
                  <FileText size={14} className="mr-2 flex-shrink-0" />
                  <span className="truncate">{f.displayName}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <p className="mt-2 text-xs text-gray-400">
        共 {files.length} 个文件 · 修改 .md 后点击「刷新」即可更新
      </p>
    </div>
  );
};