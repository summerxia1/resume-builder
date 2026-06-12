import React from 'react';
import type { ResumeData } from '../types';

interface Props {
  data: ResumeData;
}

export const ResumePreview = React.forwardRef<HTMLDivElement, Props>(({ data }, ref) => {
  return (
    <div
      ref={ref}
      className="w-[210mm] min-h-[297mm] bg-white text-gray-900 box-border mx-auto shadow-2xl relative"
      style={{ padding: '15mm 20mm' }}
    >
      {/* 头部：基本信息 */}
      <div className="border-b border-gray-900 pb-4 mb-4 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-black text-black mb-2 tracking-wide">{data.name}</h1>
          <div className="text-sm font-medium text-gray-800">求职意向：{data.intent}</div>
          <div className="text-sm text-gray-600 mt-1 flex gap-3">
            <span>电话：{data.phone}</span>
            <span>|</span>
            <span>邮箱：{data.email}</span>
            <span>|</span>
            <span>城市：{data.city}</span>
          </div>
        </div>
        {data.avatar && (
          <div className="w-20 h-24 bg-gray-200 overflow-hidden rounded">
            <img src={data.avatar} alt="avatar" className="w-full h-full object-cover" />
          </div>
        )}
      </div>

      {/* 个人优势 */}
      {data.summary && (
        <div className="mb-4">
          <h2 className="text-lg font-bold border-b border-gray-400 mb-2 pb-1 text-black">个人优势</h2>
          <div className="text-[13px] leading-relaxed whitespace-pre-wrap mt-2">
            {data.summary}
          </div>
        </div>
      )}

      {/* 工作经历 */}
      {data.experience.length > 0 && (
        <div className="mb-4">
          <h2 className="text-lg font-bold border-b border-gray-400 mb-2 pb-1 text-black">工作经历</h2>
          {data.experience.map(exp => (
            <div key={exp.id} className="mb-3">
              <div className="flex justify-between items-baseline font-bold text-[14px] mb-1">
                <span>{exp.company} <span className="font-normal text-gray-600 ml-2">{exp.role}</span></span>
                <span className="text-[13px] font-normal text-gray-600">{exp.time}</span>
              </div>
              <div className="text-[13px] leading-relaxed whitespace-pre-wrap mt-1">
                {exp.details}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 项目经历 */}
      {data.projects.length > 0 && (
        <div className="mb-4">
          <h2 className="text-lg font-bold border-b border-gray-400 mb-2 pb-1 text-black">项目经历</h2>
          {data.projects.map(proj => (
            <div key={proj.id} className="mb-3">
              <div className="font-bold text-[14px] mb-1">{proj.name}</div>
              <div className="text-[13px] leading-relaxed whitespace-pre-wrap mt-1">
                {proj.details}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 教育背景 */}
      {data.education.length > 0 && (
        <div className="mb-4">
          <h2 className="text-lg font-bold border-b border-gray-400 mb-2 pb-1 text-black">教育背景</h2>
          {data.education.map(edu => (
            <div key={edu.id} className="flex justify-between items-baseline mb-1 mt-2">
              <span className="font-bold text-[14px]">{edu.school}</span>
              <span className="text-[13px]">{edu.degree}</span>
            </div>
          ))}
        </div>
      )}

      {/* 技能 */}
      {data.skills.length > 0 && (
        <div className="mb-4">
          <h2 className="text-lg font-bold border-b border-gray-400 mb-2 pb-1 text-black">技能</h2>
          <div className="text-[13px] leading-relaxed mt-2">
            {data.skills.map(skill => (
              <div key={skill.id} className="mb-1">
                <span className="font-bold mr-2">{skill.category}：</span>
                <span>{skill.details}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});