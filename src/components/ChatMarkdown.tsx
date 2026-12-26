"use client";

import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

interface ChatMarkdownProps {
  content: string;
}

const markdownComponents: Components = {
  h1: ({ children }) => (
    <h1 className="mb-1.5 mt-3 text-base font-semibold tracking-tight text-[#111827] first:mt-0">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="mb-1.5 mt-3 text-sm font-semibold tracking-tight text-[#111827] first:mt-0">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="mb-1.5 mt-3 text-sm font-semibold tracking-tight text-[#111827] first:mt-0">
      {children}
    </h3>
  ),
  p: ({ children }) => (
    <p className="my-1.5 text-[14.5px] leading-relaxed text-[#1F2937] first:mt-0 last:mb-0">
      {children}
    </p>
  ),
  strong: ({ children }) => (
    <strong className="font-semibold text-[#111827] tabular-nums">
      {children}
    </strong>
  ),
  em: ({ children }) => (
    <em className="italic text-[#344054]">{children}</em>
  ),
  ul: ({ children }) => (
    <ul className="my-2 list-disc space-y-1 pl-5 text-[14.5px] leading-relaxed text-[#1F2937]">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="my-2 list-decimal space-y-1 pl-5 text-[14.5px] leading-relaxed text-[#1F2937]">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="pl-0.5 marker:text-[#4F46E5]">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="my-2 rounded-r-lg border-l-2 border-[#4F46E5] bg-[#EEF2FF]/50 py-1.5 pl-3 pr-2 text-[13.5px] text-[#344054]">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-3 border-[#E4E7EC]" />,
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-[#4F46E5] underline decoration-[#4F46E5]/40 underline-offset-2 hover:decoration-[#4F46E5]"
    >
      {children}
    </a>
  ),
  code: ({ className, children }) => {
    const isBlock = Boolean(className?.includes("language-"));
    if (isBlock) {
      return (
        <code className="block overflow-x-auto rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] p-3 font-mono text-[12.5px] leading-relaxed text-[#111827]">
          {children}
        </code>
      );
    }
    return (
      <code className="rounded-md bg-[#F3F4F6] px-1.5 py-0.5 font-mono text-[12.5px] font-medium text-[#111827] tabular-nums">
        {children}
      </code>
    );
  },
  pre: ({ children }) => <pre className="my-2 overflow-x-auto">{children}</pre>,
  table: ({ children }) => (
    <div className="my-2.5 w-full overflow-x-auto rounded-xl border border-[#E4E7EC] bg-white">
      <table className="w-full min-w-[280px] border-collapse text-left text-[13px] tabular-nums">
        {children}
      </table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="border-b border-[#E4E7EC] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#475467]">
      {children}
    </thead>
  ),
  tbody: ({ children }) => (
    <tbody className="divide-y divide-[#F2F4F7]">{children}</tbody>
  ),
  tr: ({ children }) => <tr className="hover:bg-[#FAFAFB]">{children}</tr>,
  th: ({ children }) => (
    <th className="whitespace-nowrap px-3 py-2 font-semibold text-[#344054]">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="px-3 py-2 text-[#1F2937] tabular-nums">{children}</td>
  ),
};

export function ChatMarkdown({ content }: ChatMarkdownProps) {
  return (
    <div className="min-w-0 max-w-full break-words font-sans">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
