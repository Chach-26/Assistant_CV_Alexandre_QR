import React from 'react';

interface RichMessageProps {
  text: string;
}

function renderInlineBold(line: string, keyPrefix: string): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold text-[#1A1917]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
  });
}

export function RichMessage({ text }: RichMessageProps) {
  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (indexKey: number) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`list-${indexKey}`} className="my-2 space-y-1.5 pl-4">
        {listItems.map((item, idx) => (
          <li
            key={`li-${indexKey}-${idx}`}
            className="relative pl-2 text-[15px] leading-[1.6] text-[#1A1917] before:absolute before:-left-3 before:top-[0.6em] before:h-1 before:w-1 before:rounded-full before:bg-[#1C3D5A]"
          >
            {renderInlineBold(item, `li-${indexKey}-${idx}`)}
          </li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim();
    const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
    const numberedMatch = trimmed.match(/^\d+\.\s+(.*)$/);

    if (bulletMatch) {
      listItems.push(bulletMatch[1]);
      return;
    }

    if (numberedMatch) {
      listItems.push(numberedMatch[1]);
      return;
    }

    flushList(index);

    if (trimmed.length === 0) {
      return;
    }

    blocks.push(
      <p key={`p-${index}`} className="text-[15px] leading-[1.65] text-[#1A1917] not-last:mb-2.5">
        {renderInlineBold(trimmed, `p-${index}`)}
      </p>
    );
  });

  flushList(lines.length);

  return <div>{blocks}</div>;
}
