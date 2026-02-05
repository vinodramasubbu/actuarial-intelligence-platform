import { useMemo } from 'react'
import { 
  BarChart, Bar, PieChart, Pie, Cell, ComposedChart, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Line
} from 'recharts'
import { Umbrella, DollarSign, Shield, Percent } from 'lucide-react'

const COLORS = ['#60a5fa', '#34d399', '#a78bfa', '#fbbf24', '#f87171']

const formatCurrency = (value) => {
  if (value >= 1000000000) return `$${(value / 1000000000).toFixed(1)}B`
  if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`
  if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`
  return `$${value}`
}

function ReinsuranceView({ data, claims }) {
  const treaties = useMemo(() => data || [], [data])
  
  const quotaShare = useMemo(() => treaties.find(t => t.type === 'Quota Share'), [treaties])
  const excessOfLoss = useMemo(() => treaties.find(t => t.type === 'Excess of Loss'), [treaties])

  const claimsAnalysis = useMemo(() => {
    if (!claims.length) return []
    
    const qsCeded = quotaShare?.ceded_pct || 30
    const xolRetention = excessOfLoss?.retention_usd || 500000
    const xolLimit = excessOfLoss?.limit_usd || 2000000

    return claims.map(claim => {
      const gross = claim.loss_amount_usd || 0
      
      // Apply quota share first
      const qsRetained = gross * (1 - qsCeded / 100)
      const qsCededAmt = gross * (qsCeded / 100)
      
      // Apply XOL to retained portion
      let xolCeded = 0
      let netRetained = qsRetained
      
      if (qsRetained > xolRetention) {
        const excessAmt = qsRetained - xolRetention
        xolCeded = Math.min(excessAmt, xolLimit - xolRetention)
        netRetained = xolRetention + Math.max(0, qsRetained - xolLimit)
      }
      
      return {
        ...claim,
        gross,
        qsCeded: qsCededAmt,
        xolCeded,
        netRetained,
        totalCeded: qsCededAmt + xolCeded
      }
    })
  }, [claims, quotaShare, excessOfLoss])

  const stats = useMemo(() => {
    const totalGross = claimsAnalysis.reduce((sum, c) => sum + c.gross, 0)
    const totalQsCeded = claimsAnalysis.reduce((sum, c) => sum + c.qsCeded, 0)
    const totalXolCeded = claimsAnalysis.reduce((sum, c) => sum + c.xolCeded, 0)
    const totalNet = claimsAnalysis.reduce((sum, c) => sum + c.netRetained, 0)
    const cessionRate = totalGross > 0 ? ((totalQsCeded + totalXolCeded) / totalGross) * 100 : 0
    
    return { totalGross, totalQsCeded, totalXolCeded, totalNet, cessionRate }
  }, [claimsAnalysis])

  const cessionByYear = useMemo(() => {
    const grouped = {}
    claimsAnalysis.forEach(claim => {
      const year = claim.accident_year
      if (!grouped[year]) grouped[year] = { year, gross: 0, qsCeded: 0, xolCeded: 0, net: 0 }
      grouped[year].gross += claim.gross
      grouped[year].qsCeded += claim.qsCeded
      grouped[year].xolCeded += claim.xolCeded
      grouped[year].net += claim.netRetained
    })
    return Object.values(grouped).sort((a, b) => a.year - b.year)
  }, [claimsAnalysis])

  const cessionByLOB = useMemo(() => {
    const grouped = {}
    claimsAnalysis.forEach(claim => {
      const lob = claim.line_of_business
      if (!grouped[lob]) grouped[lob] = { lob, gross: 0, ceded: 0, net: 0 }
      grouped[lob].gross += claim.gross
      grouped[lob].ceded += claim.totalCeded
      grouped[lob].net += claim.netRetained
    })
    return Object.values(grouped)
  }, [claimsAnalysis])

  const pieData = useMemo(() => [
    { name: 'Net Retained', value: stats.totalNet },
    { name: 'QS Ceded', value: stats.totalQsCeded },
    { name: 'XOL Ceded', value: stats.totalXolCeded },
  ], [stats])

  const largeClaimImpact = useMemo(() => {
    const retention = excessOfLoss?.retention_usd || 500000
    const largeClaims = claimsAnalysis.filter(c => c.gross > retention)
    
    return {
      count: largeClaims.length,
      grossAmount: largeClaims.reduce((sum, c) => sum + c.gross, 0),
      xolRecovery: largeClaims.reduce((sum, c) => sum + c.xolCeded, 0)
    }
  }, [claimsAnalysis, excessOfLoss])

  const volatilityReduction = useMemo(() => {
    // Calculate standard deviation of gross vs net by year
    const grossValues = cessionByYear.map(y => y.gross)
    const netValues = cessionByYear.map(y => y.net)
    
    const grossMean = grossValues.reduce((a, b) => a + b, 0) / grossValues.length
    const netMean = netValues.reduce((a, b) => a + b, 0) / netValues.length
    
    const grossStd = Math.sqrt(grossValues.reduce((sum, v) => sum + Math.pow(v - grossMean, 2), 0) / grossValues.length)
    const netStd = Math.sqrt(netValues.reduce((sum, v) => sum + Math.pow(v - netMean, 2), 0) / netValues.length)
    
    const reduction = grossStd > 0 ? ((grossStd - netStd) / grossStd) * 100 : 0
    
    return { grossStd, netStd, reduction }
  }, [cessionByYear])

  return (
    <div className="reinsurance-view">
      <div className="page-header">
        <h1>Reinsurance Analysis</h1>
        <p>Quota share, excess-of-loss structures, and cession analysis</p>
      </div>

      {/* Stats */}
      <div className="grid-4 section">
        <div className="stat-card">
          <div className="stat-icon blue"><DollarSign size={20} /></div>
          <span className="stat-label">Gross Losses</span>
          <span className="stat-value">{formatCurrency(stats.totalGross)}</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple"><Umbrella size={20} /></div>
          <span className="stat-label">Total Ceded</span>
          <span className="stat-value">{formatCurrency(stats.totalQsCeded + stats.totalXolCeded)}</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><Shield size={20} /></div>
          <span className="stat-label">Net Retained</span>
          <span className="stat-value">{formatCurrency(stats.totalNet)}</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon orange"><Percent size={20} /></div>
          <span className="stat-label">Cession Rate</span>
          <span className="stat-value">{stats.cessionRate.toFixed(1)}%</span>
        </div>
      </div>

      {/* Treaty Summary */}
      <div className="grid-2 section">
        <div className="card">
          <div className="card-header">
            <h3>Treaty Structure</h3>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Treaty ID</th>
                <th>Type</th>
                <th>Retention</th>
                <th>Limit</th>
                <th>Ceded %</th>
              </tr>
            </thead>
            <tbody>
              {treaties.map(treaty => (
                <tr key={treaty.treaty_id}>
                  <td>{treaty.treaty_id}</td>
                  <td>{treaty.type}</td>
                  <td>{treaty.retention_usd ? formatCurrency(treaty.retention_usd) : 'N/A'}</td>
                  <td>{treaty.limit_usd || 'Unlimited'}</td>
                  <td>{treaty.ceded_pct ? `${treaty.ceded_pct}%` : 'N/A'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          
          <div style={{ marginTop: '20px', padding: '16px', background: 'var(--bg-card)', borderRadius: '8px' }}>
            <h4 style={{ marginBottom: '12px', color: 'var(--text-secondary)' }}>Volatility Reduction</h4>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '20px' }}>
              <div>
                <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Gross Std Dev</span>
                <div style={{ fontSize: '18px', fontWeight: 600 }}>{formatCurrency(volatilityReduction.grossStd)}</div>
              </div>
              <div>
                <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Net Std Dev</span>
                <div style={{ fontSize: '18px', fontWeight: 600 }}>{formatCurrency(volatilityReduction.netStd)}</div>
              </div>
              <div>
                <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Reduction</span>
                <div style={{ fontSize: '18px', fontWeight: 600, color: '#34d399' }}>{volatilityReduction.reduction.toFixed(1)}%</div>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Loss Distribution</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {pieData.map((entry, index) => (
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
      </div>

      {/* Cession Charts */}
      <div className="grid-2 section">
        <div className="card">
          <div className="card-header">
            <h3>Gross vs Net by Year</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={cessionByYear}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis dataKey="year" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" tickFormatter={formatCurrency} />
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                  labelStyle={{ color: '#f1f5f9' }}
                  formatter={(value) => formatCurrency(value)}
                />
                <Legend />
                <Bar dataKey="gross" name="Gross" fill="#60a5fa" />
                <Bar dataKey="net" name="Net Retained" fill="#34d399" />
                <Line type="monotone" dataKey="qsCeded" name="QS Ceded" stroke="#a78bfa" strokeWidth={2} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Cession by Line of Business</h3>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cessionByLOB} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis type="number" stroke="#94a3b8" tickFormatter={formatCurrency} />
                <YAxis type="category" dataKey="lob" stroke="#94a3b8" width={80} />
                <Tooltip 
                  contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                  labelStyle={{ color: '#f1f5f9' }}
                  formatter={(value) => formatCurrency(value)}
                />
                <Legend />
                <Bar dataKey="net" name="Net" fill="#34d399" stackId="a" />
                <Bar dataKey="ceded" name="Ceded" fill="#a78bfa" stackId="a" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Stacked Area Chart */}
      <div className="card section">
        <div className="card-header">
          <h3>Cession Breakdown Over Time</h3>
        </div>
        <div className="chart-container large">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={cessionByYear}>
              <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
              <XAxis dataKey="year" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" tickFormatter={formatCurrency} />
              <Tooltip 
                contentStyle={{ background: '#334155', border: '1px solid #475569', borderRadius: '8px' }}
                labelStyle={{ color: '#f1f5f9' }}
                formatter={(value) => formatCurrency(value)}
              />
              <Legend />
              <Area type="monotone" dataKey="net" name="Net Retained" stackId="1" stroke="#34d399" fill="#34d399" fillOpacity={0.6} />
              <Area type="monotone" dataKey="qsCeded" name="Quota Share Ceded" stackId="1" stroke="#60a5fa" fill="#60a5fa" fillOpacity={0.6} />
              <Area type="monotone" dataKey="xolCeded" name="XOL Ceded" stackId="1" stroke="#a78bfa" fill="#a78bfa" fillOpacity={0.6} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Large Claims Impact */}
      <div className="card section">
        <div className="card-header">
          <h3>Large Claims Analysis (Excess of {formatCurrency(excessOfLoss?.retention_usd || 500000)})</h3>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', padding: '16px 0' }}>
          <div style={{ textAlign: 'center', padding: '20px', background: 'var(--bg-card)', borderRadius: '8px' }}>
            <div style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '8px' }}>Large Claims Count</div>
            <div style={{ fontSize: '28px', fontWeight: 700, color: '#f87171' }}>{largeClaimImpact.count}</div>
          </div>
          <div style={{ textAlign: 'center', padding: '20px', background: 'var(--bg-card)', borderRadius: '8px' }}>
            <div style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '8px' }}>Gross Large Losses</div>
            <div style={{ fontSize: '28px', fontWeight: 700, color: '#fbbf24' }}>{formatCurrency(largeClaimImpact.grossAmount)}</div>
          </div>
          <div style={{ textAlign: 'center', padding: '20px', background: 'var(--bg-card)', borderRadius: '8px' }}>
            <div style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '8px' }}>XOL Recovery</div>
            <div style={{ fontSize: '28px', fontWeight: 700, color: '#34d399' }}>{formatCurrency(largeClaimImpact.xolRecovery)}</div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ReinsuranceView
