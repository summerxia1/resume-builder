import React, { useRef } from 'react';
import type { ResumeData } from '../types';

interface Props {
  data: ResumeData;
  onChange: (data: ResumeData) => void;
}

export const ResumeForm: React.FC<Props> = ({ data, onChange }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (field: keyof ResumeData, value: any) => {
    onChange({ ...data, [field]: value });
  };

  const handleArrayChange = (field: keyof ResumeData, index: number, subField: string, value: string) => {
    const newArray = [...(data[field] as any[])];
    newArray[index] = { ...newArray[index], [subField]: value };
    handleChange(field, newArray);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        handleChange('avatar', event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-lg shadow-sm">
        <h2 className="text-xl font-bold mb-4 border-b pb-2">基本信息</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">姓名</label>
            <input type="text" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2" value={data.name} onChange={e => handleChange('name', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">求职意向</label>
            <input type="text" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2" value={data.intent} onChange={e => handleChange('intent', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">电话</label>
            <input type="text" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2" value={data.phone} onChange={e => handleChange('phone', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">邮箱</label>
            <input type="text" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2" value={data.email} onChange={e => handleChange('email', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">城市</label>
            <input type="text" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2" value={data.city} onChange={e => handleChange('city', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">证件照</label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200"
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
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm">
        <h2 className="text-xl font-bold mb-4 border-b pb-2">个人优势</h2>
        <textarea className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2" rows={5} value={data.summary} onChange={e => handleChange('summary', e.target.value)} />
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm">
        <h2 className="text-xl font-bold mb-4 border-b pb-2">工作经历</h2>
        {data.experience.map((exp, i) => (
          <div key={exp.id} className="mb-4 border border-gray-200 p-4 rounded bg-gray-50">
            <div className="grid grid-cols-3 gap-4 mb-2">
              <input placeholder="公司" className="border p-2 rounded col-span-1" value={exp.company} onChange={e => handleArrayChange('experience', i, 'company', e.target.value)} />
              <input placeholder="角色" className="border p-2 rounded col-span-1" value={exp.role} onChange={e => handleArrayChange('experience', i, 'role', e.target.value)} />
              <input placeholder="时间" className="border p-2 rounded col-span-1" value={exp.time} onChange={e => handleArrayChange('experience', i, 'time', e.target.value)} />
            </div>
            <textarea placeholder="详情" className="w-full border p-2 rounded" rows={4} value={exp.details} onChange={e => handleArrayChange('experience', i, 'details', e.target.value)} />
          </div>
        ))}
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm">
        <h2 className="text-xl font-bold mb-4 border-b pb-2">项目经历</h2>
        {data.projects.map((proj, i) => (
          <div key={proj.id} className="mb-4 border border-gray-200 p-4 rounded bg-gray-50">
            <input placeholder="项目名称" className="w-full border p-2 rounded mb-2" value={proj.name} onChange={e => handleArrayChange('projects', i, 'name', e.target.value)} />
            <textarea placeholder="详情" className="w-full border p-2 rounded" rows={4} value={proj.details} onChange={e => handleArrayChange('projects', i, 'details', e.target.value)} />
          </div>
        ))}
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm">
        <h2 className="text-xl font-bold mb-4 border-b pb-2">教育背景</h2>
        {data.education.map((edu, i) => (
          <div key={edu.id} className="mb-4 border border-gray-200 p-4 rounded grid grid-cols-2 gap-4 bg-gray-50">
            <input placeholder="学校" className="border p-2 rounded" value={edu.school} onChange={e => handleArrayChange('education', i, 'school', e.target.value)} />
            <input placeholder="学位" className="border p-2 rounded" value={edu.degree} onChange={e => handleArrayChange('education', i, 'degree', e.target.value)} />
          </div>
        ))}
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm">
        <h2 className="text-xl font-bold mb-4 border-b pb-2">技能</h2>
        {data.skills.map((skill, i) => (
          <div key={skill.id} className="mb-4 border border-gray-200 p-4 rounded bg-gray-50">
            <input placeholder="类别 (如：数据分析)" className="w-full border p-2 rounded mb-2" value={skill.category} onChange={e => handleArrayChange('skills', i, 'category', e.target.value)} />
            <input placeholder="详情" className="w-full border p-2 rounded" value={skill.details} onChange={e => handleArrayChange('skills', i, 'details', e.target.value)} />
          </div>
        ))}
      </div>
    </div>
  );
};