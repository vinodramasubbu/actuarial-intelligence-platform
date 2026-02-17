import { useState, useRef, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import './Chat.css'

const API_BASE = import.meta.env.VITE_API_BASE_URL || ''
const API_URL = `${API_BASE}/api/agent/actuarial-iq`

const TOOL_ICONS = {
  file_search: { icon: '📁', label: 'File Search' },
  code_interpreter: { icon: '🐍', label: 'Code Interpreter' },
  web_search: { icon: '🌐', label: 'Web Search' },
  function_call: { icon: '⚡', label: 'Function Call' },
  fabric_data_agent: { icon: '🔷', label: 'Fabric Data Agent' },
  memory: { icon: '🧠', label: 'Memory' },
}

function TreeNode({ label, value, depth = 0 }) {
  const [expanded, setExpanded] = useState(depth < 2)

  if (value === null || value === undefined) return null

  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return (
      <div className="tree-leaf" style={{ paddingLeft: depth * 16 }}>
        {label && <span className="tree-key">{label}: </span>}
        <span className="tree-value">{String(value)}</span>
      </div>
    )
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return (
      <div className="tree-leaf" style={{ paddingLeft: depth * 16 }}>
        {label && <span className="tree-key">{label}: </span>}
        <span className="tree-value empty">[]</span>
      </div>
    )
    return (
      <div className="tree-branch" style={{ paddingLeft: depth * 16 }}>
        <div className="tree-toggle" onClick={() => setExpanded(!expanded)}>
          <span className={`tree-arrow ${expanded ? 'open' : ''}`}>▶</span>
          <span className="tree-key">{label}</span>
          <span className="tree-count">[{value.length}]</span>
        </div>
        {expanded && (
          <div className="tree-children">
            {value.map((item, i) => (
              <TreeNode key={i} label={`[${i}]`} value={item} depth={depth + 1} />
            ))}
          </div>
        )}
      </div>
    )
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value)
    return (
      <div className="tree-branch" style={{ paddingLeft: depth * 16 }}>
        <div className="tree-toggle" onClick={() => setExpanded(!expanded)}>
          <span className={`tree-arrow ${expanded ? 'open' : ''}`}>▶</span>
          <span className="tree-key">{label}</span>
        </div>
        {expanded && (
          <div className="tree-children">
            {entries.map(([k, v]) => (
              <TreeNode key={k} label={k} value={v} depth={depth + 1} />
            ))}
          </div>
        )}
      </div>
    )
  }

  return null
}

function ToolCallsPanel({ toolCalls }) {
  const [expandedTool, setExpandedTool] = useState(null)

  if (!toolCalls || toolCalls.length === 0) return null

  const renderToolContent = (tc) => {
    switch (tc.type) {
      case 'code_interpreter':
        return (
          <div className="tool-content-rich">
            {tc.code && (
              <div className="tool-section">
                <div className="tool-section-label">Code</div>
                <pre className="tool-code-block">{tc.code}</pre>
              </div>
            )}
            {tc.status && <div className="tool-status">Status: {tc.status}</div>}
            {tc.outputs && tc.outputs.length > 0 && (
              <div className="tool-section">
                <div className="tool-section-label">Output</div>
                {tc.outputs.map((o, i) => (
                  <div key={i} className="tool-output-item">
                    {o.type === 'image' ? (
                      <span className="tool-image-badge">📊 Image generated (file: {o.image_file_id})</span>
                    ) : (
                      <pre className="tool-output-text">{o.text || o.logs || '(empty)'}</pre>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )

      case 'fabric_data_agent':
        return (
          <div className="tool-content-rich">
            {tc.status && <div className="tool-status">Status: {tc.status}</div>}
            {tc.subtype === 'call' && tc.query && (
              <div className="tool-section">
                <div className="tool-section-label">Query sent to Fabric</div>
                <pre className="tool-code-block">{tc.query}</pre>
              </div>
            )}
            {tc.subtype === 'output' && tc.documents && tc.documents.length > 0 ? (
              tc.documents.map((doc, i) => (
                <div key={i} className="tool-section">
                  <div className="tool-section-label">Document {i + 1}</div>
                  <div className="tool-fabric-content markdown-body">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{doc.content}</ReactMarkdown>
                  </div>
                </div>
              ))
            ) : tc.raw ? (
              <div className="tool-section">
                <div className="tool-section-label">Raw Output</div>
                <pre className="tool-output-text">{tc.raw}</pre>
              </div>
            ) : null}
          </div>
        )

      case 'memory':
        return (
          <div className="tool-content-rich">
            {tc.status && <div className="tool-status">Status: {tc.status}</div>}
            {tc.memories && tc.memories.length > 0 ? (
              tc.memories.map((m, i) => (
                <div key={i} className="tool-section">
                  <div className="tool-section-label">Memory {i + 1}</div>
                  <div className="tool-fabric-content markdown-body">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{m}</ReactMarkdown>
                  </div>
                </div>
              ))
            ) : (
              <div className="tool-status">No memories retrieved</div>
            )}
          </div>
        )

      case 'file_search':
        return (
          <div className="tool-content-rich">
            {tc.results && tc.results.length > 0 ? (
              tc.results.map((r, i) => (
                <div key={i} className="tool-section">
                  <div className="tool-section-label">
                    {r.filename || `Result ${i + 1}`}
                    {r.score && <span className="tool-score"> (score: {r.score.toFixed(3)})</span>}
                  </div>
                  <pre className="tool-output-text">{r.text || '(no text)'}</pre>
                </div>
              ))
            ) : (
              <div className="tool-status">No results</div>
            )}
          </div>
        )

      case 'web_search':
        return (
          <div className="tool-content-rich">
            <div className="tool-status">Status: {tc.status || 'completed'}</div>
          </div>
        )

      default:
        // Fallback to tree view for unknown types
        return (
          <div className="tool-tree-body">
            {Object.entries(tc)
              .filter(([k]) => k !== 'type')
              .map(([k, v]) => (
                <TreeNode key={k} label={k} value={v} depth={0} />
              ))}
          </div>
        )
    }
  }

  return (
    <div className="tool-calls-container">
      <div className="tool-icons-bar">
        {toolCalls.map((tc, idx) => {
          const info = TOOL_ICONS[tc.type] || { icon: '🔧', label: tc.type }
          const isActive = expandedTool === idx
          // Add subtype suffix for fabric calls
          let label = info.label
          if (tc.type === 'fabric_data_agent' && tc.subtype === 'call') label = 'Fabric Query'
          if (tc.type === 'fabric_data_agent' && tc.subtype === 'output') label = 'Fabric Result'
          return (
            <button
              key={idx}
              className={`tool-icon-btn ${isActive ? 'active' : ''}`}
              onClick={() => setExpandedTool(isActive ? null : idx)}
              title={label}
            >
              <span className="tool-btn-icon">{info.icon}</span>
              <span className="tool-btn-label">{label}</span>
            </button>
          )
        })}
      </div>
      {expandedTool !== null && toolCalls[expandedTool] && (
        <div className="tool-tree-panel">
          <div className="tool-tree-header">
            <span>{(TOOL_ICONS[toolCalls[expandedTool].type] || { icon: '🔧' }).icon} {(TOOL_ICONS[toolCalls[expandedTool].type] || { label: toolCalls[expandedTool].type }).label}</span>
            <button className="tool-tree-close" onClick={() => setExpandedTool(null)}>×</button>
          </div>
          {renderToolContent(toolCalls[expandedTool])}
        </div>
      )}
    </div>
  )
}

function Chat({ isOpen, onClose }) {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hello! I\'m Actuary IQ Fabric - your comprehensive actuarial risk and capital expert. Ask me about risk assessment, capital modeling, stress testing, risk appetite, and enterprise risk management.' }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async () => {
    if (!input.trim() || loading) return

    const userMessage = { role: 'user', content: input }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: input })
      })

      if (!response.ok) {
        const text = await response.text()
        throw new Error(`${response.status} ${response.statusText}: ${text.slice(0, 200)}`)
      }

      const data = await response.json()
      
      if (data.error) {
        setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${data.error}` }])
      } else {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: data.result,
          toolCalls: data.tool_calls || []
        }])
      }
    } catch (error) {
      setMessages(prev => [...prev, { role: 'assistant', content: `Connection error: ${error.message}. Make sure the Azure Function is running.` }])
    } finally {
      setLoading(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  if (!isOpen) return null

  return (
    <div className="chat-overlay">
      <div className="chat-container">
        <div className="chat-header">
          <div className="chat-title">
            <span className="chat-icon">🤖</span>
            <span>Actuary IQ Fabric</span>
          </div>
          <button className="chat-close" onClick={onClose}>×</button>
        </div>

        <div className="chat-messages">
          {messages.map((msg, idx) => (
            <div key={idx} className={`chat-message ${msg.role}`}>
              <div className="message-content markdown-body">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
              </div>
              {msg.role === 'assistant' && msg.toolCalls && msg.toolCalls.length > 0 && (
                <ToolCallsPanel toolCalls={msg.toolCalls} />
              )}
            </div>
          ))}
          {loading && (
            <div className="chat-message assistant">
              <div className="message-content loading">
                <span className="dot"></span>
                <span className="dot"></span>
                <span className="dot"></span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="chat-input-container">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask about risk assessment, capital modeling, stress testing, risk appetite..."
            disabled={loading}
            rows={2}
          />
          <button onClick={sendMessage} disabled={loading || !input.trim()}>
            Send
          </button>
        </div>
      </div>
    </div>
  )
}

export default Chat
