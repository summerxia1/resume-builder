import React, { useRef, useState } from 'react';
import { GripVertical } from 'lucide-react';
import type { ResumeData, SectionType, SocialLink } from '../types';

interface Props {
  data: ResumeData;
  onChange: (data: ResumeData) => void;
}

const SECTION_TITLES: Record<SectionType, string> = {
  summary: '个人优势',
  experience: '工作经历',
  projects: '项目经历',
  education: '教育背景',
  skills: '技能',
};

const DEFAULT_ORDER: SectionType[] = ['summary', 'experience', 'projects', 'education', 'skills'];

let socialIdCounter = 0;
function genSocialId() {
  socialIdCounter += 1;
  return `social-${socialIdCounter}`;
}

function Label({ children }: { children: React.ReactNode }) {
  return <label className="block text-xs font-medium text-gray-500 mb-1">{children}</label>;
}

export const ResumeForm: React.FC<Props> = ({ data, onChange }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [draggedSection, setDraggedSection] = useState<SectionType | null>(null);
  const [dragOverSection, setDragOverSection] = useState<SectionType | null>(null);

  const handleChange = <K extends keyof ResumeData>(field: K, value: ResumeData[K]) => {
    onChange({ ...data, [field]: value });
  };

  const handleArrayChange = <K extends keyof ResumeData>(
    field: K,
    index: number,
    subField: string,
    value: string,
  ) => {
    const arr = data[field];
    if (!Array.isArray(arr)) return;
    // arr 的元素都是对象（experience/projects/education/skills/socialMedia），
    // 但 ResumeData[K] 在联合类型下还包含 string 和 SectionType[]，TS 没法静态推断。
    // 用 unknown 二次断言强制把元素类型收窄到 Record<string, unknown>，
    // 避免在调用方传错字段时静默通过。
    const newArray = (arr as unknown as Array<Record<string, unknown>>).map((item, i) =>
      i === index ? { ...item, [subField]: value } : item
    );
    handleChange(field, newArray as unknown as ResumeData[K]);
  };

  const handleSocialChange = (index: number, subField: keyof SocialLink, value: string) => {
    const next = [...data.socialMedia];
    next[index] = { ...next[index], [subField]: value };
    handleChange('socialMedia', next);
  };

  const addSocial = () => {
    handleChange('socialMedia', [...data.socialMedia, { id: genSocialId(), label: '', url: '' }]);
  };

  const removeSocial = (index: number) => {
    const next = data.socialMedia.filter((_, i) => i !== index);
    handleChange('socialMedia', next);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        // 直接走 onChange，避免任何闭包陷阱
        onChange({ ...data, avatar: reader.result });
      }
    };
    reader.onerror = () => {
      console.error('[photo] 读取文件失败:', reader.error);
      alert('读取图片失败：' + (reader.error?.message || '未知错误'));
    };
    reader.readAsDataURL(file);
    // 重置 input value，允许重复上传同一文件
    e.target.value = '';
  };

  // 计算当前完整顺序：先取 data.sectionOrder，缺失的补在末尾
  const order: SectionType[] =
    data.sectionOrder.length > 0 ? [...data.sectionOrder] : [...DEFAULT_ORDER];
  for (const s of DEFAULT_ORDER) {
    if (!order.includes(s)) order.push(s);
  }

  const handleDragStart = (type: SectionType) => (e: React.DragEvent<HTMLDivElement>) => {
    setDraggedSection(type);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (type: SectionType) => (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (draggedSection && draggedSection !== type) {
      setDragOverSection(type);
    }
  };

  const handleDragEnd = () => {
    setDraggedSection(null);
    setDragOverSection(null);
  };

  const handleDrop = (target: SectionType) => (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!draggedSection || draggedSection === target) {
      handleDragEnd();
      return;
    }
    const newOrder = [...order];
    const fromIdx = newOrder.indexOf(draggedSection);
    const toIdx = newOrder.indexOf(target);
    if (fromIdx < 0 || toIdx < 0) {
      handleDragEnd();
      return;
    }
    newOrder.splice(fromIdx, 1);
    newOrder.splice(toIdx, 0, draggedSection);
    handleChange('sectionOrder', newOrder);
    handleDragEnd();
  };

  // 渲染各 section 的内容
  const renderSummaryBody = () => (
    <textarea
      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2"
      rows={5}
      value={data.summary}
      onChange={e => handleChange('summary', e.target.value)}
    />
  );

  const renderExperienceBody = () => (
    <>
      {data.experience.map((exp, i) => (
        <div key={exp.id} className="mb-4 border border-gray-200 p-4 rounded bg-gray-50">
          <div className="grid grid-cols-3 gap-4 mb-2">
            <div>
              <Label>公司</Label>
              <input placeholder="公司" className="w-full border p-2 rounded" value={exp.company} onChange={e => handleArrayChange('experience', i, 'company', e.target.value)} />
            </div>
            <div>
              <Label>角色</Label>
              <input placeholder="角色" className="w-full border p-2 rounded" value={exp.role} onChange={e => handleArrayChange('experience', i, 'role', e.target.value)} />
            </div>
            <div>
              <Label>时间</Label>
              <input placeholder="时间" className="w-full border p-2 rounded" value={exp.time} onChange={e => handleArrayChange('experience', i, 'time', e.target.value)} />
            </div>
          </div>
          <Label>详情</Label>
          <textarea placeholder="详情" className="w-full border p-2 rounded" rows={4} value={exp.details} onChange={e => handleArrayChange('experience', i, 'details', e.target.value)} />
        </div>
      ))}
    </>
  );

  const renderProjectsBody = () => (
    <>
      {data.projects.map((proj, i) => (
        <div key={proj.id} className="mb-4 border border-gray-200 p-4 rounded bg-gray-50">
          <Label>项目名称</Label>
          <input placeholder="项目名称" className="w-full border p-2 rounded mb-2" value={proj.name} onChange={e => handleArrayChange('projects', i, 'name', e.target.value)} />
          <Label>详情</Label>
          <textarea placeholder="详情" className="w-full border p-2 rounded" rows={4} value={proj.details} onChange={e => handleArrayChange('projects', i, 'details', e.target.value)} />
        </div>
      ))}
    </>
  );

  const renderEducationBody = () => (
    <>
      {data.education.map((edu, i) => (
        <div key={edu.id} className="mb-4 border border-gray-200 p-4 rounded bg-gray-50">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>学校</Label>
              <input placeholder="学校" className="w-full border p-2 rounded" value={edu.school} onChange={e => handleArrayChange('education', i, 'school', e.target.value)} />
            </div>
            <div>
              <Label>专业</Label>
              <input placeholder="专业" className="w-full border p-2 rounded" value={edu.major} onChange={e => handleArrayChange('education', i, 'major', e.target.value)} />
            </div>
            <div>
              <Label>学历</Label>
              <input placeholder="学历" className="w-full border p-2 rounded" value={edu.degree} onChange={e => handleArrayChange('education', i, 'degree', e.target.value)} />
            </div>
            <div>
              <Label>时间</Label>
              <input placeholder="时间（如：2020.09-2023.06）" className="w-full border p-2 rounded" value={edu.time} onChange={e => handleArrayChange('education', i, 'time', e.target.value)} />
            </div>
          </div>
        </div>
      ))}
    </>
  );

  const renderSkillsBody = () => (
    <>
      {data.skills.map((skill, i) => (
        <div key={skill.id} className="mb-4 border border-gray-200 p-4 rounded bg-gray-50">
          <Label>类别</Label>
          <input placeholder="类别 (如：数据分析)" className="w-full border p-2 rounded mb-2" value={skill.category} onChange={e => handleArrayChange('skills', i, 'category', e.target.value)} />
          <Label>详情</Label>
          <input placeholder="详情" className="w-full border p-2 rounded" value={skill.details} onChange={e => handleArrayChange('skills', i, 'details', e.target.value)} />
        </div>
      ))}
    </>
  );

  const renderSectionBody = (type: SectionType): React.ReactNode => {
    switch (type) {
      case 'summary': return renderSummaryBody();
      case 'experience': return renderExperienceBody();
      case 'projects': return renderProjectsBody();
      case 'education': return renderEducationBody();
      case 'skills': return renderSkillsBody();
    }
  };

  // 渲染可拖拽的 section 卡片
  // 关键：只有「标题栏」才是 draggable，表单区域保持普通交互，
  // 否则 input/textarea 的点击会被卡片整体拖拽劫持。
  const renderDraggableSection = (type: SectionType) => {
    const isDragging = draggedSection === type;
    const isDragOver = dragOverSection === type && draggedSection && draggedSection !== type;
    return (
      <div
        key={type}
        onDragOver={handleDragOver(type)}
        onDrop={handleDrop(type)}
        className={`bg-white p-6 rounded-lg shadow-sm transition-all ${
          isDragging ? 'opacity-40' : ''
        } ${isDragOver ? 'ring-2 ring-blue-500' : ''}`}
      >
        <div
          draggable
          onDragStart={handleDragStart(type)}
          onDragEnd={handleDragEnd}
          className="flex items-center gap-2 mb-4 border-b pb-2 cursor-grab active:cursor-grabbing select-none hover:bg-gray-50 -mx-2 px-2 rounded"
          title="按住此标题栏拖拽以调整模块顺序"
        >
          <GripVertical size={18} className="text-gray-400 flex-shrink-0" />
          <h2 className="text-xl font-bold">{SECTION_TITLES[type]}</h2>
        </div>
        {renderSectionBody(type)}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* 基本信息（固定在最上方，不参与拖拽） */}
      <div className="bg-white p-6 rounded-lg shadow-sm">
        <h2 className="text-xl font-bold mb-4 border-b pb-2">基本信息</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>姓名</Label>
            <input type="text" className="w-full rounded-md border-gray-300 shadow-sm border p-2" value={data.name} onChange={e => handleChange('name', e.target.value)} />
          </div>
          <div>
            <Label>求职意向</Label>
            <input type="text" className="w-full rounded-md border-gray-300 shadow-sm border p-2" value={data.intent} onChange={e => handleChange('intent', e.target.value)} />
          </div>
          <div>
            <Label>年龄</Label>
            <input type="text" inputMode="numeric" placeholder="如：28" className="w-full rounded-md border-gray-300 shadow-sm border p-2" value={data.age} onChange={e => handleChange('age', e.target.value.replace(/\D/g, ''))} />
          </div>
          <div>
            <Label>电话</Label>
            <input type="text" className="w-full rounded-md border-gray-300 shadow-sm border p-2" value={data.phone} onChange={e => handleChange('phone', e.target.value)} />
          </div>
          <div>
            <Label>邮箱</Label>
            <input type="text" className="w-full rounded-md border-gray-300 shadow-sm border p-2" value={data.email} onChange={e => handleChange('email', e.target.value)} />
          </div>
          <div>
            <Label>城市</Label>
            <input type="text" className="w-full rounded-md border-gray-300 shadow-sm border p-2" value={data.city} onChange={e => handleChange('city', e.target.value)} />
          </div>
          <div className="col-span-2">
            <Label>证件照</Label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200"
            />
            {data.avatar && (
              <div className="mt-2 flex items-center gap-2">
                <img src={data.avatar} alt="预览" className="w-12 h-12 object-cover rounded border" />
                <button
                  onClick={() => handleChange('avatar', '')}
                  className="text-xs text-red-500 hover:text-red-700"
                >
                  删除照片
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 pt-4 border-t">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-sm font-semibold text-gray-700">个人社媒</h3>
            <button
              type="button"
              onClick={addSocial}
              className="text-xs px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 text-gray-700"
            >
              + 新增
            </button>
          </div>
          {data.socialMedia.length === 0 && (
            <div className="text-xs text-gray-400 mb-2">暂无社媒链接，点击「新增」添加</div>
          )}
          {data.socialMedia.map((item, i) => (
            <div key={item.id} className="mb-2 grid grid-cols-[1fr_2fr_auto] gap-2 items-end">
              <div>
                <Label>平台</Label>
                <input
                  placeholder="平台（如：小红书）"
                  className="w-full border p-2 rounded text-sm"
                  value={item.label}
                  onChange={e => handleSocialChange(i, 'label', e.target.value)}
                />
              </div>
              <div>
                <Label>链接 URL</Label>
                <input
                  placeholder="链接 URL"
                  className="w-full border p-2 rounded text-sm"
                  value={item.url}
                  onChange={e => handleSocialChange(i, 'url', e.target.value)}
                />
              </div>
              <button
                type="button"
                onClick={() => removeSocial(i)}
                className="text-xs text-red-500 hover:text-red-700 px-2 pb-2"
              >
                删除
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 可拖拽的 sections（按 data.sectionOrder 顺序） */}
      {order.map(renderDraggableSection)}
    </div>
  );
};
