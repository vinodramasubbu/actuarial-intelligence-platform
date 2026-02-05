# Actuary Dashboard with Actuary IQ

## Executive Summary

### The Problem Statement

Insurance companies face significant challenges in actuarial analysis and regulatory compliance:

1. **Complex Multi-Domain Analysis**: Actuarial decisions require simultaneous expertise across capital management, loss reserving, reinsurance, claims analysis, and economic forecasting—each requiring specialized knowledge.

2. **Regulatory Pressure**: Insurers must comply with multiple regulatory frameworks (Solvency II, NAIC RBC) while maintaining sufficient capital buffers and reserve adequacy.

3. **Stress Testing Requirements**: Regulators and boards demand comprehensive stress testing under various economic scenarios, but traditional tools lack the ability to synthesize cross-domain impacts.

4. **Time-Consuming Analysis**: Manual analysis across siloed data sources takes weeks, delaying critical business decisions and regulatory filings.

5. **Lack of Explainability**: Traditional models often produce results without clear audit trails or regulatory-compliant explanations.

---

## The Solution: Actuary IQ Multi-Agent System

**Actuary IQ** is an AI-powered actuarial analysis platform that leverages **Microsoft Agent Framework** with a **Concurrent Orchestration Pattern** to provide instant, comprehensive, compliance-ready insights.

### Architecture Overview

```
                                                        User Query
                                                            │
                    ┌──────────────────────────────────────────────────────────────────────────┐
                    │                  │                  │                 │                  │
                    ▼                  ▼                  ▼                 ▼                  ▼                           
          ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
          │ Capital Solvency│ │ Loss Reserving  │ │ Reinsurance     │ │ Claim Severity  │ │ Economic Stress │
          │ Agent           │ │ IBNR Agent      │ │ Impact Agent    │ │ Agent           │ │ Agent           │
          └─────────────────┘ └─────────────────┘ └─────────────────┘ └─────────────────┘ └─────────────────┘

                    │                 │                     │                   │                   │                  
                    └───────────────────────────────────────┬───────────────────────────────────────┘
                                                            ▼
                                                ┌──────────────────────────┐
                                                │ Compliance Explainability│
                                                │ Agent (Aggregator)       │
                                                └──────────────────────────┘
                                                            │
                                                            ▼
                                                Unified Compliance-Ready Report
```

---

## Dataset Description

The system analyzes **6 interconnected datasets** representing a P&C insurance company's operations:

### 1. **Claim Transactions** (`claim_transactions.csv`)
- **14,400+ individual claims** from 2015-2024
- Fields: `claim_id`, `accident_year`, `line_of_business`, `loss_amount_usd`, `paid_to_date_usd`, `status`, `injury_severity`
- Lines of Business: Auto BI, Auto PD, General Liability, Property
- Severity bands: Minor, Moderate, Severe, Catastrophic

### 2. **Claims Triangle** (`claims_triangle.csv`)
- **Loss development data** by accident year and development month
- Fields: `accident_year`, `development_month`, `incurred_loss_usd`, `paid_loss_usd`, `claim_count`
- Used for IBNR calculations and reserve projections
- Development periods: 12, 24, 36, 48, 60 months

### 3. **Policy Exposure** (`policy_exposure.csv`)
- **Premium and exposure data** by policy year and line of business
- Fields: `policy_year`, `line_of_business`, `earned_premium_usd`, `exposure_units`, `avg_limit_usd`
- Enables loss ratio and pricing analysis

### 4. **Reinsurance Treaties** (`reinsurance_treaties.csv`)
- **Treaty structures** for risk transfer
- Types: Quota Share (30% cession), Excess of Loss ($500K retention, $2M limit)
- Fields: `treaty_id`, `type`, `retention_usd`, `limit_usd`, `ceded_pct`

### 5. **Economic Scenarios** (`economic_scenarios.csv`)
- **Macroeconomic factors** for stress testing (2015-2024)
- Fields: `year`, `inflation_pct`, `interest_rate_pct`, `medical_trend_pct`, `catastrophe_factor`
- Enables scenario modeling and sensitivity analysis

### 6. **Capital Rules** (`capital_rules.csv`)
- **Regulatory capital parameters** for NAIC RBC and Solvency II
- Fields: `framework`, `reserve_risk_factor`, `premium_risk_factor`, `catastrophe_charge`
- Used for capital adequacy calculations

---

## The Six Expert Agents

Each agent is deployed in **Azure AI Foundry** and specializes in a specific actuarial domain:

### 1. **CapitalSolvencyAgent** 💰
**Problem Solved**: Calculates capital adequacy and regulatory compliance

| Capability | Description |
|------------|-------------|
| Solvency II SCR | Computes Solvency Capital Requirement |
| NAIC RBC Ratio | Calculates Risk-Based Capital by component |
| Economic Capital | Models capital under extreme scenarios |
| Buffer Analysis | Identifies capital shortfalls and surplus |

**Sample Questions**:
- "Calculate the current capital adequacy ratio against Solvency II SCR"
- "What is our RBC ratio breakdown by asset, underwriting, and credit risk?"

---

### 2. **LossReservingIBNRAgent** 📊
**Problem Solved**: Estimates unpaid claims and reserve adequacy

| Capability | Description |
|------------|-------------|
| Chain Ladder | Computes development factors and IBNR |
| Bornhuetter-Ferguson | Alternative IBNR estimation |
| Reserve Ranges | 75th/95th percentile uncertainty |
| Adverse Development | Identifies problematic accident years |

**Sample Questions**:
- "Estimate IBNR using the chain ladder method"
- "Which accident years have the highest reserve uncertainty?"

---

### 3. **ReinsuranceImpactAgent** 🛡️
**Problem Solved**: Analyzes reinsurance effectiveness and optimization

| Capability | Description |
|------------|-------------|
| Treaty Analysis | Evaluates quota share and XOL performance |
| Cession Ratios | Calculates recovery rates |
| Tail Risk | Assesses protection for large losses |
| Optimization | Recommends retention limit changes |

**Sample Questions**:
- "Analyze our quota share and XOL treaty effectiveness"
- "Should we increase or decrease our retention limit?"

---

### 4. **ClaimSeverityBehaviorAgent** 📈
**Problem Solved**: Analyzes claim patterns and severity trends

| Capability | Description |
|------------|-------------|
| Severity Trends | Tracks inflation by claim type |
| Large Loss Frequency | Monitors >$250K claims |
| Top Claims Analysis | Identifies high-severity patterns |
| Segmentation | Bands by minor/moderate/severe/catastrophic |

**Sample Questions**:
- "What's driving severity inflation—BI or PD claims?"
- "Analyze our top 10 highest severity claims"

---

### 5. **EconomicScenarioStressAgent** 🌡️
**Problem Solved**: Models economic impacts and stress scenarios

| Capability | Description |
|------------|-------------|
| Inflation Impact | Projects reserve strengthening needs |
| Interest Rate Sensitivity | Discounted reserve impacts |
| Recession Modeling | Combined economic stress effects |
| Medical Trends | Bodily injury reserve projections |

**Sample Questions**:
- "Model 5% claims inflation for 3 years on reserves"
- "What's the impact of a 100bps rate change?"

---

### 6. **ComplianceExplainabilityAgent** ✅
**Problem Solved**: Synthesizes insights and ensures regulatory compliance

| Capability | Description |
|------------|-------------|
| Report Aggregation | Combines all expert analyses |
| Compliance Mapping | Ensures Solvency II/RBC alignment |
| Recommendations | Prioritized, actionable insights |
| Audit Trail | Full explainability for regulators |

**Role**: Acts as the **aggregator** that synthesizes outputs from all 5 expert agents into a unified, compliance-ready report.

---

## Stress Tests & Scenario Analysis

Actuary IQ can perform comprehensive stress testing across multiple dimensions:

### Single-Factor Stress Tests
| Stress Type | Description | Example Query |
|-------------|-------------|---------------|
| **Inflation Shock** | Claims inflation at 5-8% | "Model 5% inflation for 3 years" |
| **Interest Rate** | ±100bps rate movements | "Impact of 100bps rate decrease?" |
| **Medical Cost Trend** | 4-7% medical inflation | "Project reserves under 7% medical inflation" |
| **Large Loss Spike** | Increased frequency >$250K | "What if large loss frequency doubles?" |
| **Catastrophe Event** | 1-in-100/200 year events | "Estimate net exposure to 1-in-100 cat event" |

### Compound Stress Scenarios
| Scenario | Components | Impact Analysis |
|----------|------------|-----------------|
| **Recession** | Unemployment 8%, frequency +15%, returns 2% | Solvency ratio, reserve adequacy |
| **Hard Market** | Inflation 8%, development +2σ, equity -25%, reinsurance delays | Capital, reserves, probability of ruin |
| **Stagflation** | High inflation + low growth + claims surge | Combined P&L and balance sheet impact |

### Regulatory Stress Tests
- **Solvency II 1-in-200 Year**: Full SCR calculation under extreme scenarios
- **NAIC RBC Stress**: Component-level risk factor analysis
- **ORSA Scenarios**: Own Risk and Solvency Assessment modeling

---

## Questions Actuary IQ Can Answer

### Capital & Solvency
- Calculate capital adequacy ratio vs Solvency II SCR
- Compute NAIC RBC ratio by risk component
- Model economic capital under 1-in-200 year stress
- Identify capital shortfalls and buffer levels

### Reserves & IBNR
- Estimate IBNR using Chain Ladder and Bornhuetter-Ferguson
- Quantify reserve uncertainty at 75th/95th percentiles
- Identify accident years with adverse development
- Assess probability of reserve deficiency

### Reinsurance
- Analyze quota share and XOL treaty effectiveness
- Calculate cession ratios and recovery rates
- Model net exposure to catastrophe events
- Optimize retention limits vs premium savings

### Claims Analysis
- Track severity trends by line of business
- Analyze top 10 highest severity claims
- Project large loss frequency
- Segment claims by severity band

### Economic Scenarios
- Model inflation impact on reserves and capital
- Assess interest rate sensitivity
- Run recession and stagflation scenarios
- Project medical cost trend impacts

### Comprehensive Analysis
- Full portfolio actuarial review
- Board-level executive summaries
- Year-end reserving recommendations
- Regulatory compliance assessments

---

## Complex Multi-Agent Analysis Examples

The true power of Actuary IQ emerges when multiple agents collaborate on complex, cross-domain questions. Here are examples of sophisticated analyses that require all 6 agents working together:

### 🔥 Example 1: Compound Stress Scenario with Full Impact Assessment

**Query:**
> "Run a compound stress scenario: claims inflation 8% for 3 years, loss development deteriorates by +2σ, equity markets fall 25%, and reinsurance recoveries delayed 12 months. Estimate impact on reserves, capital adequacy, solvency ratio, and probability of ruin."

**Agents Involved & Their Contributions:**

| Agent | Analysis Performed |
|-------|-------------------|
| **EconomicScenarioStressAgent** | Models 8% inflation impact on future claims, projects reserve strengthening of $12.4M over 3 years |
| **LossReservingIBNRAgent** | Recalculates IBNR with +2σ development factors, identifies $8.7M additional reserve need |
| **CapitalSolvencyAgent** | Recomputes SCR with 25% equity shock, shows solvency ratio dropping from 185% to 127% |
| **ReinsuranceImpactAgent** | Models delayed recoveries, quantifies $4.2M liquidity impact and net retention exposure |
| **ClaimSeverityBehaviorAgent** | Projects severity inflation amplifying large loss frequency by 23% |
| **ComplianceExplainabilityAgent** | Synthesizes into board-ready report with probability of ruin at 2.3% (up from 0.4%) |

---

### 📊 Example 2: Year-End Reserving with Regulatory Implications

**Query:**
> "Prepare year-end reserving recommendations. Should we strengthen or release reserves? Quantify the impact on underwriting profit, capital position, and provide regulatory compliance assessment for both Solvency II and NAIC RBC."

**Agents Involved & Their Contributions:**

| Agent | Analysis Performed |
|-------|-------------------|
| **LossReservingIBNRAgent** | Chain Ladder shows $5.2M redundancy, Bornhuetter-Ferguson shows $2.1M deficiency; recommends booking midpoint |
| **ClaimSeverityBehaviorAgent** | Identifies BI severity trend acceleration requiring $1.8M additional reserve for recent accident years |
| **EconomicScenarioStressAgent** | Medical inflation trending at 6.2% vs 4% assumed; recommends $3.1M strengthening |
| **CapitalSolvencyAgent** | Models reserve change impact: +$5M strengthening reduces RBC ratio by 8 points but stays above 200% threshold |
| **ReinsuranceImpactAgent** | Confirms $1.2M recoverable on XOL treaties not yet booked |
| **ComplianceExplainabilityAgent** | Recommends $3.5M net strengthening; documents full audit trail for regulators |

---

### 🌪️ Example 3: Catastrophe Scenario with Reinsurance Breach Analysis

**Query:**
> "Estimate our net exposure to a 1-in-100 year catastrophe event. How much would breach our reinsurance aggregate limits? What is the capital impact and do we remain solvent under Solvency II?"

**Agents Involved & Their Contributions:**

| Agent | Analysis Performed |
|-------|-------------------|
| **EconomicScenarioStressAgent** | Models 1-in-100 year cat with gross loss of $18.5M based on historical catastrophe factors |
| **ReinsuranceImpactAgent** | XOL treaty covers $15M above $500K retention; aggregate limit breached by $3.2M; net exposure $6.7M |
| **ClaimSeverityBehaviorAgent** | Property and Auto PD lines most exposed; projects 340 claims with 28 exceeding severity threshold |
| **LossReservingIBNRAgent** | Cat claims typically develop 18% adverse; recommends $1.2M IBNR margin for cat event |
| **CapitalSolvencyAgent** | Post-cat capital ratio: 156% (above 100% SCR); economic capital buffer reduced by $8.4M |
| **ComplianceExplainabilityAgent** | Confirms Solvency II compliance maintained; recommends reviewing XOL aggregate limit for renewal |

---

### 📈 Example 4: Medical Cost Trend Deep Dive

**Query:**
> "Analyze the impact of medical cost inflation trends on bodily injury reserves. Project reserve development under high (7%) vs moderate (4%) medical inflation. Which accident years are most sensitive? What pricing actions are needed?"

**Agents Involved & Their Contributions:**

| Agent | Analysis Performed |
|-------|-------------------|
| **EconomicScenarioStressAgent** | Models 7% vs 4% medical inflation: $6.8M vs $2.9M additional reserve need over 5 years |
| **ClaimSeverityBehaviorAgent** | BI claims averaging $42K, up 18% over 3 years; 67% of severity driven by medical costs |
| **LossReservingIBNRAgent** | Accident years 2022-2024 most sensitive (still developing); 2023 shows 12% adverse development |
| **CapitalSolvencyAgent** | High medical scenario requires $4.1M additional capital; reserve risk factor increases to 0.52 |
| **ReinsuranceImpactAgent** | Large BI claims ($250K+) represent 34% of incurred but 8% of count; XOL increasingly valuable |
| **ComplianceExplainabilityAgent** | Recommends 8% BI rate increase to maintain loss ratio; documents trend analysis for rate filing |

---

### 🏦 Example 5: Board-Level Strategic Assessment

**Query:**
> "Prepare an executive summary for the Board covering: current financial health, top 3 risks, reserve adequacy, capital position, reinsurance effectiveness, and strategic recommendations for next fiscal year."

**Agents Involved & Their Contributions:**

| Agent | Analysis Performed |
|-------|-------------------|
| **CapitalSolvencyAgent** | Current Position: Solvency II ratio 185%, RBC ratio 312%, $28M surplus capital |
| **LossReservingIBNRAgent** | Reserve adequacy: 95% confidence interval, $2.1M favorable development YTD |
| **ClaimSeverityBehaviorAgent** | Risk #1: BI severity inflation at 8.2% (above 5% assumption); Risk #2: Large loss frequency up 15% |
| **EconomicScenarioStressAgent** | Risk #3: Interest rate sensitivity on discounted reserves ($4.2M per 100bps) |
| **ReinsuranceImpactAgent** | XOL treaty performing well (23% recovery rate); quota share cost-effective at 12% margin |
| **ComplianceExplainabilityAgent** | Strategic recommendations: (1) Increase BI rates 7-10%, (2) Raise XOL aggregate limit $5M, (3) Strengthen 2023 reserves $1.5M |

---

### 💼 Example 6: Reinsurance Optimization Analysis

**Query:**
> "Should we increase or decrease our excess of loss retention limit? Model the trade-off between premium savings and retained volatility. What is the optimal retention level for our risk appetite?"

**Agents Involved & Their Contributions:**

| Agent | Analysis Performed |
|-------|-------------------|
| **ReinsuranceImpactAgent** | Current $500K retention: $2.1M annual premium, 23% recovery rate; models $750K and $1M alternatives |
| **ClaimSeverityBehaviorAgent** | 47 claims >$500K over 5 years (avg 9.4/year); 18 claims >$750K; 8 claims >$1M |
| **LossReservingIBNRAgent** | Retained volatility increases 34% at $750K retention, 58% at $1M retention |
| **CapitalSolvencyAgent** | $750K retention saves $380K premium but requires $2.8M additional capital; $1M requires $5.1M |
| **EconomicScenarioStressAgent** | Under recession scenario, $1M retention probability of ruin increases from 0.4% to 1.9% |
| **ComplianceExplainabilityAgent** | Recommends maintaining $500K retention; premium savings don't justify capital and risk increase |

---

### 🔍 Example 7: Regulatory Compliance Deep Dive

**Query:**
> "Assess our compliance with Solvency II and NAIC RBC requirements. Identify any areas where we may fall below regulatory thresholds under stress. What management actions are available?"

**Agents Involved & Their Contributions:**

| Agent | Analysis Performed |
|-------|-------------------|
| **CapitalSolvencyAgent** | Solvency II: SCR €45.2M, Own Funds €83.7M (185%); NAIC RBC: ACL $31.2M, TAC $97.4M (312%) |
| **LossReservingIBNRAgent** | Reserve stress (+10% development): drops solvency to 164%, RBC to 285% - both compliant |
| **EconomicScenarioStressAgent** | Combined stress (cat + recession + inflation): solvency drops to 118%, near supervisory ladder |
| **ReinsuranceImpactAgent** | Reinsurer downgrade scenario: $8.4M additional capital charge under Solvency II |
| **ClaimSeverityBehaviorAgent** | Underwriting risk charge: €12.8M (28% of total SCR); driven by BI severity trend |
| **ComplianceExplainabilityAgent** | Management actions: (1) Call $10M contingent capital, (2) Reduce underwriting 15%, (3) Purchase additional cat cover |

---

### 📉 Example 8: Loss Development Pattern Investigation

**Query:**
> "Compare paid loss development patterns versus incurred loss development. Identify any warning signs of case reserve inadequacy. Which accident years and lines of business need attention?"

**Agents Involved & Their Contributions:**

| Agent | Analysis Performed |
|-------|-------------------|
| **LossReservingIBNRAgent** | Paid-to-incurred ratio analysis: 2023 GL showing 12% gap vs expected; indicates case reserve weakness |
| **ClaimSeverityBehaviorAgent** | GL claims in 2023: average case reserve $18K but average ultimate $24K; systematic under-reserving |
| **ReinsuranceImpactAgent** | Under-reserved GL claims approaching XOL attachment; 7 claims may breach if development continues |
| **CapitalSolvencyAgent** | GL reserve deficiency estimate: $2.8M; capital impact manageable but monitoring required |
| **EconomicScenarioStressAgent** | Legal cost inflation 9.2% in GL segment; driving adverse development |
| **ComplianceExplainabilityAgent** | Recommends: (1) Claims audit on 2023 GL, (2) Adjust case reserve guidelines, (3) Book $2M IBNR margin |

---

### 🎯 Why Multi-Agent Collaboration Matters

Each of these complex queries would traditionally require:
- **4-6 weeks** of manual analysis across siloed teams
- **Multiple spreadsheets** with version control issues
- **Separate reports** that don't synthesize cross-domain impacts
- **Limited stress testing** due to model complexity

With Actuary IQ's concurrent multi-agent architecture:
- **Instant responses** (30-60 seconds)
- **Unified analysis** across all domains simultaneously
- **Automatic synthesis** through ComplianceExplainabilityAgent
- **Full audit trail** and regulatory-ready documentation
- **Unlimited scenario combinations** for stress testing

---

## Technology Stack

| Component | Technology |
|-----------|------------|
| **AI Orchestration** | Microsoft Agent Framework (azure-ai-agents) |
| **Pattern** | Concurrent Workflow with Aggregation |
| **Agent Hosting** | Azure AI Foundry |
| **API Layer** | Azure Functions (Python v2) |
| **Frontend** | React + Vite |
| **Visualization** | Recharts |
| **Authentication** | Azure DefaultAzureCredential |

---

## Getting Started

### Prerequisites
- Python 3.11+
- Node.js 18+
- Azure CLI (authenticated)
- Azure AI Foundry project with deployed agents

### Run the API
```bash
cd ActuarialIQ
pip install -r requirements.txt
func start
```

### Run the Dashboard
```bash
cd actuaryiq-dashboard
npm install
npm run dev
```

### Access
- **Dashboard**: http://localhost:5173
- **API**: http://localhost:7071/api/analyze
- **Health Check**: http://localhost:7071/api/health

---

## License

MIT License - See LICENSE file for details.
