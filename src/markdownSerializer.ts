import type { ResumeData, SectionType } from './types';

/**
 * 把 ResumeData 序列化为 Markdown 文本。
 * 输出格式与原始简历保持一致：标题、分割、section 标题、列表项。
 * 按照 data.sectionOrder 决定 section 出现顺序。
 */
export function serializeResumeToMarkdown(data: ResumeData): string {
  const lines: string[] = [];

  // 标题
  lines.push(`# ${data.name || ''}`);
  lines.push('');

  // 头部基本信息
  const headerParts: string[] = [];
  // 第一行：年龄 + 求职意向
  const firstLineParts: string[] = [];
  if (data.age) firstLineParts.push(`年龄${data.age}岁`);
  if (data.intent) firstLineParts.push(`求职意向：${data.intent}`);
  if (firstLineParts.length > 0) {
    headerParts.push(firstLineParts.join(' | '));
  }
  // 第二行：电话/邮箱/城市
  const contactParts: string[] = [];
  if (data.phone) contactParts.push(`电话：${data.phone}`);
  if (data.email) contactParts.push(`邮箱：${data.email}`);
  if (data.city) contactParts.push(`城市：${data.city}`);
  if (contactParts.length > 0) {
    headerParts.push(contactParts.join(' | '));
  }
  // 第三行：个人社媒
  if (data.socialMedia && data.socialMedia.length > 0) {
    const socialParts = data.socialMedia
      .filter((s) => s.url)
      .map((s) => `[${s.label || '链接'}](${s.url})`);
    if (socialParts.length > 0) {
      headerParts.push(`个人社媒：${socialParts.join(' | ')}`);
    }
  }
  if (headerParts.length > 0) {
    lines.push(headerParts.join('\n'));
    lines.push('');
  }

  // 决定 section 顺序
  const order: SectionType[] = data.sectionOrder.length > 0
    ? data.sectionOrder
    : (['summary', 'experience', 'projects', 'education', 'skills'] as SectionType[]);

  const sectionTitles: Record<SectionType, string> = {
    summary: '个人优势',
    experience: '工作经历',
    projects: '项目经历',
    education: '教育背景',
    skills: '技能',
  };

  for (const section of order) {
    lines.push(`## ${sectionTitles[section]}`);
    lines.push('');

    if (section === 'summary') {
      if (data.summary) lines.push(data.summary);
      lines.push('');
      continue;
    }

    if (section === 'experience') {
      for (const exp of data.experience) {
        const roleStr = exp.role ? `｜${exp.role}` : '';
        const timeStr = exp.time ? `  ${exp.time}` : '';
        lines.push(`**${exp.company}${roleStr}${timeStr}`);
        if (exp.details) lines.push(exp.details);
        lines.push('');
      }
      continue;
    }

    if (section === 'projects') {
      for (const proj of data.projects) {
        lines.push(`**${proj.name}**`);
        if (proj.details) lines.push(proj.details);
        lines.push('');
      }
      continue;
    }

    if (section === 'education') {
      for (const edu of data.education) {
        const majorPart = edu.major ? `｜${edu.major}` : '';
        const timeStr = edu.time ? ` | ${edu.time}` : '';
        lines.push(`${edu.school}${majorPart}｜${edu.degree}${timeStr}`);
      }
      lines.push('');
      continue;
    }

    if (section === 'skills') {
      for (const skill of data.skills) {
        lines.push(`- ${skill.category}：${skill.details}`);
      }
      lines.push('');
      continue;
    }
  }

  // 去掉末尾多余的空行，保留一个
  while (lines.length > 1 && lines[lines.length - 1] === '' && lines[lines.length - 2] === '') {
    lines.pop();
  }
  return lines.join('\n');
}