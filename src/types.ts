export type SectionType = 'summary' | 'experience' | 'projects' | 'education' | 'skills';

export interface Experience {
  id: string;
  company: string;
  role: string;
  time: string;
  details: string;
}

export interface Project {
  id: string;
  name: string;
  details: string;
}

export interface Education {
  id: string;
  school: string;
  degree: string;
  time: string;
}

export interface Skill {
  id: string;
  category: string;
  details: string;
}

export interface ResumeData {
  name: string;
  intent: string;
  phone: string;
  email: string;
  city: string;
  avatar: string;
  summary: string;
  experience: Experience[];
  projects: Project[];
  education: Education[];
  skills: Skill[];
  /**
   * 按 markdown 出现顺序排列的 section 列表。
   * 预览组件会按这个顺序渲染各个区块。
   */
  sectionOrder: SectionType[];
}