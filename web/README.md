# ActuaryIQ Analytics Dashboard

A comprehensive React-based visualization platform for actuarial analysis, designed to support insurance reserving, scenario testing, and capital adequacy assessment using 10 years of longitudinal insurance experience data (2015-2024).

![Dashboard](https://img.shields.io/badge/React-18.x-blue) ![Charts](https://img.shields.io/badge/Recharts-2.x-green) ![License](https://img.shields.io/badge/License-MIT-yellow)

---

## 📋 Table of Contents

- [Overview](#overview)
- [Getting Started](#getting-started)
- [Dashboard Views](#dashboard-views)
- [Data Interpretation Guide](#data-interpretation-guide)
- [Key Actuarial Concepts](#key-actuarial-concepts)
- [Data Sources](#data-sources)

---

## Overview

The ActuaryIQ Dashboard provides interactive visualizations for:

- **Loss Development Analysis** - Track how claims mature over time
- **Severity & Tail Risk Detection** - Identify high-severity claims and distributional patterns
- **Reserve Adequacy Assessment** - Estimate IBNR and ultimate losses
- **Reinsurance Modeling** - Analyze gross vs. net retention and cession effectiveness
- **Economic Sensitivity Testing** - Evaluate impact of inflation, interest rates, and catastrophe events
- **Capital & Solvency Analysis** - Assess capital requirements under RBC and Solvency II frameworks

---

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
cd actuaryiq-dashboard
npm install
```

### Running the Dashboard

```bash
npm run dev
```

The dashboard will be available at `http://localhost:5173`

---

## Dashboard Views

### 1. 📊 Dashboard (Overview)

**Purpose:** Executive summary of the entire insurance portfolio

**Key Metrics:**
| Metric | Description |
|--------|-------------|
| Total Claims | Count of all claim transactions in the dataset |
| Total Incurred | Sum of all loss amounts (paid + reserves) |
| Total Paid | Actual payments made to date |
| Open Claims | Claims still in process |

**Charts:**
- **Claims Trend by Accident Year** - Shows claim volume growth over time
- **Incurred vs Paid** - Compares ultimate loss estimates against actual payments
- **Claims by Line of Business** - Portfolio mix across Auto BI, Auto PD, GL, Property
- **Severity Distribution** - Breakdown by Minor, Moderate, Severe categories
- **Loss Ratio Trend** - Incurred losses as percentage of earned premium
- **Economic Indicators** - Overlay of inflation, interest rates, medical trends

---

### 2. 📁 Claims Analysis

**Purpose:** Deep-dive into claim-level severity and distribution patterns

**Filters Available:**
- Accident Year
- Line of Business
- Injury Severity

**How to Interpret:**

| Chart | What It Shows | Key Insights |
|-------|---------------|--------------|
| Severity by LOB | Stacked count of Minor/Moderate/Severe by line | Identify which lines have higher tail risk |
| Loss Size Distribution | Histogram of claim amounts in buckets | Understand the shape of the severity distribution |
| Severity Trend | How severity mix changes over time | Detect if severe claims are increasing |
| Avg Severity by LOB | Mean loss per claim by line | Compare relative costliness across lines |
| Incurred vs Paid Scatter | Each point is a claim | Points far from diagonal have large reserves |

**Interpretation Tips:**
- Claims clustering in the "Severe" category warrant closer review
- Large gaps between incurred and paid indicate significant case reserves
- Property and Auto BI typically show higher average severities

---

### 3. 🔺 Loss Triangles

**Purpose:** Reserving analysis using Chain Ladder methodology

**Views:**
- **Incurred Triangle** - Case reserves + payments
- **Paid Triangle** - Actual cash outflows only

**Triangle Table Structure:**
```
         Development Month
AY       12M    24M    36M    48M    60M
2015    $2.4M  $5.5M  $9.1M  $12.8M $16.5M
2016    $2.7M  $5.3M  $8.8M  $12.6M $15.5M
...
```

**How to Read:**
- **Rows** = Accident Years (when losses occurred)
- **Columns** = Development Periods (time since accident)
- Values show cumulative losses at each development stage

**Key Metrics:**

| Metric | Formula | Interpretation |
|--------|---------|----------------|
| Age-to-Age Factor | Loss(t+1) / Loss(t) | How much losses grow between periods |
| IBNR | Ultimate - Current | Losses incurred but not yet reported/reserved |
| Development % | Current / Ultimate | How "mature" a year's losses are |

**Typical Patterns:**
- Early development periods show high factors (1.5-2.0x)
- Factors should approach 1.0 as losses mature
- Factors > 1.0 in late periods indicate adverse development

---

### 4. 📈 Exposure & Policy Analysis

**Purpose:** Understand premium and exposure trends for normalization

**Key Metrics:**

| Metric | Description |
|--------|-------------|
| Earned Premium | Revenue recognized during the period |
| Exposure Units | Risk-adjusted policy count measure |
| Avg Limit | Average policy limit by line |
| Premium/Exposure | Rate per unit of exposure |

**Charts Explained:**

- **Premium & Exposure Trend** - Should generally move together; divergence indicates rate changes
- **Premium Growth Rate** - Year-over-year change; negative values (red) indicate shrinking portfolio
- **Premium by LOB** - Portfolio concentration risk
- **Premium per Exposure** - Effective rate trend; increasing = rate hardening

**Use Cases:**
- Normalize loss ratios by exposure
- Identify rate adequacy trends
- Detect portfolio mix shifts

---

### 5. 📉 Economic Scenarios

**Purpose:** Stress testing and sensitivity analysis

**Economic Factors:**

| Factor | Typical Range | Impact on Losses |
|--------|---------------|------------------|
| Inflation % | 2-6% | Higher inflation → higher severity |
| Interest Rate % | 1-7% | Higher rates → lower reserve NPV |
| Medical Trend % | 3-7% | Higher trend → higher BI/medical claims |
| Catastrophe Factor | 1.0-1.5x | Multiplier for natural disaster years |

**Stress Scenarios Table:**

| Scenario | Description | Expected Loss Impact |
|----------|-------------|---------------------|
| Base Case | Current assumptions | 100% |
| High Inflation | 50% higher inflation | +15% losses |
| Rising Rates | 2x interest rates | -5% losses (discount benefit) |
| Catastrophe Stress | 1.5x cat factor | +35% losses |
| Medical Surge | 80% higher medical trend | +25% losses |
| Combined Stress | All adverse factors | +70% losses |

**Interpretation:**
- Use the radar chart to compare current vs. prior year assumptions
- Volatility chart shows year-over-year changes in assumptions
- Real rate spread (interest - inflation) affects investment income

---

### 6. ☂️ Reinsurance Analysis

**Purpose:** Analyze risk transfer effectiveness and net retention

**Treaty Types:**

| Type | How It Works | Example |
|------|--------------|---------|
| Quota Share | Cede fixed % of all losses | 30% ceded on every claim |
| Excess of Loss (XOL) | Cede losses above retention | Retention $500K, Limit $2M |

**Key Metrics:**

| Metric | Formula | Interpretation |
|--------|---------|----------------|
| Gross Losses | Total incurred before reinsurance | Full risk exposure |
| Ceded Losses | QS Ceded + XOL Ceded | Amount transferred to reinsurers |
| Net Retained | Gross - Ceded | Company's actual exposure |
| Cession Rate | Ceded / Gross | % of risk transferred |
| Volatility Reduction | (Gross StdDev - Net StdDev) / Gross StdDev | Smoothing effect of reinsurance |

**Large Claims Analysis:**
- Shows claims exceeding XOL retention ($500K)
- XOL Recovery = amount reinsurers pay on large claims
- Key for understanding tail risk mitigation

**Interpretation Tips:**
- Higher cession rate = more protection but higher cost
- XOL primarily protects against severity spikes
- Quota share provides proportional smoothing
- Volatility reduction % shows how much reinsurance stabilizes results

---

### 7. 🏛️ Capital & Solvency Analysis

**Purpose:** Assess capital adequacy under regulatory frameworks

**Frameworks Compared:**

| Framework | Reserve Risk | Premium Risk | Cat Charge | Use Case |
|-----------|--------------|--------------|------------|----------|
| NAIC RBC | 45% | 30% | 20% | US regulatory standard |
| Solvency II | 50% | 35% | 25% | European standard (stricter) |

**Capital Calculation:**
```
Total Capital = √(Reserve Risk² + Premium Risk²) + Catastrophe Charge
```

**Key Metrics:**

| Metric | Target | Interpretation |
|--------|--------|----------------|
| Capital Ratio | 30-50% of reserves | Required capital as % of liabilities |
| Solvency Ratio | >150% | Available capital / Required capital |
| Stress Impact | <70% increase | Capital sensitivity to adverse scenarios |

**Stress Testing:**
- Shows capital needs under various adverse scenarios
- Green bars = base case
- Yellow bars = moderate stress
- Red bars = severe stress

**Key Insights Panel:**
- **Reserve Adequacy** - Are current reserves sufficient?
- **Solvency Position** - Is capital buffer adequate?
- **Stress Sensitivity** - How vulnerable to adverse scenarios?

---

## Key Actuarial Concepts

### Loss Development
Losses "develop" over time as more information becomes available. Early estimates are uncertain; later estimates converge to ultimate values.

### IBNR (Incurred But Not Reported)
Losses that have occurred but haven't been reported or fully reserved. Estimated using development patterns from historical data.

### Chain Ladder Method
Standard reserving technique that applies historical development factors to current losses to project ultimate values.

### Loss Ratio
```
Loss Ratio = Incurred Losses / Earned Premium
```
- < 60%: Profitable
- 60-80%: Typical
- > 80%: Potentially unprofitable

### Combined Ratio
```
Combined Ratio = Loss Ratio + Expense Ratio
```
- < 100%: Underwriting profit
- > 100%: Underwriting loss

---

## Data Sources

The dashboard uses six interconnected CSV datasets:

| File | Records | Purpose |
|------|---------|---------|
| `claim_transactions.csv` | 14,402 | Individual claim details |
| `claims_triangle.csv` | 51 | Cumulative loss development |
| `policy_exposure.csv` | 41 | Premium and exposure by year/LOB |
| `economic_scenarios.csv` | 10 | Annual economic assumptions |
| `reinsurance_treaties.csv` | 2 | Treaty structures |
| `capital_rules.csv` | 2 | Capital framework parameters |

---

## Technology Stack

- **React 18** - UI framework
- **Vite** - Build tool
- **Recharts** - Charting library
- **PapaParse** - CSV parsing
- **Lucide React** - Icons

---

## License

This project is for demonstration and educational purposes. The synthetic data does not contain any real or proprietary information.

---

## Support

For questions about actuarial interpretation, consult with a qualified actuary. For technical issues, review the browser console for errors.
