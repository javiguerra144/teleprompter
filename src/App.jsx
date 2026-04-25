import { useCallback, useState } from 'react'
import { parseScript } from './parseScript.js'
import Teleprompter from './Teleprompter.jsx'

export default function App() {
  const [script,   setScript]   = useState(null)
  const [filename, setFilename] = useState('')
  const [error,    setError]    = useState('')
  const [dragging, setDragging] = useState(false)

  const loadFile = useCallback((file) => {
    if (!file) return
    if (!file.name.endsWith('.md')) {
      setError('Only .md files are accepted')
      return
    }
    setError('')
    const reader = new FileReader()
    reader.onload = (e) => {
      const parsed = parseScript(e.target.result)
      setFilename(file.name)
      setScript(parsed)
    }
    reader.readAsText(file)
  }, [])

  const onDrop = useCallback((e) => {
    e.preventDefault()
    setDragging(false)
    loadFile(e.dataTransfer.files[0])
  }, [loadFile])

  const onDragOver  = (e) => { e.preventDefault(); setDragging(true) }
  const onDragLeave = () => setDragging(false)
  const onFileInput = (e) => loadFile(e.target.files[0])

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
