import { 
  LayoutDashboard, 
  FileText, 
  Triangle, 
  Shield, 
  TrendingUp, 
  Umbrella, 
  Landmark,
  Activity,
  MessageSquareText,
  AtSign
} from 'lucide-react'
import './Sidebar.css'

const menuItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'claims', label: 'Claims Analysis', icon: FileText },
  { id: 'triangle', label: 'Loss Triangles', icon: Triangle },
  { id: 'exposure', label: 'Exposure & Policy', icon: Shield },
  { id: 'economic', label: 'Economic Scenarios', icon: TrendingUp },
  { id: 'reinsurance', label: 'Reinsurance', icon: Umbrella },
  { id: 'capital', label: 'Capital & Solvency', icon: Landmark },
  { id: 'actuary-iq', label: 'Actuary IQ', icon: MessageSquareText },
  { id: 'agent-chat', label: 'Agent Chat', icon: AtSign },
]

function Sidebar({ activeView, setActiveView }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <Activity size={28} className="logo-icon" />
        <div className="logo-text">
          <span className="logo-title">Actuary Dashboard</span>
          <span className="logo-subtitle">Insurance Analytics</span>
        </div>
      </div>
      
      <nav className="sidebar-nav">
        <ul>
          {menuItems.map((item) => {
            const Icon = item.icon
            return (
              <li key={item.id}>
                <button
                  className={`nav-item ${activeView === item.id ? 'active' : ''}`}
                  onClick={() => setActiveView(item.id)}
                >
                  <Icon size={20} />
                  <span>{item.label}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </nav>
      
      <div className="sidebar-footer">
        <div className="data-info">
          <span className="info-label">Dataset Period</span>
          <span className="info-value">2015 - 2024</span>
        </div>
        <div className="data-info">
          <span className="info-label">Last Updated</span>
          <span className="info-value">Jan 2026</span>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar
