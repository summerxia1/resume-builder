import type { ResumeData, Experience, Project, SectionType } from './types';

let idCounter = 0;
function genId(prefix: string) {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
}

function emptyData(name = ''): ResumeData {
  return {
    name,
    age: '',
    intent: '',
    phone: '',
    email: '',
    city: '',
    avatar: '',
    socialMedia: [],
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
 * 根据 URL 推断社媒标签名
 */
function inferSocialLabel(url: string): string {
  const u = url.toLowerCase();
  if (/xhslink|xiaohongshu|小红书/.test(u)) return '小红书';
  if (/weibo\.com/.test(u)) return '微博';
  if (/weixin|mp\.weixin|微信/.test(u)) return '微信';
  if (/github\.com/.test(u)) return 'GitHub';
  if (/linkedin\.com/.test(u)) return 'LinkedIn';
  if (/zhihu\.com/.test(u)) return '知乎';
  if (/bilibili\.com|b23\.tv/.test(u)) return 'B站';
  if (/douyin\.com/.test(u)) return '抖音';
  if (/jike\.community|okjike/.test(u)) return '即刻';
  if (/douban\.com/.test(u)) return '豆瓣';
  if (/twitter\.com|x\.com/.test(u)) return 'X';
  return '链接';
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
        // 求职意向：优先匹配「求职意向：xxx」；未匹配时智能识别常见求职状态
        const intentM = line.match(/求职意向[：:]\s*(.+)/);
        if (intentM) {
          data.intent = intentM[1].split(/[|｜\n]/)[0].trim();
        } else if (!data.intent) {
          // 1) 完整的 "在职，正在找工作" / "在职, 看新机会" 等组合
          const employedStatus = line.match(/(在职[，,][^|｜\n]+)/);
          if (employedStatus) {
            data.intent = employedStatus[1].trim();
          } else {
            // 2) 简短的求职状态词
            const shortStatus = line.match(/(求职中|找工作中|正在找工作|看新机会|看机会|在职)/);
            if (shortStatus) {
              data.intent = shortStatus[1];
            }
          }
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
        // 年龄：智能识别「年龄：28」/「年龄28岁」/「28岁」等格式
        let ageM = line.match(/年龄[：:]\s*(\d{1,3})/);
        if (!ageM) ageM = line.match(/年龄\s*(\d{1,3})\s*岁?/);
        if (!ageM) ageM = line.match(/(\d{1,3})\s*岁/);
        if (ageM) data.age = ageM[1];
        // 个人社媒：支持「个人社媒：url」/「社媒：url」/「小红书：url」等
        // 多个社媒可在同一行用 | 或换行分隔
        const socialM = line.match(/(?:个人社媒|社媒|社交媒体)[：:]\s*(.+)/);
        if (socialM) {
          // 按 | 或 全角｜ 分割多个
          const parts = socialM[1].split(/\s*[|｜]\s*/).filter(Boolean);
          for (const part of parts) {
            // 提取 URL（兼容 markdown 链接 [text](url)）
            const linkM = part.match(/\[([^\]]+)\]\(([^)]+)\)/);
            const rawUrlM = part.match(/https?:\/\/\S+/);
            const url = linkM ? linkM[2] : rawUrlM ? rawUrlM[0] : part.trim();
            // label 优先用 markdown 文本，否则从 host 推断
            const label = linkM ? linkM[1] : inferSocialLabel(url);
            if (url && !data.socialMedia.some((s) => s.url === url)) {
              data.socialMedia.push({ id: genId('social'), label, url });
            }
          }
        } else {
          // 兼容多种写法：
          //   「小红书：url」/「我的小红书：url」/「小红书主页：url」/「小红书链接：url」/「小红书作品：url」/「微信公众号：url」/「github：url」/「B 站：url」…
          const namedSocial = line.match(
            /(?:我的\s*)?(小红书|微博|微信|公众号|github|linkedin|知乎|b站|bilibili|抖音|视频号|即刻|豆瓣|twitter|x\.com)(?:主页|链接|作品|账号|空间|二维码|qr|码)?[：:]\s*(\S+)/i
          );
          if (namedSocial) {
            const platform = namedSocial[1].toLowerCase();
            // 平台名标准化
            let label: string;
            if (platform === 'b站' || platform === 'bilibili') label = 'B站';
            else if (platform === 'x.com' || platform === 'twitter') label = 'X';
            else if (platform === 'github') label = 'GitHub';
            else if (platform === 'linkedin') label = 'LinkedIn';
            else if (platform === 'weibo') label = '微博';
            else if (platform === '公众号') label = '微信公众号';
            else label = namedSocial[1];

            const raw = namedSocial[2];
            const linkM = raw.match(/\[([^\]]+)\]\(([^)]+)\)/);
            const url = linkM ? linkM[2] : raw;
            if (!data.socialMedia.some((s) => s.url === url)) {
              data.socialMedia.push({ id: genId('social'), label, url });
            }
          }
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

  for (const line of lines) {
    const trimmed = line.trim();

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
      // 区分 "**项目名**"（行末是 **）和 "**标签：** 内容"（** 在行中）
      // 后者应该作为项目内容（bold label 段首），不是新项目
      const isHeaderAtLineEnd = line.trimEnd().endsWith('**');
      if (!isHeaderAtLineEnd) {
        buffer.push(line);
        continue;
      }

      let text = line;
      if (text.startsWith('**')) text = text.substring(2);
      text = text.replace(/\*+\s*$/, '').trim();

      // "**标签：**" 格式（极短标签）→ 作为内容
      if (isBoldLabel(text)) {
        buffer.push(line);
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
      // 6) "学校｜专业｜学位｜时间" （新格式 4 段）
      // 7) "**学校**｜**专业**｜**学位** ｜时间" （新格式加粗）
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

      // 分割学校/专业/学位：优先识别 3 段新格式 "学校｜专业｜学位"
      const parts = cleaned.split(/\s*[-–—|｜]\s*/);
      // major 默认空字符串：2 段旧格式（学校｜学位）下不会被写入
      let major = '';
      let school: string;
      let degree: string;
      if (parts.length >= 3) {
        // 3 段或以上：新格式 学校｜专业｜学位
        school = parts[0]?.trim() || '';
        major = parts[1]?.trim() || '';
        degree = parts.slice(2).join(' ').trim() || '';
      } else {
        // 2 段：旧格式 学校｜学位
        school = parts[0]?.trim() || '';
        degree = parts.slice(1).join(' ').trim() || '';
      }
      data.education.push({
        id: genId('edu'),
        school: school || '（无）',
        major,
        degree: degree || '（无）',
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