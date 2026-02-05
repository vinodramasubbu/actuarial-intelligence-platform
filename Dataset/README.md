# ActuarialIQ Dataset Generator

This repository contains synthetic actuarial datasets designed to model a **Property & Casualty (P&C) insurance company's operations**. These datasets enable comprehensive actuarial analysis including reserving, pricing, reinsurance optimization, and regulatory capital calculations.

---

## 📊 Dataset Overview

| Dataset | Records | Description |
|---------|---------|-------------|
| [policy_exposure.csv](policy_exposure.csv) | 40 | Premium and exposure data by line of business |
| [claim_transactions.csv](claim_transactions.csv) | 14,402 | Individual claim records with payment details |
| [claims_triangle.csv](claims_triangle.csv) | 52 | Aggregated loss development triangle |
| [economic_scenarios.csv](economic_scenarios.csv) | 10 | Macroeconomic indicators and trend factors |
| [reinsurance_treaties.csv](reinsurance_treaties.csv) | 2 | Reinsurance program structure |
| [capital_rules.csv](capital_rules.csv) | 2 | Regulatory capital parameters |

---

## 📁 Detailed Dataset Descriptions

### 1. Policy Exposure (`policy_exposure.csv`)

The foundation of actuarial analysis — captures the insurance portfolio's size, premium income, and risk exposure.

| Column | Type | Description |
|--------|------|-------------|
| `policy_year` | Integer | Year of coverage (2015-2024) |
| `line_of_business` | String | Insurance product line |
| `earned_premium_usd` | Float | Revenue earned from policies |
| `exposure_units` | Integer | Count of insured units (vehicles, properties, etc.) |
| `avg_limit_usd` | Float | Average policy limit per exposure |

**Lines of Business:**
- **Auto BI** — Automobile Bodily Injury Liability
- **Auto PD** — Automobile Property Damage Liability
- **GL** — General Liability
- **Property** — Commercial Property Insurance

**Actuarial Applications:**
- Premium adequacy analysis
- Exposure-based pricing models
- Loss ratio calculations
- Market share and growth analysis

---

### 2. Claim Transactions (`claim_transactions.csv`)

Individual claim records used for claims management, severity analysis, and loss development tracking.

| Column | Type | Description |
|--------|------|-------------|
| `claim_id` | String | Unique claim identifier (CLM######) |
| `accident_year` | Integer | Year when the loss occurred |
| `line_of_business` | String | Links to policy exposure |
| `loss_amount_usd` | Float | Total estimated/ultimate loss |
| `paid_to_date_usd` | Float | Cumulative amount paid |
| `status` | String | Open or Closed |
| `injury_severity` | String | Minor, Moderate, or Severe |

**Actuarial Applications:**
- Individual claim reserving (case reserves)
- Severity distribution fitting
- Large loss analysis
- Litigation propensity studies
- Claim closure rate analysis

---

### 3. Claims Triangle (`claims_triangle.csv`)

The **heart of reserve estimation** — an aggregated loss development triangle essential for IBNR calculations.

| Column | Type | Description |
|--------|------|-------------|
| `accident_year` | Integer | Year losses occurred (origin period) |
| `development_month` | Integer | Maturity period (12, 24, 36, 48, 60 months) |
| `incurred_loss_usd` | Float | Total incurred losses (paid + case reserves) |
| `paid_loss_usd` | Float | Cumulative paid losses |
| `claim_count` | Integer | Number of reported claims |

**Development Periods:** 12, 24, 36, 48, and 60 months

**Actuarial Applications:**
- **Chain-Ladder Method** — Age-to-age factor development
- **Bornhuetter-Ferguson Method** — Credibility-weighted reserving
- **IBNR Estimation** — Incurred But Not Reported reserves
- **Ultimate Loss Projections** — Selecting tail factors
- **Paid-to-Incurred Analysis** — Payment pattern validation

---

### 4. Economic Scenarios (`economic_scenarios.csv`)

External economic factors that adjust actuarial projections for inflation, discounting, and catastrophe events.

| Column | Type | Description |
|--------|------|-------------|
| `year` | Integer | Calendar year |
| `inflation_pct` | Float | General economic inflation rate |
| `interest_rate_pct` | Float | Risk-free discount rate |
| `medical_trend_pct` | Float | Healthcare cost inflation |
| `catastrophe_factor` | Float | CAT event multiplier (1.0 = normal) |

**Actuarial Applications:**
- **Loss Development Trending** — Adjust historical losses to current cost levels
- **Reserve Discounting** — Present value calculations for long-tail lines
- **Medical Inflation Adjustments** — Critical for Auto BI and GL bodily injury claims
- **Catastrophe Modeling** — Stress testing property reserves
- **Sensitivity Analysis** — Impact of economic assumptions on reserves

---

### 5. Reinsurance Treaties (`reinsurance_treaties.csv`)

Defines the company's risk transfer arrangements with reinsurers.

| Column | Type | Description |
|--------|------|-------------|
| `treaty_id` | String | Unique treaty identifier |
| `type` | String | Treaty structure type |
| `retention_usd` | Float | Retained loss amount (attachment point) |
| `limit_usd` | Float | Maximum reinsurance coverage |
| `ceded_pct` | Float | Percentage ceded to reinsurer (for QS) |

**Treaty Types:**

| Treaty | Structure | Description |
|--------|-----------|-------------|
| **QS01** | Quota Share | 30% of all losses ceded proportionally |
| **XOL01** | Excess of Loss | Coverage for losses between $500K and $2M |

**Actuarial Applications:**
- Net vs. gross reserve calculations
- Reinsurance recoverable estimation
- Ceded premium allocation
- Reinsurance program optimization
- Credit risk assessment

---

### 6. Capital Rules (`capital_rules.csv`)

Regulatory capital calculation parameters for solvency compliance.

| Column | Type | Description |
|--------|------|-------------|
| `framework` | String | Regulatory regime |
| `reserve_risk_factor` | Float | Capital charge for reserve uncertainty |
| `premium_risk_factor` | Float | Capital charge for underwriting risk |
| `catastrophe_charge` | Float | Capital charge for CAT exposure |

**Supported Frameworks:**

| Framework | Jurisdiction | Description |
|-----------|--------------|-------------|
| **NAIC_RBC** | United States | Risk-Based Capital requirements |
| **Solvency II** | European Union | SCR/MCR calculations |

**Actuarial Applications:**
- Required capital calculations
- Solvency ratio monitoring
- Capital allocation by line of business
- Risk-adjusted return analysis
- Regulatory compliance reporting

---

## 🔗 Dataset Relationships

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        ACTUARIAL DATA FLOW                                  │
└─────────────────────────────────────────────────────────────────────────────┘

┌──────────────────┐      ┌──────────────────┐      ┌──────────────────┐
│  Policy Exposure │─────▶│ Claim Transactions│─────▶│  Claims Triangle │
│  (Risk written)  │      │ (Individual losses)│     │ (Aggregated dev) │
└──────────────────┘      └──────────────────┘      └────────┬─────────┘
        │                                                     │
        │                                                     ▼
        │                 ┌──────────────────┐      ┌──────────────────┐
        │                 │ Economic Scenarios│─────▶│  RESERVE         │
        │                 │ (Trend factors)  │      │  ESTIMATION      │
        │                 └──────────────────┘      └────────┬─────────┘
        │                                                     │
        ▼                                                     ▼
┌──────────────────┐      ┌──────────────────┐      ┌──────────────────┐
│  Reinsurance     │◀────▶│  Net Loss        │◀─────│  Gross Loss      │
│  Treaties        │      │  (After cession) │      │  (Ultimate)      │
└──────────────────┘      └────────┬─────────┘      └──────────────────┘
                                   │
                                   ▼
                          ┌──────────────────┐
                          │  Capital Rules   │
                          │  (RBC/Solvency)  │
                          └──────────────────┘
```

### Key Linkages

| Join Key | Datasets Connected | Purpose |
|----------|-------------------|---------|
| `line_of_business` | policy_exposure ↔ claim_transactions | Loss ratio calculations |
| `accident_year` | claim_transactions ↔ claims_triangle | Aggregate individual claims |
| `year` | claims_triangle ↔ economic_scenarios | Inflation-adjusted development |
| — | All loss data → reinsurance_treaties | Net retained loss calculations |
| — | Reserves + Premiums → capital_rules | Regulatory capital requirements |

---

## 📈 Actuarial Use Cases

### 1. Loss Reserving

**Objective:** Estimate ultimate losses and IBNR reserves

**Process:**
1. Build loss development triangle from `claims_triangle.csv`
2. Calculate age-to-age factors
3. Apply trend adjustments from `economic_scenarios.csv`
4. Project ultimate losses using Chain-Ladder or Bornhuetter-Ferguson
5. Calculate IBNR = Ultimate - Incurred to Date

### 2. Pricing & Ratemaking

**Objective:** Determine adequate premium rates

**Process:**
1. Calculate historical loss ratios using `policy_exposure.csv` and `claim_transactions.csv`
2. Trend losses to prospective period using `economic_scenarios.csv`
3. Apply loss development factors from `claims_triangle.csv`
4. Account for reinsurance costs from `reinsurance_treaties.csv`
5. Add expense and profit provisions

### 3. Reinsurance Analysis

**Objective:** Optimize risk transfer and calculate net positions

**Process:**
1. Apply quota share cession (30%) to all losses
2. Apply excess of loss coverage ($500K xs $500K)
3. Calculate gross vs. net reserves
4. Estimate reinsurance recoverables
5. Assess counterparty credit risk

### 4. Capital Modeling

**Objective:** Calculate required regulatory capital

**Process:**
1. Determine reserve risk capital using `capital_rules.csv` factors
2. Calculate premium risk capital
3. Add catastrophe capital charge
4. Aggregate using correlation assumptions
5. Compare to available capital for solvency ratios

### 5. Experience Studies

**Objective:** Analyze frequency and severity trends

**Process:**
1. Calculate claim frequency = Claim Count / Exposure Units
2. Calculate average severity = Losses / Claim Count
3. Segment by `line_of_business` and `injury_severity`
4. Identify trends and anomalies
5. Update pricing assumptions

---

## 🛠️ Data Generation

The datasets are generated using `generate-synthetic-data.py`, which creates realistic actuarial data with:

- Consistent relationships across all datasets
- Realistic loss development patterns
- Appropriate severity distributions by line of business
- Correlated economic scenarios
- Industry-standard treaty structures

---

## 📋 Data Quality Notes

- **Accident Years:** 2015-2024 (10-year history)
- **Development:** Up to 60 months (5 years)
- **Currency:** All monetary values in USD
- **Completeness:** No missing values in core fields
- **Consistency:** Foreign keys validated across datasets

---

## 📚 References

- [CAS Loss Reserving Committee](https://www.casact.org/research/research-resources) — Reserving methodologies
- [NAIC Risk-Based Capital](https://content.naic.org/cipr-topics/risk-based-capital) — RBC formulas
- [Solvency II Directive](https://www.eiopa.europa.eu/rulebook/solvency-ii) — European capital requirements
- [Actuarial Standards of Practice](https://www.actuarialstandardsboard.org/) — Professional guidance

---

## 📄 License

This synthetic dataset is provided for educational and demonstration purposes. It does not represent any actual insurance company's data.
