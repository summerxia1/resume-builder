import { useState, useRef, useEffect } from 'react';
import { useReactToPrint } from 'react-to-print';
import { Download, AlertCircle } from 'lucide-react';
import { mockResumeData } from './mockData';
import { ResumeForm } from './components/ResumeForm';
import { ResumePreview } from './components/ResumePreview';

function App() {
  const [data, setData] = useState(mockResumeData);
  const [isOverflow, setIsOverflow] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `${data.name}-简历`,
  });

  // 检测是否溢出 A4 (1122.5px 对应 297mm 在 96 DPI 下的近似值)
  useEffect(() => {
    const checkOverflow = () => {
      if (printRef.current) {
        // A4 的高度大约是 1122.5 px，留一点点余量 1123
        const height = printRef.current.scrollHeight;
        if (height > 1123) {
          setIsOverflow(true);
        } else {
          setIsOverflow(false);
        }
      }
    };
    
    checkOverflow();
    // 监听内容变化后的尺寸变化
    setTimeout(checkOverflow, 100);
  }, [data]);

  return (
    <div className="flex h-screen w-screen bg-gray-100 overflow-hidden font-sans">
      {/* 左侧表单 */}
      <div className="w-1/2 h-full overflow-y-auto border-r border-gray-300 p-6 no-print flex-shrink-0">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800">简历编辑器</h1>
          {isOverflow && (
            <div className="flex items-center text-red-600 bg-red-50 px-3 py-1 rounded-full text-sm font-medium border border-red-200">
              <AlertCircle size={16} className="mr-1" />
              内容已超出单页 A4
            </div>
          )}
        </div>
        <ResumeForm data={data} onChange={setData} />
      </div>

      {/* 右侧预览 */}
      <div className="w-1/2 h-full flex flex-col no-print flex-shrink-0">
        <div className="bg-white border-b border-gray-200 px-6 py-3 flex justify-between items-center shadow-sm z-10">
          <div className="text-sm text-gray-500 flex items-center">
            实时预览 (A4 比例)
            {isOverflow && <span className="ml-4 text-red-500 font-medium">⚠️ 简历已超出 1 页纸，打印时会分页</span>}
          </div>
          <button
            onClick={() => handlePrint()}
            className="flex items-center bg-black text-white px-4 py-2 rounded hover:bg-gray-800 transition-colors shadow-sm text-sm"
          >
            <Download size={16} className="mr-2" />
            下载 PDF
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto bg-gray-200 p-8 flex justify-center">
          <div className="relative">
            {/* 溢出辅助线 (视觉提示) */}
            <div 
              className="absolute left-[-20px] right-[-20px] border-t-2 border-dashed border-red-500 pointer-events-none z-20 flex justify-end"
              style={{ top: '1122.5px', opacity: isOverflow ? 1 : 0 }}
            >
               <span className="bg-red-500 text-white text-xs px-2 py-1 mt-1 rounded shadow-sm">
                 A4 纸底边界限
               </span>
            </div>
            
            <div className="shadow-2xl bg-white relative">
               <ResumePreview data={data} ref={printRef} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;