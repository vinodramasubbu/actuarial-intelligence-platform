import { useMemo, useState } from 'react'
import { 
  BarChart, Bar, LineChart, Line, AreaChart, Area, ComposedChart,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  Cell
} from 'recharts'
import { Landmark, Shield, AlertTriangle, TrendingUp } from 'lucide-react'

const formatCurrency = (value) => {
  if (value >= 1000000000) return `$${(value / 1000000000).toFixed(1)}B`
  if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`
  if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`
  return `$${value}`
}

function CapitalAnalysis({ data, triangle }) {
  const [selectedFramework, setSelectedFramework] = useState('all')

  const frameworks = useMemo(() => data || [], [data])
  
  // Get latest reserve data from triangle
  const reserveData = useMemo(() => {
    if (!triangle.length) return []
    
    const latestByYear = {}
    triangle.forEach(row => {
      const year = row.accident_year
      if (!latestByYear[year] || row.development_month > latestByYear[year].development_month) {
        latestByYear[year] = row
      }
    })
    
    return Object.values(latestByYear).sort((a, b) => a.accident_year - b.accident_year)
  }, [triangle])

  const totalReserves = useMemo(() => {
    return reserveData.reduce((sum, r) => sum + (r.incurred_loss_usd || 0), 0)
  }, [reserveData])

  // Calculate capital requirements for each framework
  const capitalRequirements = useMemo(() => {
    const results = []
    
    frameworks.forEach(framework => {
      const reserveRisk = totalReserves * (framework.reserve_risk_factor || 0)
      const premiumRisk = totalReserves * 0.3 * (framework.premium_risk_factor || 0) // Assume premium ~30% of reserves
      const catRisk = totalReserves * 0.1 * (framework.catastrophe_charge || 0) // Assume cat exposure ~10%
      
      const totalCapital = Math.sqrt(Math.pow(reserveRisk, 2) + Math.pow(premiumRisk, 2)) + catRisk
      
      results.push({
        framework: framework.framework,
        reserveRisk,
        premiumRisk,
        catRisk,
        totalCapital,
        reserveFactor: framework.reserve_risk_factor,
        premiumFactor: framework.premium_risk_factor,
        catCharge: framework.catastrophe_charge
      })
    })
    
    return results
  }, [frameworks, totalReserves])

  const stats = useMemo(() => {
    const avgCapital = capitalRequirements.reduce((sum, c) => sum + c.totalCapital, 0) / capitalRequirements.length
    const maxCapital = Math.max(...capitalRequirements.map(c => c.totalCapital))
    const minCapital = Math.min(...capitalRequirements.map(c => c.totalCapital))
    const capitalRatio = totalReserves > 0 ? (avgCapital / totalReserves) * 100 : 0
    
    return { avgCapital, maxCapital, minCapital, capitalRatio, totalReserves }
  }, [capitalRequirements, totalReserves])

  // Stress scenarios
  const stressScenarios = useMemo(() => {
    const baseCapital = capitalRequirements[0]?.totalCapital || 0
    
    return [
      { scenario: 'Base Case', factor: 1.0, capital: baseCapital },
      { scenario: 'Reserve Deterioration +10%', factor: 1.1, capital: baseCapital * 1.15 },
      { scenario: 'Reserve Deterioration +25%', factor: 1.25, capital: baseCapital * 1.35 },
      { scenario: 'Catastrophe Event', factor: 1.3, capital: baseCapital * 1.45 },
      { scenario: 'Combined Stress', factor: 1.5, capital: baseCapital * 1.7 },
    ]
  }, [capitalRequirements])

  // Capital by accident year
  const capitalByYear = useMemo(() => {
    const framework = frameworks[0] || { reserve_risk_factor: 0.45, premium_risk_factor: 0.3, catastrophe_charge: 0.2 }
    
    return reserveData.map(row => {
      const reserveCapital = (row.incurred_loss_usd || 0) * framework.reserve_risk_factor
      return {
        year: row.accident_year,
        reserves: row.incurred_loss_usd,
        requiredCapital: reserveCapital,
        capitalRatio: row.incurred_loss_usd > 0 ? (reserveCapital / row.incurred_loss_usd) * 100 : 0
      }
    })
  }, [reserveData, frameworks])

  // Solvency ratio trend
  const solvencyTrend = useMemo(() => {
    const assumedCapital = stats.avgCapital * 1.5 // Assume we have 150% of required capital
    
    return reserveData.map((row, idx) => {
      const requiredCap = (row.incurred_loss_usd || 0) * 0.45
      const availableCap = assumedCapital / reserveData.length * (idx + 1)
      const solvencyRatio = requiredCap > 0 ? (availableCap / requiredCap) * 100 : 100
      
      return {
        year: row.accident_year,
        required: requiredCap,
        available: availableCap,
        solvencyRatio: Math.min(solvencyRatio, 300)
      }
    })
  }, [reserveData, stats])

  const riskComponents = useMemo(() => {
    if (!capitalRequirements.length) return []
    const req = capitalRequirements[0]
    return [
      { name: 'Reserve Risk', value: req.reserveRisk },
      { name: 'Premium Risk', value: req.premiumRisk },
      { name: 'Catastrophe Risk', value: req.catRisk },
    ]
  }, [capitalRequirements])

  return (
    <div className="capital-analysis">
      <div className="page-header">
        <h1>Capital & Solvency Analysis</h1>
        <p>RBC, Solvency II factors, and capital adequacy assessment</p>
      </div>

      {/* Stats */}
      <div className="grid-4 section">
        <div className="stat-card">
          <div className="stat-icon blue"><Landmark size={20} /></div>
          <span className="stat-label">Total Reserves</span>
          <span className="stat-value">{formatCurrency(stats.totalReserves)}</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple"><Shield size={20} /></div>
          <span className="stat-label">Avg Required Capital</span>
          <span className="stat-value">{formatCurrency(stats.avgCapital)}</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><TrendingUp size={20} /></div>
          <span className="stat-label">Capital Ratio</span>
          <span className="stat-value">{stats.capitalRatio.toFixed(1)}%</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon orange"><AlertTriangle size={20} /></div>
          <span className="stat-label">Max Capital Need</span>
          <span className="stat-value">{formatCurrency(stats.maxCapital)}</span>
        </div>
      </div>

      {/* Framework Comparison */}
      <div className="grid-2 section">
        <div className="card">
          <div className="card-header">
            <h3>Capital Framework Parameters</h3>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Framework</th>
                <th>Reserve Risk</th>
                <th>Premium Risk</th>
                <th>Cat Charge</th>
              </tr>
            </thead>
            <tbody>
              {frameworks.map(fw => (
                <tr key={fw.framework}>
                  <td style={{ fontWeight: 600 }}>{fw.framework}</td>
                  <td>{(fw.reserve_risk_factor * 100).toFixed(0)}%</td>
                  <td>{(fw.premium_risk_factor * 100).toFixed(0)}%</td>
                  <td>{(fw.catastrophe_charge * 100).toFixed(0)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Capital Requirements by Framework</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={capitalRequirements} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis type="number" stroke="#94a3b8" tickFormatter={formatCurrency} />
                <YAxis type="category" dataKey="framework" stroke="#94a3b8" width={100} />
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                  labelStyle={{ color: '#f1f5f9' }}
                  formatter={(value) => formatCurrency(value)}
                />
                <Legend />
                <Bar dataKey="reserveRisk" name="Reserve Risk" stackId="a" fill="#60a5fa" />
                <Bar dataKey="premiumRisk" name="Premium Risk" stackId="a" fill="#34d399" />
                <Bar dataKey="catRisk" name="Cat Risk" stackId="a" fill="#f87171" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Capital by Year */}
      <div className="grid-2 section">
        <div className="card">
          <div className="card-header">
            <h3>Reserves vs Capital by Accident Year</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={capitalByYear}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis dataKey="year" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" tickFormatter={formatCurrency} />
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                  labelStyle={{ color: '#f1f5f9' }}
                  formatter={(value) => formatCurrency(value)}
                />
                <Legend />
                <Bar dataKey="reserves" name="Reserves" fill="#60a5fa" />
                <Bar dataKey="requiredCapital" name="Required Capital" fill="#a78bfa" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Solvency Ratio Trend</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={solvencyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis dataKey="year" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" domain={[0, 300]} tickFormatter={(v) => `${v}%`} />
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                  labelStyle={{ color: '#f1f5f9' }}
                  formatter={(value, name) => name === 'Solvency Ratio' ? `${value.toFixed(0)}%` : formatCurrency(value)}
                />
                <Legend />
                <Line type="monotone" dataKey="solvencyRatio" name="Solvency Ratio" stroke="#34d399" strokeWidth={3} dot={{ fill: '#34d399' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Stress Testing */}
      <div className="card section">
        <div className="card-header">
          <h3>Capital Stress Testing</h3>
        </div>
        <div className="chart-container large">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stressScenarios}>
              <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
              <XAxis dataKey="scenario" stroke="#94a3b8" angle={-15} textAnchor="end" height={80} />
              <YAxis stroke="#94a3b8" tickFormatter={formatCurrency} />
              <Tooltip 
                contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                labelStyle={{ color: '#f1f5f9' }}
                formatter={(value) => formatCurrency(value)}
              />
              <Bar dataKey="capital" name="Required Capital" radius={[4, 4, 0, 0]}>
                {stressScenarios.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={entry.factor === 1 ? '#34d399' : entry.factor <= 1.25 ? '#fbbf24' : '#f87171'} 
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Summary Table */}
      <div className="card section">
        <div className="card-header">
          <h3>Capital Requirement Summary</h3>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Framework</th>
              <th>Reserve Risk Capital</th>
              <th>Premium Risk Capital</th>
              <th>Catastrophe Capital</th>
              <th>Total Required</th>
              <th>% of Reserves</th>
            </tr>
          </thead>
          <tbody>
            {capitalRequirements.map(req => (
              <tr key={req.framework}>
                <td style={{ fontWeight: 600 }}>{req.framework}</td>
                <td>{formatCurrency(req.reserveRisk)}</td>
                <td>{formatCurrency(req.premiumRisk)}</td>
                <td>{formatCurrency(req.catRisk)}</td>
                <td style={{ fontWeight: 600, color: '#60a5fa' }}>{formatCurrency(req.totalCapital)}</td>
                <td>{stats.totalReserves > 0 ? ((req.totalCapital / stats.totalReserves) * 100).toFixed(1) : 0}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Key Insights */}
      <div className="card section">
        <div className="card-header">
          <h3>Key Capital Insights</h3>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', padding: '16px 0' }}>
          <div style={{ padding: '20px', background: 'var(--bg-card)', borderRadius: '8px', borderLeft: '4px solid #60a5fa' }}>
            <h4 style={{ color: '#60a5fa', marginBottom: '8px' }}>Reserve Adequacy</h4>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: 1.5 }}>
              Total reserves of {formatCurrency(stats.totalReserves)} require capital charges of {stats.capitalRatio.toFixed(1)}% under the stricter framework.
            </p>
          </div>
          <div style={{ padding: '20px', background: 'var(--bg-card)', borderRadius: '8px', borderLeft: '4px solid #34d399' }}>
            <h4 style={{ color: '#34d399', marginBottom: '8px' }}>Solvency Position</h4>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: 1.5 }}>
              With assumed available capital at 150% of requirements, the company maintains a healthy solvency buffer.
            </p>
          </div>
          <div style={{ padding: '20px', background: 'var(--bg-card)', borderRadius: '8px', borderLeft: '4px solid #f87171' }}>
            <h4 style={{ color: '#f87171', marginBottom: '8px' }}>Stress Sensitivity</h4>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: 1.5 }}>
              A combined stress scenario would increase capital needs by ~70%, requiring proactive management attention.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CapitalAnalysis
