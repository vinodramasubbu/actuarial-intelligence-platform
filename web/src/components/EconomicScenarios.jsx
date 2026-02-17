import { useMemo } from 'react'
import { 
  LineChart, Line, BarChart, Bar, AreaChart, Area, ComposedChart, RadarChart, Radar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts'
import { TrendingUp, Percent, Activity, AlertTriangle } from 'lucide-react'

function EconomicScenarios({ data }) {
  const stats = useMemo(() => {
    const avgInflation = data.reduce((sum, d) => sum + (d.inflation_pct || 0), 0) / data.length
    const avgInterest = data.reduce((sum, d) => sum + (d.interest_rate_pct || 0), 0) / data.length
    const avgMedical = data.reduce((sum, d) => sum + (d.medical_trend_pct || 0), 0) / data.length
    const avgCatFactor = data.reduce((sum, d) => sum + (d.catastrophe_factor || 0), 0) / data.length
    return { avgInflation, avgInterest, avgMedical, avgCatFactor }
  }, [data])

  const correlationData = useMemo(() => {
    return data.map(row => ({
      year: row.year,
      inflation: row.inflation_pct,
      interest: row.interest_rate_pct,
      medical: row.medical_trend_pct,
      catFactor: row.catastrophe_factor
    }))
  }, [data])

  const radarData = useMemo(() => {
    const latestYear = data[data.length - 1]
    const previousYear = data[data.length - 2]
    
    return [
      { metric: 'Inflation', current: latestYear?.inflation_pct || 0, previous: previousYear?.inflation_pct || 0 },
      { metric: 'Interest Rate', current: latestYear?.interest_rate_pct || 0, previous: previousYear?.interest_rate_pct || 0 },
      { metric: 'Medical Trend', current: latestYear?.medical_trend_pct || 0, previous: previousYear?.medical_trend_pct || 0 },
      { metric: 'Cat Factor', current: (latestYear?.catastrophe_factor || 1) * 3, previous: (previousYear?.catastrophe_factor || 1) * 3 },
    ]
  }, [data])

  const spreadData = useMemo(() => {
    return data.map(row => ({
      year: row.year,
      spread: (row.interest_rate_pct || 0) - (row.inflation_pct || 0),
      realRate: row.interest_rate_pct - row.inflation_pct
    }))
  }, [data])

  const stressScenarios = useMemo(() => {
    const baseCase = data[data.length - 1] || {}
    return [
      { 
        scenario: 'Base Case', 
        inflation: baseCase.inflation_pct || 0,
        interest: baseCase.interest_rate_pct || 0,
        medical: baseCase.medical_trend_pct || 0,
        catFactor: baseCase.catastrophe_factor || 1,
        lossImpact: 1.0
      },
      { 
        scenario: 'High Inflation', 
        inflation: (baseCase.inflation_pct || 0) * 1.5,
        interest: (baseCase.interest_rate_pct || 0) * 1.2,
        medical: (baseCase.medical_trend_pct || 0) * 1.3,
        catFactor: baseCase.catastrophe_factor || 1,
        lossImpact: 1.15
      },
      { 
        scenario: 'Rising Rates', 
        inflation: baseCase.inflation_pct || 0,
        interest: (baseCase.interest_rate_pct || 0) * 2,
        medical: baseCase.medical_trend_pct || 0,
        catFactor: baseCase.catastrophe_factor || 1,
        lossImpact: 0.95
      },
      { 
        scenario: 'Catastrophe Stress', 
        inflation: (baseCase.inflation_pct || 0) * 1.1,
        interest: baseCase.interest_rate_pct || 0,
        medical: (baseCase.medical_trend_pct || 0) * 1.1,
        catFactor: (baseCase.catastrophe_factor || 1) * 1.5,
        lossImpact: 1.35
      },
      { 
        scenario: 'Medical Surge', 
        inflation: (baseCase.inflation_pct || 0) * 1.2,
        interest: baseCase.interest_rate_pct || 0,
        medical: (baseCase.medical_trend_pct || 0) * 1.8,
        catFactor: baseCase.catastrophe_factor || 1,
        lossImpact: 1.25
      },
    ]
  }, [data])

  const volatilityData = useMemo(() => {
    return data.map((row, idx) => {
      if (idx === 0) return { ...row, inflationVol: 0, interestVol: 0 }
      const prevRow = data[idx - 1]
      return {
        year: row.year,
        inflationChange: Math.abs((row.inflation_pct || 0) - (prevRow.inflation_pct || 0)),
        interestChange: Math.abs((row.interest_rate_pct || 0) - (prevRow.interest_rate_pct || 0)),
        medicalChange: Math.abs((row.medical_trend_pct || 0) - (prevRow.medical_trend_pct || 0))
      }
    }).slice(1)
  }, [data])

  return (
    <div className="economic-scenarios">
      <div className="page-header">
        <h1>Economic Scenarios</h1>
        <p>Inflation, interest rates, medical trends, and catastrophe factors</p>
      </div>

      {/* Stats */}
      <div className="grid-4 section">
        <div className="stat-card">
          <div className="stat-icon blue"><Percent size={20} /></div>
          <span className="stat-label">Avg Inflation</span>
          <span className="stat-value">{stats.avgInflation.toFixed(2)}%</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><TrendingUp size={20} /></div>
          <span className="stat-label">Avg Interest Rate</span>
          <span className="stat-value">{stats.avgInterest.toFixed(2)}%</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple"><Activity size={20} /></div>
          <span className="stat-label">Avg Medical Trend</span>
          <span className="stat-value">{stats.avgMedical.toFixed(2)}%</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon orange"><AlertTriangle size={20} /></div>
          <span className="stat-label">Avg Cat Factor</span>
          <span className="stat-value">{stats.avgCatFactor.toFixed(2)}x</span>
        </div>
      </div>

      {/* Main Trend Chart */}
      <div className="card section">
        <div className="card-header">
          <h3>Economic Indicators Over Time</h3>
        </div>
        <div className="chart-container large">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={correlationData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
              <XAxis dataKey="year" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" tickFormatter={(v) => `${v}%`} />
              <Tooltip 
                contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                labelStyle={{ color: '#f1f5f9' }}
                formatter={(value, name) => {
                  if (name === 'Cat Factor') return `${value.toFixed(2)}x`
                  return `${value.toFixed(2)}%`
                }}
              />
              <Legend />
              <Line type="monotone" dataKey="inflation" name="Inflation %" stroke="#60a5fa" strokeWidth={2} dot={{ fill: '#60a5fa' }} />
              <Line type="monotone" dataKey="interest" name="Interest Rate %" stroke="#34d399" strokeWidth={2} dot={{ fill: '#34d399' }} />
              <Line type="monotone" dataKey="medical" name="Medical Trend %" stroke="#a78bfa" strokeWidth={2} dot={{ fill: '#a78bfa' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid-2 section">
        <div className="card">
          <div className="card-header">
            <h3>Catastrophe Factor by Year</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis dataKey="year" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" domain={[0.8, 1.5]} />
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                  labelStyle={{ color: '#f1f5f9' }}
                  formatter={(value) => `${value.toFixed(2)}x`}
                />
                <Bar dataKey="catastrophe_factor" name="Cat Factor" fill="#f87171" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Interest Rate - Inflation Spread</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={spreadData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis dataKey="year" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" tickFormatter={(v) => `${v.toFixed(1)}%`} />
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                  labelStyle={{ color: '#f1f5f9' }}
                  formatter={(value) => `${value.toFixed(2)}%`}
                />
                <Bar dataKey="spread" name="Real Rate Spread" fill="#34d399" radius={[4, 4, 0, 0]} />
                <Line type="monotone" dataKey="realRate" name="Real Rate" stroke="#fbbf24" strokeWidth={2} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Radar & Volatility */}
      <div className="grid-2 section">
        <div className="card">
          <div className="card-header">
            <h3>Current vs Previous Year Comparison</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#475569" />
                <PolarAngleAxis dataKey="metric" stroke="#94a3b8" />
                <PolarRadiusAxis stroke="#94a3b8" />
                <Radar name="Current Year" dataKey="current" stroke="#60a5fa" fill="#60a5fa" fillOpacity={0.3} />
                <Radar name="Previous Year" dataKey="previous" stroke="#fbbf24" fill="#fbbf24" fillOpacity={0.3} />
                <Legend />
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Year-over-Year Volatility</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={volatilityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis dataKey="year" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" tickFormatter={(v) => `${v.toFixed(1)}%`} />
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                  labelStyle={{ color: '#f1f5f9' }}
                  formatter={(value) => `${value.toFixed(2)}%`}
                />
                <Legend />
                <Area type="monotone" dataKey="inflationChange" name="Inflation Δ" stroke="#60a5fa" fill="#60a5fa" fillOpacity={0.4} />
                <Area type="monotone" dataKey="interestChange" name="Interest Δ" stroke="#34d399" fill="#34d399" fillOpacity={0.4} />
                <Area type="monotone" dataKey="medicalChange" name="Medical Δ" stroke="#a78bfa" fill="#a78bfa" fillOpacity={0.4} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Stress Scenarios Table */}
      <div className="card section">
        <div className="card-header">
          <h3>Stress Test Scenarios</h3>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Scenario</th>
              <th>Inflation %</th>
              <th>Interest Rate %</th>
              <th>Medical Trend %</th>
              <th>Cat Factor</th>
              <th>Est. Loss Impact</th>
            </tr>
          </thead>
          <tbody>
            {stressScenarios.map(scenario => (
              <tr key={scenario.scenario}>
                <td style={{ fontWeight: scenario.scenario === 'Base Case' ? 600 : 400 }}>{scenario.scenario}</td>
                <td>{scenario.inflation.toFixed(2)}%</td>
                <td>{scenario.interest.toFixed(2)}%</td>
                <td>{scenario.medical.toFixed(2)}%</td>
                <td>{scenario.catFactor.toFixed(2)}x</td>
                <td style={{ 
                  color: scenario.lossImpact > 1.1 ? '#f87171' : scenario.lossImpact < 1 ? '#34d399' : '#fbbf24',
                  fontWeight: 600
                }}>
                  {(scenario.lossImpact * 100).toFixed(0)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Historical Data Table */}
      <div className="card section">
        <div className="card-header">
          <h3>Historical Economic Data</h3>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Year</th>
              <th>Inflation %</th>
              <th>Interest Rate %</th>
              <th>Medical Trend %</th>
              <th>Catastrophe Factor</th>
            </tr>
          </thead>
          <tbody>
            {data.map(row => (
              <tr key={row.year}>
                <td>{row.year}</td>
                <td>{row.inflation_pct?.toFixed(2)}%</td>
                <td>{row.interest_rate_pct?.toFixed(2)}%</td>
                <td>{row.medical_trend_pct?.toFixed(2)}%</td>
                <td>{row.catastrophe_factor?.toFixed(2)}x</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default EconomicScenarios
