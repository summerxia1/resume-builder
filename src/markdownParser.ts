import type { ResumeData, Experience, Project, Education, Skill } from './types';

let idCounter = 0;
function genId(prefix: string) {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
}

function emptyData(name = ''): ResumeData {
  return {
    name,
    intent: '',
    phone: '',
    email: '',
    city: '',
    avatar: '',
    summary: '',
    experience: [],
    projects: [],
    education: [],
    skills: [],
  };
}

const TIME_REGEX = /(\d{4}[.年]?\d{0,2}[月]?[-—–~]\s*\d{0,4}[年月日至今]*|\d{4}[.年]?\d{0,2}\s*[-—–]\s*\d{4}[.年]?\d{0,2}|至今)/;

type Section = 'header' | 'summary' | 'experience' | 'projects' | 'education' | 'skills' | 'unknown';

export function parseMarkdownToResume(md: string): ResumeData {
  const lines = md.split(/\r?\n/);
  const data = emptyData();

  // 提取姓名 (第一个 # 标题)
  for (const line of lines) {
    if (line.startsWith('# ')) {
      data.name = line.replace(/^#\s+/, '').trim();
      break;
    }
  }

  let section: Section = 'header';
  let currentExp: Experience | null = null;
  let currentProj: Project | null = null;
  let buffer: string[] = [];

  const flush = () => {
    const text = buffer.join('\n').trim();
    buffer = [];
    if (!text) return;

    if (section === 'header') {
      for (const line of text.split('\n')) {
        let m: RegExpMatchArray | null;
        if ((m = line.match(/求职意向[：:]\s*(.+)/))) {
          data.intent = m[1].split(/[|｜]/)[0].trim();
        } else if ((m = line.match(/电话[：:]\s*(\S+)/))) {
          data.phone = m[1].replace(/[|｜].*/, '').trim();
        } else if ((m = line.match(/邮箱[：:]\s*(\S+)/))) {
          data.email = m[1].replace(/[|｜].*/, '').trim();
        } else if ((m = line.match(/城市[：:]\s*(\S+)/))) {
          data.city = m[1].trim();
        } else if (/^[0-9]+岁$/.test(line.trim())) {
          // 跳过年龄行
        }
      }
    } else if (section === 'summary' && !data.summary) {
      data.summary = text;
    } else if (section === 'experience' && currentExp) {
      currentExp.details = currentExp.details ? currentExp.details + '\n' + text : text;
    } else if (section === 'projects' && currentProj) {
      currentProj.details = currentProj.details ? currentProj.details + '\n' + text : text;
    } else if (section === 'summary' && data.summary) {
      data.summary += '\n' + text;
    }
  };

  for (const raw of lines) {
    const line = raw;
    const trimmed = raw.trim();

    if (line.startsWith('## ')) {
      flush();
      const name = line.replace(/^##\s+/, '').trim();
      if (/个人优势|个人总结|个人简介|优势|总结|简介/.test(name)) {
        section = 'summary';
        currentExp = null;
        currentProj = null;
      } else if (/工作|经历/.test(name)) {
        section = 'experience';
        currentExp = null;
        currentProj = null;
      } else if (/项目|project|核心项目/i.test(name)) {
        section = 'projects';
        currentExp = null;
        // 把"核心项目1 xxx"中的 xxx 作为项目名（如有）
        const projName = name.replace(/^核心项目\d*[\s：:]*/, '').trim();
        if (projName && projName !== name) {
          currentProj = { id: genId('proj'), name: projName, details: '' };
          data.projects.push(currentProj);
        } else {
          currentProj = null;
        }
      } else if (/教育|学历|毕业/.test(name)) {
        section = 'education';
        currentExp = null;
        currentProj = null;
      } else if (/技能|能力|skill/i.test(name)) {
        section = 'skills';
        currentExp = null;
        currentProj = null;
      } else {
        section = 'unknown';
      }
    } else if (line.startsWith('**') && section === 'experience') {
      flush();
      // 兼容 "** text" (缺少结束 **) 的情况
      let text = line.replace(/^\*\*|\*\*$/g, '').trim();
      if (text.endsWith('**')) text = text.slice(0, -2).trim();
      const tm = text.match(TIME_REGEX);
      const time = tm ? tm[0] : '';
      const nameText = tm ? text.replace(TIME_REGEX, '').trim() : text;
      const parts = nameText.split(/[｜|]/);
      currentExp = {
        id: genId('exp'),
        company: parts[0].trim(),
        role: parts.slice(1).join(' ').trim(),
        time,
        details: '',
      };
      data.experience.push(currentExp);
    } else if (line.startsWith('**') && section === 'projects') {
      flush();
      let text = line.replace(/^\*\*|\*\*$/g, '').trim();
      if (text.endsWith('**')) text = text.slice(0, -2).trim();
      const tm = text.match(TIME_REGEX);
      const time = tm ? tm[0] : '';
      const name = tm ? text.replace(TIME_REGEX, '').trim() : text;
      currentProj = {
        id: genId('proj'),
        name,
        details: time ? `时间：${time}` : '',
      };
      data.projects.push(currentProj);
    } else if (line.startsWith('**') && section === 'education') {
      flush();
      let text = line.replace(/^\*\*|\*\*$/g, '').trim();
      if (text.endsWith('**')) text = text.slice(0, -2).trim();
      const parts = text.split(/[｜|]/);
      data.education.push({
        id: genId('edu'),
        school: parts[0].trim(),
        degree: parts.slice(1).join(' ').trim() || text,
      });
    } else if (line.startsWith('-') && section === 'skills') {
      flush();
      const text = line.replace(/^-\s*/, '').trim();
      if (!text) continue;
      if (text.includes('：') || text.includes(':')) {
        const idx = text.search(/[：:]/);
        const cat = text.substring(0, idx).trim();
        const det = text.substring(idx + 1).trim();
        data.skills.push({
          id: genId('skill'),
          category: cat,
          details: det || '（暂无）',
        });
      } else {
        data.skills.push({
          id: genId('skill'),
          category: '技能',
          details: text,
        });
      }
    } else if (trimmed) {
      buffer.push(line);
    } else {
      flush();
    }
  }
  flush();

  // 兜底：summary 为空时，提取所有未匹配的要点
  return data;
}

export interface ResumeFile {
  name: string; // 文件名（含 .md 后缀）
  displayName: string;
  content: string;
  data: ResumeData;
}

export function createResumeFile(name: string, content: string): ResumeFile {
  return {
    name,
    displayName: name.replace(/\.md$/i, ''),
    content,
    data: parseMarkdownToResume(content),
  };
}