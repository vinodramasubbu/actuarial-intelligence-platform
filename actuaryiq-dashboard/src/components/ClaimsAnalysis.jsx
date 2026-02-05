import { useState, useMemo } from 'react'
import { 
  BarChart, Bar, LineChart, Line, ScatterChart, Scatter,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  AreaChart, Area, ComposedChart, Cell
} from 'recharts'
import { AlertTriangle, TrendingUp, DollarSign, FileText } from 'lucide-react'

const COLORS = ['#60a5fa', '#34d399', '#a78bfa', '#fbbf24', '#f87171']
const SEVERITY_COLORS = { Minor: '#60a5fa', Moderate: '#fbbf24', Severe: '#f87171' }

const formatCurrency = (value) => {
  if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`
  if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`
  return `$${value}`
}

function ClaimsAnalysis({ data }) {
  const [yearFilter, setYearFilter] = useState('all')
  const [lobFilter, setLobFilter] = useState('all')
  const [severityFilter, setSeverityFilter] = useState('all')

  const years = useMemo(() => [...new Set(data.map(c => c.accident_year))].sort(), [data])
  const lobs = useMemo(() => [...new Set(data.map(c => c.line_of_business))].sort(), [data])
  const severities = useMemo(() => [...new Set(data.map(c => c.injury_severity))], [data])

  const filteredData = useMemo(() => {
    return data.filter(claim => {
      if (yearFilter !== 'all' && claim.accident_year !== parseInt(yearFilter)) return false
      if (lobFilter !== 'all' && claim.line_of_business !== lobFilter) return false
      if (severityFilter !== 'all' && claim.injury_severity !== severityFilter) return false
      return true
    })
  }, [data, yearFilter, lobFilter, severityFilter])

  const stats = useMemo(() => {
    const total = filteredData.length
    const totalIncurred = filteredData.reduce((sum, c) => sum + (c.loss_amount_usd || 0), 0)
    const totalPaid = filteredData.reduce((sum, c) => sum + (c.paid_to_date_usd || 0), 0)
    const avgSeverity = total > 0 ? totalIncurred / total : 0
    const maxClaim = Math.max(...filteredData.map(c => c.loss_amount_usd || 0))
    return { total, totalIncurred, totalPaid, avgSeverity, maxClaim }
  }, [filteredData])

  const severityByLOB = useMemo(() => {
    const grouped = {}
    filteredData.forEach(claim => {
      const lob = claim.line_of_business
      const severity = claim.injury_severity
      if (!grouped[lob]) grouped[lob] = { name: lob, Minor: 0, Moderate: 0, Severe: 0 }
      grouped[lob][severity] = (grouped[lob][severity] || 0) + 1
    })
    return Object.values(grouped)
  }, [filteredData])

  const severityTrend = useMemo(() => {
    const grouped = {}
    filteredData.forEach(claim => {
      const year = claim.accident_year
      const severity = claim.injury_severity
      if (!grouped[year]) grouped[year] = { year, Minor: 0, Moderate: 0, Severe: 0, total: 0 }
      grouped[year][severity] = (grouped[year][severity] || 0) + 1
      grouped[year].total++
    })
    return Object.values(grouped).sort((a, b) => a.year - b.year)
  }, [filteredData])

  const lossSizeDistribution = useMemo(() => {
    const buckets = [
      { range: '0-10K', min: 0, max: 10000, count: 0 },
      { range: '10K-50K', min: 10000, max: 50000, count: 0 },
      { range: '50K-100K', min: 50000, max: 100000, count: 0 },
      { range: '100K-250K', min: 100000, max: 250000, count: 0 },
      { range: '250K-500K', min: 250000, max: 500000, count: 0 },
      { range: '500K+', min: 500000, max: Infinity, count: 0 },
    ]
    filteredData.forEach(claim => {
      const amount = claim.loss_amount_usd || 0
      const bucket = buckets.find(b => amount >= b.min && amount < b.max)
      if (bucket) bucket.count++
    })
    return buckets
  }, [filteredData])

  const scatterData = useMemo(() => {
    return filteredData.slice(0, 500).map(claim => ({
      incurred: claim.loss_amount_usd,
      paid: claim.paid_to_date_usd,
      severity: claim.injury_severity,
      lob: claim.line_of_business
    }))
  }, [filteredData])

  const avgSeverityByLOB = useMemo(() => {
    const grouped = {}
    filteredData.forEach(claim => {
      const lob = claim.line_of_business
      if (!grouped[lob]) grouped[lob] = { lob, total: 0, count: 0 }
      grouped[lob].total += claim.loss_amount_usd || 0
      grouped[lob].count++
    })
    return Object.values(grouped)
      .map(g => ({ lob: g.lob, avgSeverity: g.total / g.count }))
      .sort((a, b) => b.avgSeverity - a.avgSeverity)
  }, [filteredData])

  const recentClaims = useMemo(() => {
    return [...filteredData]
      .sort((a, b) => b.loss_amount_usd - a.loss_amount_usd)
      .slice(0, 10)
  }, [filteredData])

  return (
    <div className="claims-analysis">
      <div className="page-header">
        <h1>Claims Analysis</h1>
        <p>Severity analysis, tail risk detection, and claims distribution</p>
      </div>

      {/* Filters */}
      <div className="filters">
        <select className="filter-select" value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
          <option value="all">All Years</option>
          {years.map(year => <option key={year} value={year}>{year}</option>)}
        </select>
        <select className="filter-select" value={lobFilter} onChange={(e) => setLobFilter(e.target.value)}>
          <option value="all">All Lines of Business</option>
          {lobs.map(lob => <option key={lob} value={lob}>{lob}</option>)}
        </select>
        <select className="filter-select" value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
          <option value="all">All Severities</option>
          {severities.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Stats */}
      <div className="grid-4 section">
        <div className="stat-card">
          <div className="stat-icon blue"><FileText size={20} /></div>
          <span className="stat-label">Total Claims</span>
          <span className="stat-value">{stats.total.toLocaleString()}</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple"><DollarSign size={20} /></div>
          <span className="stat-label">Avg Severity</span>
          <span className="stat-value">{formatCurrency(stats.avgSeverity)}</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon orange"><TrendingUp size={20} /></div>
          <span className="stat-label">Total Incurred</span>
          <span className="stat-value">{formatCurrency(stats.totalIncurred)}</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon red"><AlertTriangle size={20} /></div>
          <span className="stat-label">Max Claim</span>
          <span className="stat-value">{formatCurrency(stats.maxClaim)}</span>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid-2 section">
        <div className="card">
          <div className="card-header">
            <h3>Severity by Line of Business</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityByLOB}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis dataKey="name" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                  labelStyle={{ color: '#f1f5f9' }}
                />
                <Legend />
                <Bar dataKey="Minor" stackId="a" fill="#60a5fa" />
                <Bar dataKey="Moderate" stackId="a" fill="#fbbf24" />
                <Bar dataKey="Severe" stackId="a" fill="#f87171" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Loss Size Distribution</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={lossSizeDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis dataKey="range" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                  labelStyle={{ color: '#f1f5f9' }}
                />
                <Bar dataKey="count" fill="#a78bfa" radius={[4, 4, 0, 0]}>
                  {lossSizeDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid-2 section">
        <div className="card">
          <div className="card-header">
            <h3>Severity Trend Over Time</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={severityTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis dataKey="year" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                  labelStyle={{ color: '#f1f5f9' }}
                />
                <Legend />
                <Area type="monotone" dataKey="Minor" stackId="1" stroke="#60a5fa" fill="#60a5fa" fillOpacity={0.6} />
                <Area type="monotone" dataKey="Moderate" stackId="1" stroke="#fbbf24" fill="#fbbf24" fillOpacity={0.6} />
                <Area type="monotone" dataKey="Severe" stackId="1" stroke="#f87171" fill="#f87171" fillOpacity={0.6} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Average Severity by LOB</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={avgSeverityByLOB} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis type="number" stroke="#94a3b8" tickFormatter={formatCurrency} />
                <YAxis type="category" dataKey="lob" stroke="#94a3b8" width={80} />
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                  labelStyle={{ color: '#f1f5f9' }}
                  formatter={(value) => formatCurrency(value)}
                />
                <Bar dataKey="avgSeverity" fill="#34d399" radius={[0, 4, 4, 0]} name="Avg Severity" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Scatter Plot */}
      <div className="card section">
        <div className="card-header">
          <h3>Incurred vs Paid Analysis</h3>
        </div>
        <div className="chart-container large">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
              <XAxis type="number" dataKey="incurred" name="Incurred" stroke="#94a3b8" tickFormatter={formatCurrency} />
              <YAxis type="number" dataKey="paid" name="Paid" stroke="#94a3b8" tickFormatter={formatCurrency} />
              <Tooltip 
                contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                labelStyle={{ color: '#f1f5f9' }}
                formatter={(value) => formatCurrency(value)}
              />
              <Legend />
              <Scatter name="Minor" data={scatterData.filter(d => d.severity === 'Minor')} fill="#60a5fa" />
              <Scatter name="Moderate" data={scatterData.filter(d => d.severity === 'Moderate')} fill="#fbbf24" />
              <Scatter name="Severe" data={scatterData.filter(d => d.severity === 'Severe')} fill="#f87171" />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top Claims Table */}
      <div className="card section">
        <div className="card-header">
          <h3>Top 10 Claims by Incurred Amount</h3>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Claim ID</th>
              <th>Accident Year</th>
              <th>Line of Business</th>
              <th>Incurred</th>
              <th>Paid to Date</th>
              <th>Status</th>
              <th>Severity</th>
            </tr>
          </thead>
          <tbody>
            {recentClaims.map(claim => (
              <tr key={claim.claim_id}>
                <td>{claim.claim_id}</td>
                <td>{claim.accident_year}</td>
                <td>{claim.line_of_business}</td>
                <td>{formatCurrency(claim.loss_amount_usd)}</td>
                <td>{formatCurrency(claim.paid_to_date_usd)}</td>
                <td><span className={`badge ${claim.status.toLowerCase()}`}>{claim.status}</span></td>
                <td><span className={`badge ${claim.injury_severity.toLowerCase()}`}>{claim.injury_severity}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default ClaimsAnalysis
