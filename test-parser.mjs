// 测试解析器在两个简历文件上的表现
import fs from 'fs';
import { parseMarkdownToResume } from './src/markdownParser.ts';

const files = [
  '/Users/xiaxue/Nutstore Files/obsidian/简历相关/简历撰写/得到产品运营简历.md',
  '/Users/xiaxue/Nutstore Files/obsidian/简历相关/简历撰写/用户运营岗位简历初版.md',
];

for (const path of files) {
  const md = fs.readFileSync(path, 'utf-8');
  const name = path.split('/').pop();
  console.log('\n========================================');
  console.log('📄 ' + name);
  console.log('========================================');
  const data = parseMarkdownToResume(md);
  console.log('姓名:', data.name);
  console.log('求职意向:', data.intent);
  console.log('年龄:', data.age || '(空)');
  console.log('电话:', data.phone, '| 邮箱:', data.email);
  console.log('城市:', data.city);
  console.log('社媒 (' + data.socialMedia.length + ' 条):', data.socialMedia.map((s) => `${s.label}=${s.url}`).join(' | ') || '(无)');
  console.log('---');
  console.log('【个人优势】(长度 ' + data.summary.length + ' 字符)');
  console.log(data.summary ? data.summary.split('\n').slice(0, 2).join('\n') : '(空)');
  console.log('---');
  console.log('【工作经历】共 ' + data.experience.length + ' 条');
  data.experience.forEach((e, i) => {
    console.log(`  ${i + 1}. ${e.company} | ${e.role} | ${e.time}`);
    console.log(`     详情 (${e.details.length} 字符): ${e.details.split('\n')[0]?.substring(0, 60)}...`);
  });
  console.log('---');
  console.log('【项目经历】共 ' + data.projects.length + ' 条');
  data.projects.forEach((p, i) => {
    console.log(`  ${i + 1}. ${p.name}`);
    console.log(`     详情 (${p.details.length} 字符): ${p.details.split('\n')[0]?.substring(0, 60)}...`);
  });
  console.log('---');
  console.log('【教育背景】共 ' + data.education.length + ' 条');
  data.education.forEach((e, i) => {
    console.log(`  ${i + 1}. ${e.school} | ${e.major || '(无专业)'} | ${e.degree} | ${e.time || '(无时间)'}`);
  });
  console.log('---');
  console.log('【技能】共 ' + data.skills.length + ' 条');
  data.skills.forEach((s, i) => {
    console.log(`  ${i + 1}. ${s.category}: ${s.details}`);
  });
  console.log('---');
  console.log('【Section 顺序】', data.sectionOrder.join(' → '));
}
