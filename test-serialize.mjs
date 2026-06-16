import { parseMarkdownToResume } from './src/markdownParser.ts';
import { serializeResumeToMarkdown } from './src/markdownSerializer.ts';
import fs from 'fs';

const path = '/Users/xiaxue/Nutstore Files/obsidian/简历相关/简历撰写/得到产品运营简历.md';
const original = fs.readFileSync(path, 'utf-8');
const data = parseMarkdownToResume(original);
const serialized = serializeResumeToMarkdown(data);

console.log('========== 原始文件 (前 500 字符) ==========');
console.log(original.substring(0, 500));
console.log('...');
console.log('========== 序列化输出 (前 500 字符) ==========');
console.log(serialized.substring(0, 500));
console.log('...');
console.log('========== 统计 ==========');
console.log(`原始：${original.length} 字符 / ${original.split('\n').length} 行`);
console.log(`序列化：${serialized.length} 字符 / ${serialized.split('\n').length} 行`);