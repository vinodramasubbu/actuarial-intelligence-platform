import { useMemo } from 'react'
import { 
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  AreaChart, Area
} from 'recharts'
import { 
  FileText, DollarSign, TrendingUp, AlertTriangle,
  CheckCircle, Clock, Percent
} from 'lucide-react'

const COLORS = ['#60a5fa', '#34d399', '#a78bfa', '#fbbf24', '#f87171']

const formatCurrency = (value) => {
  if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`
  if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`
  return `$${value}`
}

const formatNumber = (value) => {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`
  if (value >= 1000) return `${(value / 1000).toFixed(0)}K`
  return value.toString()
}

function Dashboard({ data }) {
  const { claims, triangle, exposure, economic } = data

  const stats = useMemo(() => {
    if (!claims.length) return null
    
    const totalClaims = claims.length
    const totalIncurred = claims.reduce((sum, c) => sum + (c.loss_amount_usd || 0), 0)
    const totalPaid = claims.reduce((sum, c) => sum + (c.paid_to_date_usd || 0), 0)
    const openClaims = claims.filter(c => c.status === 'Open').length
    const closedClaims = claims.filter(c => c.status === 'Closed').length
    const avgSeverity = totalIncurred / totalClaims
    
    return { totalClaims, totalIncurred, totalPaid, openClaims, closedClaims, avgSeverity }
  }, [claims])

  const claimsByYear = useMemo(() => {
    const grouped = claims.reduce((acc, claim) => {
      const year = claim.accident_year
      if (!acc[year]) acc[year] = { year, count: 0, incurred: 0, paid: 0 }
      acc[year].count++
      acc[year].incurred += claim.loss_amount_usd || 0
      acc[year].paid += claim.paid_to_date_usd || 0
      return acc
    }, {})
    return Object.values(grouped).sort((a, b) => a.year - b.year)
  }, [claims])

  const claimsByLOB = useMemo(() => {
    const grouped = claims.reduce((acc, claim) => {
      const lob = claim.line_of_business
      if (!acc[lob]) acc[lob] = { name: lob, count: 0, incurred: 0 }
      acc[lob].count++
      acc[lob].incurred += claim.loss_amount_usd || 0
      return acc
    }, {})
    return Object.values(grouped)
  }, [claims])

  const severityDistribution = useMemo(() => {
    const grouped = claims.reduce((acc, claim) => {
      const severity = claim.injury_severity
      if (!acc[severity]) acc[severity] = { name: severity, count: 0, value: 0 }
      acc[severity].count++
      acc[severity].value += claim.loss_amount_usd || 0
      return acc
    }, {})
    return Object.values(grouped)
  }, [claims])

  const premiumByYear = useMemo(() => {
    const grouped = exposure.reduce((acc, exp) => {
      const year = exp.policy_year
      if (!acc[year]) acc[year] = { year, premium: 0, exposures: 0 }
      acc[year].premium += exp.earned_premium_usd || 0
      acc[year].exposures += exp.exposure_units || 0
      return acc
    }, {})
    return Object.values(grouped).sort((a, b) => a.year - b.year)
  }, [exposure])

  const lossRatioData = useMemo(() => {
    return claimsByYear.map(yearData => {
      const premiumData = premiumByYear.find(p => p.year === yearData.year)
      const premium = premiumData?.premium || 1
      const lossRatio = (yearData.incurred / premium) * 100
      return {
        year: yearData.year,
        lossRatio: Math.min(lossRatio, 100),
        incurred: yearData.incurred,
        premium
      }
    })
  }, [claimsByYear, premiumByYear])

  if (!stats) return null

  return (
    <div className="dashboard">
      <div className="page-header">
        <h1>Actuary Dashboard</h1>
        <p>10-Year Insurance Experience Overview (2015-2024)</p>
      </div>

      {/* Key Metrics */}
      <div className="grid-4 section">
        <div className="stat-card">
          <div className="stat-icon blue"><FileText size={20} /></div>
          <span className="stat-label">Total Claims</span>
          <span className="stat-value">{formatNumber(stats.totalClaims)}</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple"><DollarSign size={20} /></div>
          <span className="stat-label">Total Incurred</span>
          <span className="stat-value">{formatCurrency(stats.totalIncurred)}</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><CheckCircle size={20} /></div>
          <span className="stat-label">Total Paid</span>
          <span className="stat-value">{formatCurrency(stats.totalPaid)}</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon orange"><Clock size={20} /></div>
          <span className="stat-label">Open Claims</span>
          <span className="stat-value">{formatNumber(stats.openClaims)}</span>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid-2 section">
        <div className="card">
          <div className="card-header">
            <h3>Claims Trend by Accident Year</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={claimsByYear}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis dataKey="year" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" tickFormatter={formatNumber} />
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                  labelStyle={{ color: '#f1f5f9' }}
                  formatter={(value) => formatNumber(value)}
                />
                <Area type="monotone" dataKey="count" stroke="#60a5fa" fill="#60a5fa" fillOpacity={0.3} name="Claim Count" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Incurred vs Paid by Year</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={claimsByYear}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis dataKey="year" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" tickFormatter={formatCurrency} />
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                  labelStyle={{ color: '#f1f5f9' }}
                  formatter={(value) => formatCurrency(value)}
                />
                <Legend />
                <Bar dataKey="incurred" name="Incurred" fill="#a78bfa" />
                <Bar dataKey="paid" name="Paid" fill="#34d399" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid-3 section">
        <div className="card">
          <div className="card-header">
            <h3>Claims by Line of Business</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={claimsByLOB}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={2}
                  dataKey="count"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {claimsByLOB.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                  formatter={(value) => formatNumber(value)}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Severity Distribution</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityDistribution} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis type="number" stroke="#94a3b8" tickFormatter={formatNumber} />
                <YAxis type="category" dataKey="name" stroke="#94a3b8" width={80} />
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                  labelStyle={{ color: '#f1f5f9' }}
                  formatter={(value) => formatNumber(value)}
                />
                <Bar dataKey="count" fill="#fbbf24" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Loss Ratio Trend</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lossRatioData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis dataKey="year" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                  labelStyle={{ color: '#f1f5f9' }}
                  formatter={(value) => `${value.toFixed(1)}%`}
                />
                <Line type="monotone" dataKey="lossRatio" stroke="#f87171" strokeWidth={2} dot={{ fill: '#f87171' }} name="Loss Ratio" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Economic Indicators */}
      <div className="card section">
        <div className="card-header">
          <h3>Economic Scenario Trends</h3>
        </div>
        <div className="chart-container large">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={economic}>
              <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
              <XAxis dataKey="year" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" tickFormatter={(v) => `${v}%`} />
              <Tooltip 
                contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                labelStyle={{ color: '#f1f5f9' }}
                formatter={(value, name) => {
                  if (name === 'catastrophe_factor') return value.toFixed(2)
                  return `${value.toFixed(2)}%`
                }}
              />
              <Legend />
              <Line type="monotone" dataKey="inflation_pct" stroke="#60a5fa" strokeWidth={2} name="Inflation %" />
              <Line type="monotone" dataKey="interest_rate_pct" stroke="#34d399" strokeWidth={2} name="Interest Rate %" />
              <Line type="monotone" dataKey="medical_trend_pct" stroke="#a78bfa" strokeWidth={2} name="Medical Trend %" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
