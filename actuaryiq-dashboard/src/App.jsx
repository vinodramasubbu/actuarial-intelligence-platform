import { useState, useEffect } from 'react'
import Papa from 'papaparse'
import Sidebar from './components/Sidebar'
import Dashboard from './components/Dashboard'
import ClaimsAnalysis from './components/ClaimsAnalysis'
import LossTriangle from './components/LossTriangle'
import ExposureAnalysis from './components/ExposureAnalysis'
import EconomicScenarios from './components/EconomicScenarios'
import ReinsuranceView from './components/ReinsuranceView'
import CapitalAnalysis from './components/CapitalAnalysis'
import Chat from './components/Chat'
import AgentChat from './components/AgentChat'
import './App.css'

function App() {
  const [activeView, setActiveView] = useState('dashboard')
  const [chatOpen, setChatOpen] = useState(false)
  const [agentChatOpen, setAgentChatOpen] = useState(false)
  const [data, setData] = useState({
    claims: [],
    triangle: [],
    exposure: [],
    economic: [],
    reinsurance: [],
    capital: []
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadCSV = async (filename) => {
      const response = await fetch(`/data/${filename}`)
      const text = await response.text()
      return new Promise((resolve) => {
        Papa.parse(text, {
          header: true,
          dynamicTyping: true,
          skipEmptyLines: true,
          complete: (results) => resolve(results.data)
        })
      })
    }

    const loadAllData = async () => {
      try {
        const [claims, triangle, exposure, economic, reinsurance, capital] = await Promise.all([
          loadCSV('claim_transactions.csv'),
          loadCSV('claims_triangle.csv'),
          loadCSV('policy_exposure.csv'),
          loadCSV('economic_scenarios.csv'),
          loadCSV('reinsurance_treaties.csv'),
          loadCSV('capital_rules.csv')
        ])
        setData({ claims, triangle, exposure, economic, reinsurance, capital })
        setLoading(false)
      } catch (error) {
        console.error('Error loading data:', error)
        setLoading(false)
      }
    }

    loadAllData()
  }, [])

  const renderView = () => {
    if (loading) {
      return (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading Actuary Dashboard...</p>
        </div>
      )
    }

    switch (activeView) {
      case 'dashboard':
        return <Dashboard data={data} />
      case 'claims':
        return <ClaimsAnalysis data={data.claims} />
      case 'triangle':
        return <LossTriangle data={data.triangle} />
      case 'exposure':
        return <ExposureAnalysis data={data.exposure} />
      case 'economic':
        return <EconomicScenarios data={data.economic} />
      case 'reinsurance':
        return <ReinsuranceView data={data.reinsurance} claims={data.claims} />
      case 'capital':
        return <CapitalAnalysis data={data.capital} triangle={data.triangle} />
      default:
        return <Dashboard data={data} />
    }
  }

  return (
    <div className="app">
      <Sidebar activeView={activeView} setActiveView={(view) => {
        if (view === 'actuary-iq') {
          setChatOpen(true)
          setAgentChatOpen(false)
        } else if (view === 'agent-chat') {
          setAgentChatOpen(true)
          setChatOpen(false)
        } else {
          setActiveView(view)
          setChatOpen(false)
          setAgentChatOpen(false)
        }
      }} />
      <main className="main-content">
        {renderView()}
      </main>
      
      {/* Chat Panel */}
      <Chat isOpen={chatOpen} onClose={() => {
        setChatOpen(false)
        setActiveView('dashboard')
      }} />
      
      {/* Agent Chat Panel */}
      <AgentChat isOpen={agentChatOpen} onClose={() => {
        setAgentChatOpen(false)
        setActiveView('dashboard')
      }} />
    </div>
  )
}

export default App
