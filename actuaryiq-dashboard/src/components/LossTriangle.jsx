import { useState, useMemo } from 'react'
import { 
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts'
import { Triangle, TrendingUp, Calendar, DollarSign } from 'lucide-react'

const formatCurrency = (value) => {
  if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`
  if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`
  return `$${value}`
}

const COLORS = ['#60a5fa', '#34d399', '#a78bfa', '#fbbf24', '#f87171', '#ec4899', '#14b8a6', '#f97316', '#8b5cf6', '#06b6d4']

function LossTriangle({ data }) {
  const [viewType, setViewType] = useState('incurred')
  const [selectedYear, setSelectedYear] = useState('all')

  const years = useMemo(() => [...new Set(data.map(d => d.accident_year))].sort(), [data])
  const devMonths = useMemo(() => [...new Set(data.map(d => d.development_month))].sort((a, b) => a - b), [data])

  // Build triangle matrix
  const triangleMatrix = useMemo(() => {
    const matrix = {}
    years.forEach(year => {
      matrix[year] = {}
      devMonths.forEach(month => {
        const row = data.find(d => d.accident_year === year && d.development_month === month)
        if (row) {
          matrix[year][month] = {
            incurred: row.incurred_loss_usd,
            paid: row.paid_loss_usd,
            claims: row.claim_count
          }
        }
      })
    })
    return matrix
  }, [data, years, devMonths])

  // Development factors
  const developmentFactors = useMemo(() => {
    const factors = []
    for (let i = 0; i < devMonths.length - 1; i++) {
      const fromMonth = devMonths[i]
      const toMonth = devMonths[i + 1]
      let totalFrom = 0
      let totalTo = 0
      
      years.forEach(year => {
        const from = triangleMatrix[year]?.[fromMonth]
        const to = triangleMatrix[year]?.[toMonth]
        if (from && to) {
          totalFrom += viewType === 'incurred' ? from.incurred : from.paid
          totalTo += viewType === 'incurred' ? to.incurred : to.paid
        }
      })
      
      factors.push({
        period: `${fromMonth}-${toMonth}`,
        factor: totalFrom > 0 ? (totalTo / totalFrom).toFixed(4) : 'N/A'
      })
    }
    return factors
  }, [triangleMatrix, years, devMonths, viewType])

  // Loss development chart data
  const lossDevChart = useMemo(() => {
    return devMonths.map(month => {
      const point = { month: `${month}M` }
      years.forEach(year => {
        const cell = triangleMatrix[year]?.[month]
        if (cell) {
          point[year] = viewType === 'incurred' ? cell.incurred : cell.paid
        }
      })
      return point
    })
  }, [triangleMatrix, years, devMonths, viewType])

  // Ultimate loss estimates (Chain Ladder with proper CDF calculation)
  const ultimateEstimates = useMemo(() => {
    // First, calculate cumulative development factors (CDF) to ultimate for each dev month
    // CDF = product of all age-to-age factors from current month to ultimate
    const cdfByMonth = {}
    
    // Start from the last month and work backwards
    const sortedMonths = [...devMonths].sort((a, b) => b - a) // Descending
    let cumulativeCDF = 1.05 // Tail factor - assume 5% more development after month 60
    
    for (let i = 0; i < sortedMonths.length; i++) {
      const month = sortedMonths[i]
      cdfByMonth[month] = cumulativeCDF
      
      // Find the age-to-age factor that develops TO this month
      if (i < sortedMonths.length - 1) {
        const prevMonth = sortedMonths[i + 1]
        const factor = developmentFactors.find(f => f.period === `${prevMonth}-${month}`)
        if (factor && factor.factor !== 'N/A') {
          cumulativeCDF *= parseFloat(factor.factor)
        } else {
          cumulativeCDF *= 1.15 // Default assumption if no data
        }
      }
    }
    
    return years.map((year) => {
      const yearData = triangleMatrix[year] || {}
      const availableMonths = Object.keys(yearData).map(Number)
      const latestMonth = availableMonths.length > 0 ? Math.max(...availableMonths) : 0
      const latestValue = yearData[latestMonth]
      const currentLoss = viewType === 'incurred' ? latestValue?.incurred || 0 : latestValue?.paid || 0
      
      // Get the CDF for this year's latest development month
      const cdf = cdfByMonth[latestMonth] || 1.5 // Default if not found
      
      const ultimate = currentLoss * cdf
      const ibnr = ultimate - currentLoss
      
      return {
        year,
        current: currentLoss,
        ultimate: Math.round(ultimate),
        ibnr: Math.round(ibnr),
        devMonth: latestMonth,
        cdf: cdf.toFixed(3)
      }
    })
  }, [triangleMatrix, years, devMonths, viewType, developmentFactors])

  const stats = useMemo(() => {
    const totalIncurred = data.reduce((sum, d) => sum + (d.incurred_loss_usd || 0), 0) / devMonths.length
    const totalPaid = data.reduce((sum, d) => sum + (d.paid_loss_usd || 0), 0) / devMonths.length
    const avgClaims = data.reduce((sum, d) => sum + (d.claim_count || 0), 0) / data.length
    return { totalIncurred, totalPaid, avgClaims }
  }, [data, devMonths])

  return (
    <div className="loss-triangle">
      <div className="page-header">
        <h1>Loss Development Triangles</h1>
        <p>Chain Ladder analysis, IBNR estimation, and reserve adequacy</p>
      </div>

      {/* Controls */}
      <div className="tabs">
        <button className={`tab ${viewType === 'incurred' ? 'active' : ''}`} onClick={() => setViewType('incurred')}>
          Incurred Losses
        </button>
        <button className={`tab ${viewType === 'paid' ? 'active' : ''}`} onClick={() => setViewType('paid')}>
          Paid Losses
        </button>
      </div>

      {/* Stats */}
      <div className="grid-4 section">
        <div className="stat-card">
          <div className="stat-icon blue"><Calendar size={20} /></div>
          <span className="stat-label">Accident Years</span>
          <span className="stat-value">{years.length}</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple"><TrendingUp size={20} /></div>
          <span className="stat-label">Dev Periods</span>
          <span className="stat-value">{devMonths.length}</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><DollarSign size={20} /></div>
          <span className="stat-label">Avg Incurred/Year</span>
          <span className="stat-value">{formatCurrency(stats.totalIncurred)}</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon orange"><Triangle size={20} /></div>
          <span className="stat-label">Avg Claim Count</span>
          <span className="stat-value">{Math.round(stats.avgClaims).toLocaleString()}</span>
        </div>
      </div>

      {/* Triangle Table */}
      <div className="card section">
        <div className="card-header">
          <h3>{viewType === 'incurred' ? 'Incurred' : 'Paid'} Loss Triangle (Cumulative)</h3>
        </div>
        <div className="triangle-table">
          <table>
            <thead>
              <tr>
                <th>AY \ Dev</th>
                {devMonths.map(month => <th key={month}>{month}M</th>)}
              </tr>
            </thead>
            <tbody>
              {years.map(year => (
                <tr key={year}>
                  <td className="header-cell">{year}</td>
                  {devMonths.map(month => {
                    const cell = triangleMatrix[year]?.[month]
                    const value = cell ? (viewType === 'incurred' ? cell.incurred : cell.paid) : null
                    return (
                      <td key={month} style={{ color: value ? '#f1f5f9' : '#475569' }}>
                        {value ? formatCurrency(value) : '-'}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Development Factors */}
      <div className="grid-2 section">
        <div className="card">
          <div className="card-header">
            <h3>Age-to-Age Development Factors</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={developmentFactors}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis dataKey="period" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" domain={[1, 'auto']} />
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                  labelStyle={{ color: '#f1f5f9' }}
                />
                <Bar dataKey="factor" fill="#60a5fa" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Ultimate Loss Estimates</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ultimateEstimates}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis dataKey="year" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" tickFormatter={formatCurrency} />
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                  labelStyle={{ color: '#f1f5f9' }}
                  formatter={(value) => formatCurrency(value)}
                />
                <Legend />
                <Bar dataKey="current" name="Current" fill="#34d399" stackId="a" />
                <Bar dataKey="ibnr" name="IBNR" fill="#a78bfa" stackId="a" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Development Curves */}
      <div className="card section">
        <div className="card-header">
          <h3>Loss Development Curves by Accident Year</h3>
        </div>
        <div className="chart-container large">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={lossDevChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
              <XAxis dataKey="month" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" tickFormatter={formatCurrency} />
              <Tooltip 
                contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                labelStyle={{ color: '#f1f5f9' }}
                formatter={(value) => formatCurrency(value)}
              />
              <Legend />
              {years.map((year, idx) => (
                <Line 
                  key={year}
                  type="monotone" 
                  dataKey={year} 
                  stroke={COLORS[idx % COLORS.length]} 
                  strokeWidth={2}
                  dot={{ fill: COLORS[idx % COLORS.length] }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Reserves Summary */}
      <div className="card section">
        <div className="card-header">
          <h3>Reserve Summary by Accident Year</h3>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Accident Year</th>
              <th>Current {viewType === 'incurred' ? 'Incurred' : 'Paid'}</th>
              <th>Estimated Ultimate</th>
              <th>IBNR Reserve</th>
              <th>Development %</th>
            </tr>
          </thead>
          <tbody>
            {ultimateEstimates.map(row => (
              <tr key={row.year}>
                <td>{row.year}</td>
                <td>{formatCurrency(row.current)}</td>
                <td>{formatCurrency(row.ultimate)}</td>
                <td style={{ color: row.ibnr > 0 ? '#fbbf24' : '#34d399' }}>{formatCurrency(row.ibnr)}</td>
                <td>{row.ultimate > 0 ? ((row.current / row.ultimate) * 100).toFixed(1) : 0}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default LossTriangle
