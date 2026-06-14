import React from 'react';

/**
 * 解析一行中的 **bold** 标记，渲染为 React 元素
 */
export function renderInline(text: string, keyPrefix = 't'): React.ReactNode {
  const regex = /\*\*([^*]+)\*\*/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let i = 0;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.substring(lastIndex, match.index));
    }
    parts.push(<strong key={`${keyPrefix}-${i++}`}>{match[1]}</strong>);
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) {
    parts.push(text.substring(lastIndex));
  }
  return parts.length > 0 ? parts : text;
}

/**
 * 将详情文本（多行）渲染为结构化 React 元素：
 * - "- xxx" 行作为 <li> 渲染
 * - 其他行作为 <p> 渲染
 * - 识别 "标签：xxx" 模式作为段首加粗
 * - **text** 渲染为 <strong>
 */
export function renderDetails(details: string, keyPrefix = 'd'): React.ReactNode {
  if (!details) return null;
  const lines = details.split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: React.ReactNode[] = [];
  let paraLines: string[] = [];

  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`${keyPrefix}-ul-${blocks.length}`} className="list-disc pl-5 space-y-0.5">
          {listItems}
        </ul>
      );
      listItems = [];
    }
  };

  const flushPara = () => {
    if (paraLines.length > 0) {
      blocks.push(
        <p key={`${keyPrefix}-p-${blocks.length}`} className="leading-relaxed">
          {paraLines.map((line, i) => (
            <React.Fragment key={i}>
              {i > 0 && <br />}
              {renderInline(line, `${keyPrefix}-p${blocks.length}-l${i}`)}
            </React.Fragment>
          ))}
        </p>
      );
      paraLines = [];
    }
  };

  let liIndex = 0;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flushList();
      flushPara();
      continue;
    }

    // bullet: "- xxx" 或 "• xxx"
    if (line.startsWith('- ') || line.startsWith('• ')) {
      flushPara();
      const text = line.replace(/^[-•]\s+/, '');
      listItems.push(
        <li key={`${keyPrefix}-li-${liIndex++}`}>{renderInline(text, `${keyPrefix}-li-${liIndex}`)}</li>
      );
    } else {
      flushList();
      paraLines.push(line);
    }
  }
  flushList();
  flushPara();

  return <>{blocks}</>;
}