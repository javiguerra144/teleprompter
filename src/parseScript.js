import { marked } from 'marked'

/**
 * Parses any markdown file into a flat list of typed blocks.
 *
 * H1  → document title (returned as `title`)
 * H2  → section divider   { type: 'section',    text }
 * H3  → subsection marker { type: 'subsection', text }
 * H4  → collapsible note  { type: 'note',       title, html } — all content
 *        until the next heading at depth ≤ 4 is captured inside
 * code block → { type: 'code', lang, code }
 * everything else (paragraph, list, blockquote, table) → { type: 'prose', html }
 */
export function parseScript(markdown) {
  const tokens = marked.lexer(markdown)

  let docTitle = ''
  const blocks = []
  let noteBuf = null   // { title, rawParts[] } — open H4 block being collected

  function flushNote() {
    if (!noteBuf) return
    const html = noteBuf.rawParts.length
      ? marked.parse(noteBuf.rawParts.join('\n'))
      : ''
    blocks.push({ type: 'note', title: noteBuf.title, html })
    noteBuf = null
  }

  for (const tok of tokens) {
    switch (tok.type) {
      case 'heading': {
        if (tok.depth === 1) {
          docTitle = tok.text
          break
        }
        if (tok.depth === 4) {
          flushNote()
          noteBuf = { title: tok.text, rawParts: [] }
          break
        }
        // H2, H3, H5, H6 — close any open note first
        flushNote()
        if (tok.depth === 2) blocks.push({ type: 'section',    text: tok.text })
        else                  blocks.push({ type: 'subsection', text: tok.text })
        break
      }

      case 'code':
        if (noteBuf) {
          noteBuf.rawParts.push(tok.raw)
        } else {
          blocks.push({ type: 'code', lang: tok.lang || '', code: tok.text })
        }
        break

      case 'paragraph':
      case 'list':
      case 'blockquote':
      case 'table':
        if (noteBuf) {
          noteBuf.rawParts.push(tok.raw)
        } else {
          blocks.push({ type: 'prose', html: marked.parse(tok.raw) })
        }
        break

      case 'space':
      case 'hr':
        break

      default:
        if (noteBuf && tok.raw) noteBuf.rawParts.push(tok.raw)
    }
  }

  flushNote()

  return { title: docTitle, blocks }
}
