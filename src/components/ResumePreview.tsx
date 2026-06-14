import React from 'react';
import type { ResumeData, SectionType } from '../types';
import { renderDetails, renderInline } from '../markdownRender';

interface Props {
  data: ResumeData;
  compactLevel?: number;
}

const COMPACT_STYLES: Record<number, React.CSSProperties> = {
  0: {},
  1: { fontSize: '12.5px', lineHeight: '1.45' },
  2: { fontSize: '12px', lineHeight: '1.35' },
  3: { fontSize: '11.5px', lineHeight: '1.25' },
  4: { fontSize: '11px', lineHeight: '1.18' },
};

export const ResumePreview = React.forwardRef<HTMLDivElement, Props>(({ data, compactLevel = 0 }, ref) => {
  const compact = COMPACT_STYLES[compactLevel] || {};
  const isCompact = compactLevel > 0;

  // 渲染单个 section，根据 markdown 出现顺序排列
  const renderSection = (type: SectionType): React.ReactNode => {
    const mb = isCompact ? '8px' : '16px';
    const headingStyle = isCompact ? { fontSize: '15px', marginBottom: '4px' } : {};
    const contentStyle = isCompact ? { marginBottom: '6px' } : {};

    switch (type) {
      case 'summary':
        if (!data.summary) return null;
        return (
          <div key="sec-summary" className="mb-4" style={{ marginBottom: mb }}>
            <h2 className="text-lg font-bold border-b border-gray-400 mb-2 pb-1 text-black" style={headingStyle}>
              个人优势
            </h2>
            <div className="text-[13px] leading-relaxed">
              {renderDetails(data.summary, 'sum')}
            </div>
          </div>
        );

      case 'experience':
        if (data.experience.length === 0) return null;
        return (
          <div key="sec-experience" className="mb-4" style={{ marginBottom: mb }}>
            <h2 className="text-lg font-bold border-b border-gray-400 mb-2 pb-1 text-black" style={headingStyle}>
              工作经历
            </h2>
            {data.experience.map((exp) => (
              <div key={exp.id} className="mb-3" style={contentStyle}>
                <div className="flex justify-between items-baseline font-bold text-[14px] mb-1">
                  <span>
                    {exp.company}
                    {exp.role && <span className="font-normal text-gray-600 ml-2">{exp.role}</span>}
                  </span>
                  <span className="text-[13px] font-normal text-gray-600">{exp.time}</span>
                </div>
                <div className="text-[13px] leading-relaxed">
                  {renderDetails(exp.details, `exp-${exp.id}`)}
                </div>
              </div>
            ))}
          </div>
        );

      case 'projects':
        if (data.projects.length === 0) return null;
        return (
          <div key="sec-projects" className="mb-4" style={{ marginBottom: mb }}>
            <h2 className="text-lg font-bold border-b border-gray-400 mb-2 pb-1 text-black" style={headingStyle}>
              项目经历
            </h2>
            {data.projects.map((proj) => (
              <div key={proj.id} className="mb-3" style={contentStyle}>
                <div className="font-bold text-[14px] mb-1">
                  {renderInline(proj.name, `pn-${proj.id}`)}
                </div>
                <div className="text-[13px] leading-relaxed">
                  {renderDetails(proj.details, `pr-${proj.id}`)}
                </div>
              </div>
            ))}
          </div>
        );

      case 'education':
        if (data.education.length === 0) return null;
        return (
          <div key="sec-education" className="mb-4" style={{ marginBottom: mb }}>
            <h2 className="text-lg font-bold border-b border-gray-400 mb-2 pb-1 text-black" style={headingStyle}>
              教育背景
            </h2>
            {data.education.map((edu) => (
              <div key={edu.id} className="flex justify-between items-baseline mb-1 mt-2 gap-3">
                <span className="font-bold text-[14px]">
                  {renderInline(edu.school, `es-${edu.id}`)}
                </span>
                <span className="text-[13px] text-gray-700 flex items-baseline gap-2 flex-shrink-0">
                  <span>{edu.degree}</span>
                  {edu.time && <span className="text-gray-500">| {edu.time}</span>}
                </span>
              </div>
            ))}
          </div>
        );

      case 'skills':
        if (data.skills.length === 0) return null;
        return (
          <div key="sec-skills" className="mb-4" style={{ marginBottom: mb }}>
            <h2 className="text-lg font-bold border-b border-gray-400 mb-2 pb-1 text-black" style={headingStyle}>
              技能
            </h2>
            <div className="text-[13px] leading-relaxed">
              {data.skills.map((skill) => (
                <div key={skill.id} className="mb-1" style={isCompact ? { marginBottom: '2px' } : {}}>
                  <span className="font-bold mr-2">{renderInline(skill.category, `sc-${skill.id}`)}：</span>
                  <span>{renderInline(skill.details, `sd-${skill.id}`)}</span>
                </div>
              ))}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  // 兜底：若 sectionOrder 为空（老数据），按默认顺序渲染
  const order = data.sectionOrder.length > 0
    ? data.sectionOrder
    : (['summary', 'experience', 'projects', 'education', 'skills'] as SectionType[]);

  return (
    <div
      ref={ref}
      className="w-[210mm] min-h-[297mm] bg-white text-gray-900 box-border mx-auto shadow-2xl relative"
      style={{
        padding: isCompact ? '12mm 18mm' : '15mm 20mm',
        ...compact,
      }}
    >
      {/* 头部：基本信息（固定在最上） */}
      <div
        className="border-b border-gray-900 pb-4 mb-4 flex justify-between items-end"
        style={isCompact ? { paddingBottom: '8px', marginBottom: '8px' } : {}}
      >
        <div>
          <h1
            className="text-3xl font-black text-black mb-2 tracking-wide"
            style={isCompact ? { fontSize: '24px', marginBottom: '4px' } : {}}
          >
            {data.name}
          </h1>
          {data.intent && <div className="text-sm font-medium text-gray-800">求职意向：{data.intent}</div>}
          <div className="text-sm text-gray-600 mt-1 flex gap-3 flex-wrap">
            {data.phone && <span>电话：{data.phone}</span>}
            {data.phone && data.email && <span>|</span>}
            {data.email && <span>邮箱：{data.email}</span>}
            {(data.phone || data.email) && data.city && <span>|</span>}
            {data.city && <span>城市：{data.city}</span>}
          </div>
        </div>
        {data.avatar && (
          <div
            className="bg-gray-200 overflow-hidden rounded"
            style={isCompact ? { width: '60px', height: '72px' } : { width: '80px', height: '96px' }}
          >
            <img src={data.avatar} alt="avatar" className="w-full h-full object-cover" />
          </div>
        )}
      </div>

      {/* 按 sectionOrder 顺序渲染各 section */}
      {order.map(renderSection)}
    </div>
  );
});