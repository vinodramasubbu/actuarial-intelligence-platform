import { useState, useRef, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import './AgentChat.css'

const API_BASE = `${import.meta.env.VITE_API_BASE_URL || ''}/api`

// Agent mapping: @mention -> endpoint and display info
const AGENTS = {
  '@claims': {
    endpoint: '/agent/claims',
    name: 'ClaimSeverityBehaviorAgent',
    label: 'Claims',
    color: '#f59e0b',
    description: 'Severity trends, large loss analysis, segmentation'
  },
  '@capital': {
    endpoint: '/agent/capital',
    name: 'CapitalSolvencyAgent',
    label: 'Capital',
    color: '#8b5cf6',
    description: 'Capital adequacy, Solvency II, NAIC RBC'
  },
  '@reinsurance': {
    endpoint: '/agent/reinsurance',
    name: 'ReinsuranceImpactAgent',
    label: 'Reinsurance',
    color: '#06b6d4',
    description: 'Treaty analysis, cession ratios, tail risk'
  },
  '@reserves': {
    endpoint: '/agent/reserves',
    name: 'LossReservingIBNRAgent',
    label: 'Reserves',
    color: '#10b981',
    description: 'IBNR estimation, Chain Ladder, Bornhuetter-Ferguson'
  },
  '@economic': {
    endpoint: '/agent/economic',
    name: 'EconomicScenarioStressAgent',
    label: 'Economic',
    color: '#ef4444',
    description: 'Stress testing, inflation, interest rate sensitivity'
  },
  '@compliance': {
    endpoint: '/agent/compliance',
    name: 'ComplianceExplainabilityAgent',
    label: 'Compliance',
    color: '#3b82f6',
    description: 'Regulatory compliance, audit trail, documentation'
  },
  '@actuaryiq': {
    endpoint: '/agent/actuarial-iq',
    name: 'ActuarialRiskAndCapitalAgent',
    label: 'Actuary IQ Fabric',
    color: '#ec4899',
    description: 'Comprehensive risk assessment and capital modeling'
  },
  '@databricks': {
    endpoint: '/agent/actuarial-iq-databricks',
    name: 'ActuarialRiskAndCapitalAgentGenie',
    label: 'Actuary IQ DataBricks',
    color: '#fb923c',
    description: 'Advanced analytics and Databricks-powered modeling'
  }
}

function AgentChat({ isOpen, onClose }) {
  const [messages, setMessages] = useState([
    { 
      role: 'assistant', 
      content: `## Welcome to Agent Chat! 🎯

Talk directly to individual expert agents using **@ mentions**:

**Available Agents:**

• \`@actuaryiq\` → **Actuary IQ Fabric** — Comprehensive risk assessment & capital modeling

• \`@databricks\` → **Actuary IQ DataBricks** — Advanced analytics & Databricks-powered modeling

• \`@capital\` → **Capital Solvency** — Solvency II, RBC, capital adequacy

• \`@reserves\` → **Loss Reserving** — IBNR, Chain Ladder, reserve adequacy

• \`@reinsurance\` → **Reinsurance Impact** — Treaty analysis, tail risk

• \`@claims\` → **Claim Severity** — Severity trends, large loss analysis

• \`@economic\` → **Economic Stress** — Inflation, interest rates, stress testing

• \`@compliance\` → **Compliance** — Regulatory compliance, audit trail

---

**Example:** \`@databricks Calculate loss ratios by line of business and show projections\`

*Without an @ mention, your question goes to the full multi-agent system.*`,
      agent: null
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [activeAgent, setActiveAgent] = useState(null)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Parse input for @ mentions
  const parseInput = (text) => {
    const lowerText = text.toLowerCase()
    for (const [mention, agent] of Object.entries(AGENTS)) {
      if (lowerText.startsWith(mention + ' ') || lowerText === mention) {
        const query = text.substring(mention.length).trim()
        return { agent, mention, query }
      }
    }
    return { agent: null, mention: null, query: text }
  }

  // Update active agent hint as user types
  useEffect(() => {
    const { agent } = parseInput(input)
    setActiveAgent(agent)
  }, [input])

  const sendMessage = async () => {
    if (!input.trim() || loading) return

    const { agent, mention, query } = parseInput(input)
    
    // Determine endpoint
    const endpoint = agent ? `${API_BASE}${agent.endpoint}` : `${API_BASE}/analyze`
    const actualQuery = agent ? query : input

    if (agent && !actualQuery.trim()) {
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: `Please provide a question after ${mention}. For example:\n\n\`${mention} What are the key trends?\``,
        agent: null
      }])
      return
    }

    const userMessage = { 
      role: 'user', 
      content: input,
      agent: agent ? agent.label : 'Multi-Agent'
    }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: actualQuery })
      })

      const data = await response.json()
      
      if (data.error) {
        setMessages(prev => [...prev, { 
          role: 'assistant', 
          content: `**Error:** ${data.error}`,
          agent: agent ? agent.label : null
        }])
      } else {
        setMessages(prev => [...prev, { 
          role: 'assistant', 
          content: data.result,
          agent: agent ? agent.label : 'Multi-Agent'
        }])
      }
    } catch (error) {
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: `**Connection error:** ${error.message}\n\nMake sure the Azure Function is running (\`func start\`).`,
        agent: null
      }])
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

  const insertMention = (mention) => {
    setInput(mention + ' ')
    inputRef.current?.focus()
  }

  if (!isOpen) return null

  return (
    <div className="agent-chat-overlay">
      <div className="agent-chat-container">
        <div className="agent-chat-header">
          <div className="agent-chat-title">
            <span className="agent-chat-icon">🎯</span>
            <span>Agent Chat</span>
          </div>
          <button className="agent-chat-close" onClick={onClose}>×</button>
        </div>

        {/* Agent Quick Select */}
        <div className="agent-quick-select">
          {Object.entries(AGENTS).map(([mention, agent]) => (
            <button
              key={mention}
              className="agent-pill"
              style={{ '--agent-color': agent.color }}
              onClick={() => insertMention(mention)}
              title={agent.description}
            >
              {mention}
            </button>
          ))}
        </div>

        <div className="agent-chat-messages">
          {messages.map((msg, idx) => (
            <div key={idx} className={`agent-chat-message ${msg.role}`}>
              {msg.agent && (
                <div className="message-agent-badge" style={{ 
                  '--badge-color': AGENTS[`@${msg.agent.toLowerCase()}`]?.color || '#667eea'
                }}>
                  {msg.agent}
                </div>
              )}
              <div className="message-content markdown-body">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
              </div>
            </div>
          ))}
          {loading && (
            <div className="agent-chat-message assistant">
              {activeAgent && (
                <div className="message-agent-badge" style={{ '--badge-color': activeAgent.color }}>
                  {activeAgent.label}
                </div>
              )}
              <div className="message-content loading">
                <span className="dot"></span>
                <span className="dot"></span>
                <span className="dot"></span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Active Agent Indicator */}
        {activeAgent && (
          <div className="active-agent-indicator" style={{ '--agent-color': activeAgent.color }}>
            <span className="agent-dot"></span>
            Routing to <strong>{activeAgent.name}</strong>
          </div>
        )}

        <div className="agent-chat-input-container">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type @claims, @capital, @reserves... or ask without @ for multi-agent analysis"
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

export default AgentChat
