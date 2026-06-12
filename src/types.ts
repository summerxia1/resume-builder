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
}