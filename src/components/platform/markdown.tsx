import { Fragment } from 'react'

// A small Markdown reader for library files (SKILL.md and the like): headings, paragraphs,
// bulleted and numbered lists, fenced code, block quotes, rules, **bold**, *italic* and `code`.
// It builds React elements only (no HTML is injected), so file content can never run as markup.

type Block =
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'para'; text: string }
  | { kind: 'list'; ordered: boolean; items: string[] }
  | { kind: 'code'; lang: string; text: string }
  | { kind: 'quote'; text: string }
  | { kind: 'rule' }

function parse(source: string): Block[] {
  const lines = source.replace(/\r\n/g, '\n').split('\n')
  const blocks: Block[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (/^```/.test(line)) {
      const lang = line.slice(3).trim()
      const body: string[] = []
      i++
      while (i < lines.length && !/^```/.test(lines[i])) body.push(lines[i++])
      i++
      blocks.push({ kind: 'code', lang, text: body.join('\n') })
      continue
    }
    const heading = line.match(/^(#{1,6})\s+(.*)$/)
    if (heading) {
      blocks.push({ kind: 'heading', level: heading[1].length, text: heading[2] })
      i++
      continue
    }
    if (/^\s*(---|\*\*\*)\s*$/.test(line)) {
      blocks.push({ kind: 'rule' })
      i++
      continue
    }
    if (/^\s*([-*+]|\d+[.)])\s+/.test(line)) {
      const ordered = /^\s*\d+[.)]/.test(line)
      const items: string[] = []
      while (i < lines.length && /^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*([-*+]|\d+[.)])\s+/, ''))
        i++
        // Indented continuation lines belong to the item above.
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) items[items.length - 1] += ` ${lines[i++].trim()}`
      }
      blocks.push({ kind: 'list', ordered, items })
      continue
    }
    if (/^>\s?/.test(line)) {
      const body: string[] = []
      while (i < lines.length && /^>\s?/.test(lines[i])) body.push(lines[i++].replace(/^>\s?/, ''))
      blocks.push({ kind: 'quote', text: body.join(' ') })
      continue
    }
    if (line.trim() === '') {
      i++
      continue
    }
    const body: string[] = []
    while (i < lines.length && lines[i].trim() !== '' && !/^(#{1,6}\s|```|>|\s*([-*+]|\d+[.)])\s+)/.test(lines[i])) body.push(lines[i++].trim())
    blocks.push({ kind: 'para', text: body.join(' ') })
  }
  return blocks
}

/** `code`, **bold** and *italic* inside a line. */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g)
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith('`') && p.endsWith('`') && p.length > 1) return <code key={i} className="rounded bg-muted px-1 py-0.5 font-mono text-[0.8125rem]">{p.slice(1, -1)}</code>
        if (p.startsWith('**') && p.endsWith('**') && p.length > 3) return <strong key={i} className="font-medium">{p.slice(2, -2)}</strong>
        if (p.startsWith('*') && p.endsWith('*') && p.length > 2) return <em key={i}>{p.slice(1, -1)}</em>
        return <Fragment key={i}>{p}</Fragment>
      })}
    </>
  )
}

const HEADING = ['text-section', 'text-section', 'text-item', 'text-item', 'text-body font-medium', 'text-body font-medium']

export function Markdown({ source, className }: { source: string; className?: string }) {
  return (
    <div className={className}>
      {parse(source).map((b, i) => {
        const first = i === 0 ? 'mt-0' : ''
        switch (b.kind) {
          case 'heading': {
            const Tag = `h${Math.min(b.level + 1, 6)}` as 'h2'
            return <Tag key={i} className={`${HEADING[b.level - 1]} ${first || (b.level <= 2 ? 'mt-7' : 'mt-5')} mb-2`}><Inline text={b.text} /></Tag>
          }
          case 'para':
            return <p key={i} className={`${first || 'mt-3'} text-body text-pretty`}><Inline text={b.text} /></p>
          case 'list': {
            const List = b.ordered ? 'ol' : 'ul'
            return (
              <List key={i} className={`${first || 'mt-3'} flex flex-col gap-1.5 pl-5 text-body ${b.ordered ? 'list-decimal' : 'list-disc'} marker:text-muted-foreground`}>
                {b.items.map((item, j) => <li key={j} className="pl-1"><Inline text={item} /></li>)}
              </List>
            )
          }
          case 'code':
            return <pre key={i} className={`${first || 'mt-3'} overflow-x-auto rounded-block bg-muted p-4 font-mono text-meta whitespace-pre`}>{b.text}</pre>
          case 'quote':
            return <blockquote key={i} className={`${first || 'mt-3'} border-l-2 border-primary/40 pl-4 text-body text-muted-foreground`}><Inline text={b.text} /></blockquote>
          case 'rule':
            return <hr key={i} className="my-6 border-border" />
        }
      })}
    </div>
  )
}
