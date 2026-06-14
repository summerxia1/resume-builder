/// <reference types="vite/client" />

declare module 'virtual:resumes' {
  export const resumeFiles: { name: string; content: string }[];
}