import type { ResumeData, Experience, Project, Education, Skill, SectionType } from './types';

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
    sectionOrder: [],
  };
}

function addToOrder(data: ResumeData, sec: SectionType) {
  if (!data.sectionOrder.includes(sec)) {
    data.sectionOrder.push(sec);
  }
}

// 匹配时间段：支持 "2020.09-2023.06" / "2023.07-至今" / "2020-2024" / "2020年9月-2023年6月"
const TIME_REGEX = /(\d{4}[.年]?\d{0,2}[月]?\s*[-—–~]\s*(?:至今|\d{4}[.年]?\d{0,2}[月]?))/;

type Section = 'header' | 'summary' | 'experience' | 'projects' | 'education' | 'skills' | 'unknown';

/**
 * 判断加粗行是否是「标签：」格式（如 "**背景：**"、"**亮点：**"）
 * 这种应该作为内容一部分，不是新的项目/经历标题
 */
function isBoldLabel(text: string): boolean {
  // 去掉首尾 ** 后的纯文本
  const cleaned = text.replace(/^\*\*|\*\*$/g, '').trim();
  // 短文本 + 冒号结尾，如 "背景：" "亮点：" "结果：" "项目成果："
  if (cleaned.length <= 20 && /[：:]\s*$/.test(cleaned)) return true;
  return false;
}

/**
 * 解析一行是否为技能条目（支持 - 前缀或裸文本）
 */
function parseSkillLine(line: string): { category: string; details: string } | null {
  let cleaned = line.replace(/^-\s*/, '').trim();
  if (!cleaned) return null;
  // 忽略 markdown 标签行（如 #求职/得到）和链接
  if (cleaned.startsWith('#') || cleaned.startsWith('[')) return null;
  // 清理残留的 ** 标记
  cleaned = cleaned.replace(/\*\*/g, '').trim();
  if (!cleaned) return null;
  // 去掉行尾的标点
  if (/[：:]\s*$/.test(cleaned)) {
    cleaned = cleaned.replace(/[：:]\s*$/, '').trim();
    if (!cleaned) return null;
    return { category: cleaned, details: '（暂无）' };
  }
  // 找第一个 ：或 :
  const idx = cleaned.search(/[：:]/);
  if (idx > 0) {
    return {
      category: cleaned.substring(0, idx).trim(),
      details: cleaned.substring(idx + 1).trim() || '（暂无）',
    };
  }
  return { category: '技能', details: cleaned };
}

export function parseMarkdownToResume(md: string): ResumeData {
  const lines = md.split(/\r?\n/);
  const data = emptyData();

  // 提取姓名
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
        // 求职意向：提取第一个分隔符前的内容
        const intentM = line.match(/求职意向[：:]\s*(.+)/);
        if (intentM) {
          data.intent = intentM[1].split(/[|｜\n]/)[0].trim();
        }
        // 电话：取第一个非空白非分隔符段
        const phoneM = line.match(/电话[：:]\s*([^|｜\s]+)/);
        if (phoneM) {
          data.phone = phoneM[1].trim();
        }
        // 邮箱：取第一个非空白非分隔符段
        const emailM = line.match(/邮箱[：:]\s*([^|｜\s]+)/);
        if (emailM) {
          data.email = emailM[1].trim();
        }
        // 城市：取第一个非空白非分隔符段
        const cityM = line.match(/城市[：:]\s*([^|｜\s]+)/);
        if (cityM) {
          data.city = cityM[1].trim();
        }
      }
    } else if (section === 'summary') {
      data.summary = data.summary ? data.summary + '\n' + text : text;
    } else if (section === 'experience' && currentExp) {
      currentExp.details = currentExp.details ? currentExp.details + '\n' + text : text;
    } else if (section === 'projects' && currentProj) {
      currentProj.details = currentProj.details ? currentProj.details + '\n' + text : text;
    }
  };

  for (const raw of lines) {
    const line = raw;
    const trimmed = raw.trim();

    if (line.startsWith('## ')) {
      flush();
      const name = line.replace(/^##\s+/, '').trim();
      // 识别 section 类型（注意：项目优先级要高于经历，因为 "## 项目经历" 包含"经历"）
      if (/个人优势|个人总结|个人简介|优势|总结|简介|summary|profile/i.test(name)) {
        section = 'summary';
        currentExp = null;
        currentProj = null;
        addToOrder(data, 'summary');
      } else if (/项目|project|核心项目/i.test(name)) {
        section = 'projects';
        currentExp = null;
        currentProj = null;
        addToOrder(data, 'projects');
      } else if (/工作/.test(name)) {
        section = 'experience';
        currentExp = null;
        currentProj = null;
        addToOrder(data, 'experience');
      } else if (/教育|学历|毕业|education|academic/i.test(name)) {
        section = 'education';
        currentExp = null;
        currentProj = null;
        addToOrder(data, 'education');
      } else if (/技能|能力|skill/i.test(name)) {
        section = 'skills';
        currentExp = null;
        currentProj = null;
        addToOrder(data, 'skills');
      } else {
        section = 'unknown';
      }
    } else if (line.startsWith('**') && section === 'experience') {
      flush();
      // 去掉首尾的 ** 标记（保留中间的）
      let text = line;
      if (text.startsWith('**')) text = text.substring(2);
      text = text.replace(/\*+\s*$/, '').trim();

      // 如果是 "**标签：**" 格式，作为内容累加
      if (isBoldLabel(text)) {
        buffer.push(text);
        continue;
      }

      const tm = text.match(TIME_REGEX);
      const time = tm ? tm[0] : '';
      let nameText = tm ? text.replace(TIME_REGEX, '').trim() : text;
      // 提取时间后清理残留的 **（如 "公司**  时间" 提取时间后剩 "公司**"）
      nameText = nameText.replace(/\*+/g, '').trim();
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
      let text = line;
      if (text.startsWith('**')) text = text.substring(2);
      text = text.replace(/\*+\s*$/, '').trim();

      // "**标签：**" 格式 → 作为内容
      if (isBoldLabel(text)) {
        buffer.push(text);
        continue;
      }

      const tm = text.match(TIME_REGEX);
      const time = tm ? tm[0] : '';
      let name = tm ? text.replace(TIME_REGEX, '').trim() : text;
      name = name.replace(/\*+/g, '').trim();
      currentProj = {
        id: genId('proj'),
        name,
        details: time ? `时间：${time}` : '',
      };
      data.projects.push(currentProj);
    } else if (section === 'education' && trimmed) {
      // 教育行：兼容多种格式
      // 1) "**学校**" 单独一行
      // 2) "**学校** - 学位" / "**学校** | 学位" / "**学校**｜学位"
      // 3) "学校 - 学位" （不带加粗）
      // 4) "- **学校** - 学位" （带 bullet）
      // 5) "学校｜学位｜2020.09-2023.06" （带时间）
      flush();
      let text = trimmed.replace(/^-\s*/, '').replace(/\*+\s*$/, '').trim();
      // 去掉开头的加粗标记
      if (text.startsWith('**')) text = text.substring(2).trim();

      // 提取时间（如 "2020.09-2023.06"）
      const tm = text.match(TIME_REGEX);
      const time = tm ? tm[0] : '';
      const withoutTime = tm ? text.replace(TIME_REGEX, '').trim() : text;

      // 清理残留的 * 标记
      const cleaned = withoutTime.replace(/\*+/g, '').trim();

      // 分割学校和学位
      const parts = cleaned.split(/\s*[-–—|｜]\s*/);
      data.education.push({
        id: genId('edu'),
        school: parts[0]?.trim() || '（无）',
        degree: parts.slice(1).join(' ').trim() || '（无）',
        time,
      });
    } else if (section === 'skills' && trimmed) {
      // 技能行：支持 "- xxx" 或 "xxx" 两种格式
      const skill = parseSkillLine(trimmed);
      if (skill) {
        flush(); // 先 flush 上一段（如果有）
        data.skills.push({
          id: genId('skill'),
          category: skill.category,
          details: skill.details,
        });
      } else {
        buffer.push(trimmed);
      }
    } else if (trimmed) {
      buffer.push(line);
    } else {
      // 空行 - flush
      flush();
    }
  }
  flush();

  return data;
}

export interface ResumeFile {
  name: string;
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