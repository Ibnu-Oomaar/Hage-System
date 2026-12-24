/*
 * A small renderer for the Markdown that the AI model returns. It builds React
 * elements only, so model output can never inject HTML.
 */
const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g

function inline(text) {
  return text.split(INLINE).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={index} className="rounded bg-card px-1 py-0.5 text-[0.9em]">
          {part.slice(1, -1)}
        </code>
      )
    }
    if (part.length > 2 && part.startsWith('*') && part.endsWith('*')) return <em key={index}>{part.slice(1, -1)}</em>
    return part
  })
}

const HEADING = /^\s{0,3}(#{1,6})\s+(.*)$/
const BULLET = /^(\s*)[-*•]\s+(.*)$/
const NUMBERED = /^(\s*)(\d+)[.)]\s+(.*)$/
const RULE = /^\s*([-*_])(\s*\1){2,}\s*$/
const TABLE_ROW = /^\s*\|.*\|\s*$/

const cells = (line) => line.trim().slice(1, -1).split('|').map((cell) => cell.trim())

function parse(source) {
  const lines = String(source || '').replace(/\r\n/g, '\n').split('\n')
  const blocks = []
  let index = 0

  while (index < lines.length) {
    const line = lines[index]

    if (!line.trim()) {
      index += 1
    } else if (line.trim().startsWith('```')) {
      const code = []
      index += 1
      while (index < lines.length && !lines[index].trim().startsWith('```')) code.push(lines[index++])
      index += 1
      blocks.push({ type: 'code', text: code.join('\n') })
    } else if (HEADING.test(line)) {
      const [, hashes, text] = line.match(HEADING)
      blocks.push({ type: 'heading', level: hashes.length, text })
      index += 1
    } else if (RULE.test(line)) {
      blocks.push({ type: 'rule' })
      index += 1
    } else if (TABLE_ROW.test(line)) {
      const rows = []
      while (index < lines.length && TABLE_ROW.test(lines[index])) rows.push(cells(lines[index++]))
      const body = rows.filter((row) => !row.every((cell) => /^:?-+:?$/.test(cell)))
      blocks.push({ type: 'table', head: body[0] || [], rows: body.slice(1) })
    } else if (BULLET.test(line) || NUMBERED.test(line)) {
      const ordered = NUMBERED.test(line)
      const pattern = ordered ? NUMBERED : BULLET
      const start = ordered ? Number(line.match(NUMBERED)[2]) : 1
      const items = []
      while (index < lines.length && pattern.test(lines[index])) {
        const match = lines[index].match(pattern)
        items.push({ indent: Math.floor(match[1].length / 2), text: match[match.length - 1] })
        index += 1
      }
      blocks.push({ type: ordered ? 'ordered' : 'bullets', items, start })
    } else {
      const paragraph = [line]
      index += 1
      while (
        index < lines.length &&
        lines[index].trim() &&
        ![HEADING, BULLET, NUMBERED, RULE, TABLE_ROW].some((pattern) => pattern.test(lines[index])) &&
        !lines[index].trim().startsWith('```')
      ) {
        paragraph.push(lines[index++])
      }
      blocks.push({ type: 'paragraph', text: paragraph.join(' ') })
    }
  }
  return blocks
}

export default function RichText({ children, className = '' }) {
  return (
    <div className={`space-y-3 break-words text-sm leading-7 ${className}`}>
      {parse(children).map((block, key) => {
        switch (block.type) {
          case 'heading':
            return (
              <h3 key={key} className={`pt-1 font-semibold ${block.level <= 2 ? 'text-lg' : 'text-base'}`}>
                {inline(block.text)}
              </h3>
            )
          case 'bullets':
          case 'ordered': {
            const List = block.type === 'ordered' ? 'ol' : 'ul'
            return (
              <List
                key={key}
                start={block.type === 'ordered' ? block.start : undefined}
                className={`space-y-1 pl-5 ${block.type === 'ordered' ? 'list-decimal' : 'list-disc'}`}
              >
                {block.items.map((item, itemKey) => (
                  <li key={itemKey} style={{ marginLeft: item.indent * 12 }}>
                    {inline(item.text)}
                  </li>
                ))}
              </List>
            )
          }
          case 'code':
            return (
              <pre key={key} className="overflow-x-auto rounded-lg border border-line bg-card p-3 text-xs">
                <code>{block.text}</code>
              </pre>
            )
          case 'table':
            return (
              <div key={key} className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr>
                      {block.head.map((cell, cellKey) => (
                        <th key={cellKey} className="border border-line px-3 py-2 font-semibold">
                          {inline(cell)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, rowKey) => (
                      <tr key={rowKey}>
                        {row.map((cell, cellKey) => (
                          <td key={cellKey} className="border border-line px-3 py-2 align-top">
                            {inline(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          case 'rule':
            return <hr key={key} className="border-line" />
          default:
            return <p key={key}>{inline(block.text)}</p>
        }
      })}
    </div>
  )
}
