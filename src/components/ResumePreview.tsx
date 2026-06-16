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
  5: { fontSize: '10.5px', lineHeight: '1.12' },
  6: { fontSize: '10px', lineHeight: '1.06' },
};

/** 智能一页最高档位（包含在内），供 App.tsx 的循环和警告共用 */
export const MAX_COMPACT_LEVEL = 6;

/**
 * 中英混排系统字体栈：跨平台一致
 * - Mac: -apple-system → 苹方/冬青黑（PingFang SC / Hiragino Sans GB）
 * - Windows: Segoe UI → 微软雅黑（Microsoft YaHei）
 * - Linux: WenQuanYi Micro Hei / Noto Sans CJK
 * - 兜底：Helvetica Neue / Arial
 * 英文/数字走 Calibri（office 默认）、Helvetica，跨 office 渲染一致
 */
const RESUME_FONT_FAMILY =
  "-apple-system, BlinkMacSystemFont, 'Calibri', 'Helvetica Neue', Helvetica, " +
  "'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', '微软雅黑', " +
  "'WenQuanYi Micro Hei', 'Noto Sans CJK SC', Arial, sans-serif";

/**
 * 根据 compactLevel 计算 padding / 段距 / 标题大小，高档位更紧
 *
 * 关键约束（用户提的排版要求）：
 * - 模块间距 (sectionMb) 偏大：参照通用简历模板的视觉节奏，section 底部到下一个 section 标题之间
 *   留约 28-30px 的呼吸空间，避免"挤在一起"。紧凑档位按比例压缩到 22/18/12px。
 * - 标题到下方横线：所有档位统一 2px（"近 + 统一"），不再用 Tailwind 的 mb-2 / pb-1 分散写
 * - 横线到下方内容：各级显式控制，确保不会"压到下一行"
 * - 条目间距 = 行高 + 3px "稍大"（多行条目：工作经历 / 项目经历）：
 *     level 0 行高 1.625×13≈21px → 条目间距 24px
 *     level 1-2 行高 1.45×12.5≈18px → 条目间距 20px
 *     level 3-4 行高 1.25×11.5≈14.4px → 条目间距 18px
 *     level 5-6 行高 1.06×10≈10.6px → 条目间距 16px
 * - 单行条目（教育背景）单独走 eduItemMb，比 itemMb 小一档；
 *   否则 24px 相对单行 13px 视觉占比 ~185%，显得特别空。
 *   技能条目因为本身是简短列表，走更紧的 skillMb。
 */
function getCompactLayout(level: number) {
  if (level <= 0) {
    return {
      padding: '15mm 20mm',
      sectionMb: '28px',
      // fontSize = h2 字号，paddingBottom = 标题到横线距离，marginBottom = 横线到下方内容距离
      // 字号层级：板块标题 > 职位名(14px) > 正文(13px)，保持至少 2-4px 差
      heading: { fontSize: '18px', paddingBottom: '2px', marginBottom: '8px' } as React.CSSProperties,
      itemMb: '24px',
      eduItemMb: '8px',
      skillMb: '6px',
      headerPaddingBottom: '16px',
      headerMb: '16px',
      titleFontSize: undefined as string | undefined,
      titleMb: '8px',
    };
  }
  if (level >= 5) {
    return {
      // 顶部 10mm 是页边距下界（cv.mianlingai 建议 ≥ 1cm，再窄显拥挤）
      padding: '10mm 16mm',
      sectionMb: '12px',
      // 紧凑档位 heading 仍保持 15px > 职位名 14px，层级不丢
      heading: { fontSize: '15px', paddingBottom: '2px', marginBottom: '4px' } as React.CSSProperties,
      itemMb: '16px',
      eduItemMb: '4px',
      skillMb: '3px',
      headerPaddingBottom: '6px',
      headerMb: '6px',
      titleFontSize: '20px',
      titleMb: '2px',
    };
  }
  if (level >= 3) {
    return {
      padding: '10mm 17mm',
      sectionMb: '18px',
      heading: { fontSize: '15px', paddingBottom: '2px', marginBottom: '5px' } as React.CSSProperties,
      itemMb: '18px',
      eduItemMb: '6px',
      skillMb: '4px',
      headerPaddingBottom: '8px',
      headerMb: '8px',
      titleFontSize: '22px',
      titleMb: '3px',
    };
  }
  // level 1-2
  return {
    padding: '12mm 18mm',
    sectionMb: '22px',
    heading: { fontSize: '16px', paddingBottom: '2px', marginBottom: '6px' } as React.CSSProperties,
    itemMb: '20px',
    eduItemMb: '6px',
    skillMb: '4px',
    headerPaddingBottom: '8px',
    headerMb: '8px',
    titleFontSize: '24px',
    titleMb: '4px',
  };
}

export const ResumePreview = React.forwardRef<HTMLDivElement, Props>(({ data, compactLevel = 0 }, ref) => {
  const compact = COMPACT_STYLES[compactLevel] || {};
  const isCompact = compactLevel > 0;
  const layout = getCompactLayout(compactLevel);

  // 渲染单个 section，根据 markdown 出现顺序排列
  const renderSection = (type: SectionType): React.ReactNode => {
    const mb = layout.sectionMb;
    const headingStyle = layout.heading;
    // 标题统一走 layout.heading：所有 section 共享同一组 fontSize / paddingBottom / marginBottom
    //   - paddingBottom: 2px（标题到横线距离，"近 + 统一"）
    //   - marginBottom:  横线到下方内容距离（不会压到下一行）
    //   - fontSize:      字号，由 compactLevel 决定
    const headingClass = 'font-bold border-b border-gray-400 text-black';

    // 条目之间的间距—— "行高 + 3px" 稍大
    // 最后一个条目不挂 margin-bottom，避免和 sectionMb 叠加
    // 多行条目传 layout.itemMb，单行条目（教育）传 layout.eduItemMb
    const itemStyle = (i: number, total: number, marginBottom: string): React.CSSProperties =>
      i < total - 1 ? { marginBottom } : {};

    switch (type) {
      case 'summary':
        if (!data.summary) return null;
        return (
          <div key="sec-summary" style={{ marginBottom: mb }}>
            <h2 className={headingClass} style={headingStyle}>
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
          <div key="sec-experience" style={{ marginBottom: mb }}>
            <h2 className={headingClass} style={headingStyle}>
              工作经历
            </h2>
            {data.experience.map((exp, i) => (
              <div key={exp.id} style={itemStyle(i, data.experience.length, layout.itemMb)}>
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
          <div key="sec-projects" style={{ marginBottom: mb }}>
            <h2 className={headingClass} style={headingStyle}>
              项目经历
            </h2>
            {data.projects.map((proj, i) => (
              <div key={proj.id} style={itemStyle(i, data.projects.length, layout.itemMb)}>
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
          <div key="sec-education" style={{ marginBottom: mb }}>
            <h2 className={headingClass} style={headingStyle}>
              教育背景
            </h2>
            {data.education.map((edu, i) => (
              <div
                key={edu.id}
                className="flex justify-between items-baseline gap-3"
                style={itemStyle(i, data.education.length, layout.eduItemMb)}
              >
                <div className="font-bold text-[14px] flex flex-wrap items-baseline">
                  <span>{renderInline(edu.school, `es-${edu.id}`)}</span>
                  {edu.major && (
                    <>
                      <span className="font-normal text-gray-300 mx-1.5 select-none">·</span>
                      <span className="font-normal text-gray-700 text-[13px]">
                        {edu.major}
                      </span>
                    </>
                  )}
                  {edu.degree && (
                    <>
                      <span className="font-normal text-gray-300 mx-1.5 select-none">·</span>
                      <span className="font-normal text-gray-600 text-[13px]">
                        {edu.degree}
                      </span>
                    </>
                  )}
                </div>
                {edu.time && (
                  <span className="text-[13px] text-gray-500 flex-shrink-0">
                    {edu.time}
                  </span>
                )}
              </div>
            ))}
          </div>
        );

      case 'skills':
        if (data.skills.length === 0) return null;
        return (
          <div key="sec-skills" style={{ marginBottom: mb }}>
            <h2 className={headingClass} style={headingStyle}>
              技能
            </h2>
            <div className="text-[13px] leading-relaxed">
              {data.skills.map((skill, i) => (
                <div
                  key={skill.id}
                  style={i < data.skills.length - 1 ? { marginBottom: layout.skillMb } : {}}
                >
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
        padding: layout.padding,
        fontFamily: RESUME_FONT_FAMILY,
        ...compact,
      }}
    >
      {/* 头部：基本信息（固定在最上） */}
      <div
        className="border-b border-gray-900 pb-4 mb-4 flex justify-between items-end"
        style={isCompact ? { paddingBottom: layout.headerPaddingBottom, marginBottom: layout.headerMb } : {}}
      >
        <div>
          <h1
            className="text-3xl font-black text-black mb-2 tracking-wide"
            style={isCompact ? { fontSize: layout.titleFontSize, marginBottom: layout.titleMb } : {}}
          >
            {data.name}
          </h1>
          <div className="text-sm font-medium text-gray-800 flex items-baseline gap-2 flex-wrap">
            {data.age && <span>{data.age}岁</span>}
            {data.age && data.intent && <span className="text-gray-300">|</span>}
            {data.intent && <span>{data.intent}</span>}
          </div>
          <div className="text-sm text-gray-600 mt-1 flex gap-3 flex-wrap">
            {data.phone && <span>{data.phone}</span>}
            {data.phone && data.email && <span>|</span>}
            {data.email && <span>{data.email}</span>}
            {(data.phone || data.email) && data.city && <span>|</span>}
            {data.city && <span>{data.city}</span>}
          </div>
          {data.socialMedia && data.socialMedia.length > 0 && (
            <div className="text-sm text-gray-600 mt-1 flex gap-3 flex-wrap">
              {data.socialMedia.map((s, i) => (
                <span key={s.id} className="inline-flex items-center gap-1">
                  {i > 0 && <span>|</span>}
                  {s.label && <span>{s.label}：</span>}
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    {s.url}
                  </a>
                </span>
              ))}
            </div>
          )}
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