import { useState, useMemo } from 'react'
import { 
  BarChart, Bar, LineChart, Line, AreaChart, Area, ComposedChart,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts'
import { Shield, TrendingUp, DollarSign, Users } from 'lucide-react'

const COLORS = ['#60a5fa', '#34d399', '#a78bfa', '#fbbf24', '#f87171']

const formatCurrency = (value) => {
  if (value >= 1000000000) return `$${(value / 1000000000).toFixed(1)}B`
  if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`
  if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`
  return `$${value}`
}

const formatNumber = (value) => {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`
  if (value >= 1000) return `${(value / 1000).toFixed(0)}K`
  return value.toString()
}

function ExposureAnalysis({ data }) {
  const [yearFilter, setYearFilter] = useState('all')
  const [lobFilter, setLobFilter] = useState('all')

  const years = useMemo(() => [...new Set(data.map(d => d.policy_year))].sort(), [data])
  const lobs = useMemo(() => [...new Set(data.map(d => d.line_of_business))].sort(), [data])

  const filteredData = useMemo(() => {
    return data.filter(row => {
      if (yearFilter !== 'all' && row.policy_year !== parseInt(yearFilter)) return false
      if (lobFilter !== 'all' && row.line_of_business !== lobFilter) return false
      return true
    })
  }, [data, yearFilter, lobFilter])

  const stats = useMemo(() => {
    const totalPremium = filteredData.reduce((sum, d) => sum + (d.earned_premium_usd || 0), 0)
    const totalExposure = filteredData.reduce((sum, d) => sum + (d.exposure_units || 0), 0)
    const avgLimit = filteredData.reduce((sum, d) => sum + (d.avg_limit_usd || 0), 0) / filteredData.length
    const uniqueYears = new Set(filteredData.map(d => d.policy_year)).size
    return { totalPremium, totalExposure, avgLimit, uniqueYears }
  }, [filteredData])

  const premiumByYear = useMemo(() => {
    const grouped = {}
    data.forEach(row => {
      const year = row.policy_year
      if (!grouped[year]) grouped[year] = { year, premium: 0, exposure: 0 }
      grouped[year].premium += row.earned_premium_usd || 0
      grouped[year].exposure += row.exposure_units || 0
    })
    return Object.values(grouped).sort((a, b) => a.year - b.year)
  }, [data])

  const premiumByLOB = useMemo(() => {
    const grouped = {}
    filteredData.forEach(row => {
      const lob = row.line_of_business
      if (!grouped[lob]) grouped[lob] = { name: lob, premium: 0, exposure: 0 }
      grouped[lob].premium += row.earned_premium_usd || 0
      grouped[lob].exposure += row.exposure_units || 0
    })
    return Object.values(grouped)
  }, [filteredData])

  const premiumPerExposure = useMemo(() => {
    return premiumByYear.map(row => ({
      ...row,
      perExposure: row.exposure > 0 ? row.premium / row.exposure : 0
    }))
  }, [premiumByYear])

  const lobByYear = useMemo(() => {
    const grouped = {}
    data.forEach(row => {
      const year = row.policy_year
      const lob = row.line_of_business
      if (!grouped[year]) grouped[year] = { year }
      grouped[year][lob] = (grouped[year][lob] || 0) + row.earned_premium_usd
    })
    return Object.values(grouped).sort((a, b) => a.year - b.year)
  }, [data])

  const growthRates = useMemo(() => {
    return premiumByYear.map((row, idx) => {
      if (idx === 0) return { ...row, growth: 0 }
      const prev = premiumByYear[idx - 1].premium
      const growth = prev > 0 ? ((row.premium - prev) / prev) * 100 : 0
      return { ...row, growth }
    })
  }, [premiumByYear])

  const limitDistribution = useMemo(() => {
    const grouped = {}
    filteredData.forEach(row => {
      const limit = row.avg_limit_usd
      const bucket = limit <= 250000 ? '≤$250K' : limit <= 300000 ? '$250K-$300K' : limit <= 500000 ? '$300K-$500K' : '>$500K'
      if (!grouped[bucket]) grouped[bucket] = { name: bucket, count: 0, premium: 0 }
      grouped[bucket].count++
      grouped[bucket].premium += row.earned_premium_usd || 0
    })
    return Object.values(grouped)
  }, [filteredData])

  return (
    <div className="exposure-analysis">
      <div className="page-header">
        <h1>Exposure & Policy Analysis</h1>
        <p>Premium trends, exposure measures, and policy limits distribution</p>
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
      </div>

      {/* Stats */}
      <div className="grid-4 section">
        <div className="stat-card">
          <div className="stat-icon blue"><DollarSign size={20} /></div>
          <span className="stat-label">Total Premium</span>
          <span className="stat-value">{formatCurrency(stats.totalPremium)}</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><Users size={20} /></div>
          <span className="stat-label">Total Exposure Units</span>
          <span className="stat-value">{formatNumber(stats.totalExposure)}</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple"><Shield size={20} /></div>
          <span className="stat-label">Avg Policy Limit</span>
          <span className="stat-value">{formatCurrency(stats.avgLimit)}</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon orange"><TrendingUp size={20} /></div>
          <span className="stat-label">Policy Years</span>
          <span className="stat-value">{stats.uniqueYears}</span>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid-2 section">
        <div className="card">
          <div className="card-header">
            <h3>Premium & Exposure Trend</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={premiumByYear}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis dataKey="year" stroke="#94a3b8" />
                <YAxis yAxisId="left" stroke="#94a3b8" tickFormatter={formatCurrency} />
                <YAxis yAxisId="right" orientation="right" stroke="#94a3b8" tickFormatter={formatNumber} />
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                  labelStyle={{ color: '#f1f5f9' }}
                  formatter={(value, name) => name === 'Premium' ? formatCurrency(value) : formatNumber(value)}
                />
                <Legend />
                <Bar yAxisId="left" dataKey="premium" name="Premium" fill="#60a5fa" />
                <Line yAxisId="right" type="monotone" dataKey="exposure" name="Exposure" stroke="#fbbf24" strokeWidth={2} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Premium Growth Rate</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={growthRates}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis dataKey="year" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" tickFormatter={(v) => `${v.toFixed(0)}%`} />
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                  labelStyle={{ color: '#f1f5f9' }}
                  formatter={(value) => `${value.toFixed(1)}%`}
                />
                <Bar dataKey="growth" name="YoY Growth" fill="#34d399" radius={[4, 4, 0, 0]}>
                  {growthRates.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.growth >= 0 ? '#34d399' : '#f87171'} />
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
            <h3>Premium by Line of Business</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={premiumByLOB}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="premium"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {premiumByLOB.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                  formatter={(value) => formatCurrency(value)}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Premium per Exposure Unit</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={premiumPerExposure}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis dataKey="year" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" tickFormatter={(v) => `$${v.toFixed(0)}`} />
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                  labelStyle={{ color: '#f1f5f9' }}
                  formatter={(value) => `$${value.toFixed(2)}`}
                />
                <Line type="monotone" dataKey="perExposure" name="Premium/Exposure" stroke="#a78bfa" strokeWidth={2} dot={{ fill: '#a78bfa' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Premium by LOB over Time */}
      <div className="card section">
        <div className="card-header">
          <h3>Premium Mix by Line of Business Over Time</h3>
        </div>
        <div className="chart-container large">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={lobByYear}>
              <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
              <XAxis dataKey="year" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" tickFormatter={formatCurrency} />
              <Tooltip 
                contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                labelStyle={{ color: '#f1f5f9' }}
                formatter={(value) => formatCurrency(value)}
              />
              <Legend />
              {lobs.map((lob, idx) => (
                <Area 
                  key={lob}
                  type="monotone" 
                  dataKey={lob} 
                  stackId="1"
                  stroke={COLORS[idx % COLORS.length]}
                  fill={COLORS[idx % COLORS.length]}
                  fillOpacity={0.6}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Limit Distribution */}
      <div className="card section">
        <div className="card-header">
          <h3>Policy Limit Distribution</h3>
        </div>
        <div className="chart-container">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={limitDistribution}>
              <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
              <XAxis dataKey="name" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" tickFormatter={formatCurrency} />
              <Tooltip 
                contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                labelStyle={{ color: '#f1f5f9' }}
                formatter={(value) => formatCurrency(value)}
              />
              <Bar dataKey="premium" name="Total Premium" fill="#60a5fa" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Data Table */}
      <div className="card section">
        <div className="card-header">
          <h3>Exposure Data Summary</h3>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Policy Year</th>
              <th>Line of Business</th>
              <th>Earned Premium</th>
              <th>Exposure Units</th>
              <th>Avg Limit</th>
              <th>Premium/Exposure</th>
            </tr>
          </thead>
          <tbody>
            {filteredData.slice(0, 20).map((row, idx) => (
              <tr key={idx}>
                <td>{row.policy_year}</td>
                <td>{row.line_of_business}</td>
                <td>{formatCurrency(row.earned_premium_usd)}</td>
                <td>{formatNumber(row.exposure_units)}</td>
                <td>{formatCurrency(row.avg_limit_usd)}</td>
                <td>${row.exposure_units > 0 ? (row.earned_premium_usd / row.exposure_units).toFixed(2) : 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default ExposureAnalysis
