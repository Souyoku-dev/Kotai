// Renders an answer's light formatting: paragraphs, "- " bullet lists,
// "### " headings and **bold**, with {{F1}} fact slots as verified chips.
// No markdown package: answers only ever use these few forms.
import type { ReactNode } from "react";
import type { Fact } from "@/lib/mock/ask";
import { FactChip } from "@/components/ask/fact-chip";

type Block =
  | { kind: "p"; text: string }
  | { kind: "h"; text: string }
  | { kind: "ul"; items: string[] };

const BULLET = /^\s*(?:[-*•]|\d+[.)])\s+/;

function toBlocks(answer: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  let list: string[] | null = null;

  const flush = () => {
    if (para.length) blocks.push({ kind: "p", text: para.join(" ") });
    if (list) blocks.push({ kind: "ul", items: list });
    para = [];
    list = null;
  };

  for (const raw of answer.split("\n")) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    if (/^#{1,6}\s+/.test(line)) {
      flush();
      blocks.push({ kind: "h", text: line.replace(/^#{1,6}\s+/, "").replace(/\*\*/g, "") });
      continue;
    }
    if (BULLET.test(line)) {
      if (para.length) {
        blocks.push({ kind: "p", text: para.join(" ") });
        para = [];
      }
      list = list ?? [];
      list.push(line.replace(BULLET, ""));
      continue;
    }
    if (list) {
      // A plain line right after a list item continues that item.
      list[list.length - 1] += ` ${line}`;
      continue;
    }
    para.push(line);
  }
  flush();
  return blocks;
}

function inline(text: string, facts: Map<string, Fact>, key: string): ReactNode[] {
  return text.split(/(\{\{[^}]+\}\}|\*\*[^*]+\*\*)/g).map((part, i) => {
    const k = `${key}-${i}`;
    const slot = /^\{\{\s*([^}\s]+)\s*\}\}$/.exec(part);
    if (slot) {
      const fact = facts.get(slot[1]);
      return fact ? <FactChip key={k} fact={fact} /> : <span key={k}>{part}</span>;
    }
    const bold = /^\*\*([^*]+)\*\*$/.exec(part);
    if (bold) return <strong key={k}>{inline(bold[1], facts, k)}</strong>;
    return <span key={k}>{part}</span>;
  });
}

export function AnswerText({ answer, facts }: { answer: string; facts: Fact[] }) {
  const factMap = new Map(facts.map((f) => [f.id, f]));
  return (
    <div className="ask-prose">
      {toBlocks(answer).map((b, i) => {
        const key = `b${i}`;
        if (b.kind === "h") return <h3 key={key}>{inline(b.text, factMap, key)}</h3>;
        if (b.kind === "ul")
          return (
            <ul key={key}>
              {b.items.map((it, j) => (
                <li key={`${key}-${j}`}>{inline(it, factMap, `${key}-${j}`)}</li>
              ))}
            </ul>
          );
        return <p key={key}>{inline(b.text, factMap, key)}</p>;
      })}
    </div>
  );
}

/** The answer as plain text, for copying: slots become their values. */
export function answerPlainText(answer: string, facts: Fact[]): string {
  const map = new Map(facts.map((f) => [f.id, f]));
  return answer
    .replace(/\{\{\s*([^}\s]+)\s*\}\}/g, (_, id: string) => {
      const f = map.get(id);
      return f ? `${f.value}${f.unit ? ` ${f.unit}` : ""}` : "";
    })
    .replace(/\*\*/g, "")
    .replace(/^#{1,6}\s+/gm, "");
}
