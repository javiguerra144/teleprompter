import { useCallback, useState } from 'react'
import { parseScript } from './parseScript.js'
import Teleprompter from './Teleprompter.jsx'

export default function App() {
  const [script,   setScript]   = useState(null)
  const [filename, setFilename] = useState('')
  const [error,    setError]    = useState('')
  const [dragging, setDragging] = useState(false)
  const [sourceUrl, setSourceUrl] = useState('')
  const [loading, setLoading] = useState(false)

  const applyScript = useCallback((markdown, name) => {
    const parsed = parseScript(markdown)
    setFilename(name)
    setScript(parsed)
  }, [])

  const loadFile = useCallback((file) => {
    if (!file) return
    if (!file.name.endsWith('.md')) {
      setError('Only .md files are accepted')
      return
    }
    setError('')
    const reader = new FileReader()
    reader.onload = (e) => {
      applyScript(e.target.result, file.name)
    }
    reader.readAsText(file)
  }, [applyScript])

  const loadUrl = useCallback(async () => {
    const nextUrl = sourceUrl.trim()
    if (!nextUrl) {
      setError('Enter a markdown URL')
      return
    }

    let resolvedUrl
    try {
      resolvedUrl = new URL(nextUrl)
    } catch {
      setError('Enter a valid absolute URL')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await fetch(resolvedUrl)
      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`)
      }

      const markdown = await response.text()
      applyScript(markdown, resolvedUrl.href)
    } catch (err) {
      setError(err.message || 'Could not load the markdown URL')
    } finally {
      setLoading(false)
    }
  }, [applyScript, sourceUrl])

  const onDrop = useCallback((e) => {
    e.preventDefault()
    setDragging(false)
    loadFile(e.dataTransfer.files[0])
  }, [loadFile])

  const onDragOver  = (e) => { e.preventDefault(); setDragging(true) }
  const onDragLeave = () => setDragging(false)
  const onFileInput = (e) => loadFile(e.target.files[0])
  const onUrlSubmit = (e) => {
    e.preventDefault()
    loadUrl()
  }

  if (script) {
    return (
      <Teleprompter
        script={script}
        filename={filename}
        onBack={() => setScript(null)}
      />
    )
  }

  return (
    <div className="dropzone-page">
      <div
        className={`dropzone ${dragging ? 'dropzone--over' : ''}`}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
      >
        <div className="dropzone-icon">📄</div>
        <p className="dropzone-title">Drop your script here</p>
        <p className="dropzone-sub">Markdown file (.md)</p>
        <label className="dropzone-btn">
          Browse file
          <input type="file" accept=".md" onChange={onFileInput} hidden />
        </label>
        <div className="dropzone-divider">or</div>
        <form className="dropzone-url" onSubmit={onUrlSubmit}>
          <input
            className="dropzone-input"
            type="url"
            inputMode="url"
            placeholder="https://example.com/script.md"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
          />
          <button className="dropzone-btn" type="submit" disabled={loading}>
            {loading ? 'Loading…' : 'Load URL'}
          </button>
        </form>
        {error && <p className="dropzone-error">{error}</p>}
      </div>

      <div className="dropzone-hints">
        <table className="hints-table">
          <tbody>
            <tr><td><code># H1</code></td><td>Document title</td></tr>
            <tr><td><code>## H2</code></td><td>Section</td></tr>
            <tr><td><code>### H3</code></td><td>Subsection</td></tr>
            <tr><td><code>#### H4</code></td><td>Collapsible note</td></tr>
            <tr><td><code>```code```</code></td><td>Code block</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}
