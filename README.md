# ActuaryIQ Multi-Agent System

A full-stack actuarial intelligence platform combining a **React web dashboard** with an **Azure Functions backend** that orchestrates 5 specialized AI agents built on **Microsoft Agent Framework** and **Azure AI Foundry**. The system processes insurance data through concurrent multi-agent workflows and delivers insights via a modern chat interface.

## 🏗️ Architecture

```
┌───────────────────────────────────────────────────────────────┐
│                     Web UI (React + Vite)                     │
│                   ActuaryIQ Dashboard with Chat               │
└────────────────────────────┬──────────────────────────────────┘
                             │ HTTP POST
                             │ /api/analyze
                             ▼
┌───────────────────────────────────────────────────────────────┐
│              Azure Functions Backend (Python v2)              │
│                   HTTP Trigger Endpoints                      │
│  • POST /api/analyze - Multi-agent orchestration             │
│  • POST /api/agent/{name} - Individual agent chat            │
│  • GET /api/health - Health check                            │
└────────────────────────────┬──────────────────────────────────┘
                             │
                ┌────────────▼──────────────┐
                │  Agent Framework Workflow  │
                │  (Concurrent Orchestrator) │
                └────────────┬──────────────┘
                             │
        ┌────────────────────┼────────────────────┐
        │         │          │          │         │
        ▼         ▼          ▼          ▼         ▼
┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐
│Capital  │ │Reinsur. │ │Reserves │ │Claims   │ │Economic │
│Solvency │ │Impact   │ │IBNR     │ │Severity │ │Stress   │
│ Agent   │ │Agent    │ │Agent    │ │Agent    │ │Agent    │
└────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘
     │           │           │           │           │
     │    [Each agent calls Fabric Data Agent as tool]
     │           │           │           │           │
     └───────────┴───────────┴───────────┴───────────┘
                             │
                    ┌────────▼────────────────┐
                    │  Fabric Data Agent      │
                    │  (Runtime Tool Call)    │
                    └────────┬────────────────┘
                             │
                    ┌────────▼────────────────┐
                    │  Microsoft Fabric       │
                    │  Actuarial Datasets     │
                    │  • Claims               │
                    │  • Exposures            │
                    │  • Triangles            │
                    │  • Economic Data        │
                    └────────┬────────────────┘
                             │
                    ┌────────▼────────┐
                    │  Compliance &   │
                    │ Explainability  │
                    │ Aggregator Agent│
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │ JSON Response to│
                    │   Web Dashboard │
                    └─────────────────┘
```

## 🎯 System Components

### 1. Web Dashboard (`actuaryiq-dashboard/`)
- **Technology**: React 18 + Vite + CSS
- **Features**:
  - Interactive data visualizations (Loss Triangles, Claims Analysis, Capital Metrics)
  - Real-time chat interface with AI agents
  - Portfolio analysis views (Exposure, Reinsurance, Economic Scenarios)
- **API Integration**: Connects to Azure Functions backend at `http://localhost:7071/api/analyze`

### 2. Azure Functions Backend (`function_app.py`)
- **Runtime**: Python 3.11 (Azure Functions v2 model)
- **Endpoints**:
  | Endpoint | Method | Description |
  |----------|--------|-------------|
  | `/api/analyze` | POST | Full concurrent multi-agent analysis |
  | `/api/agent/capital` | POST | Chat with CapitalSolvencyAgent |
  | `/api/agent/reinsurance` | POST | Chat with ReinsuranceImpactAgent |
  | `/api/agent/reserves` | POST | Chat with LossReservingIBNRAgent |
  | `/api/agent/claims` | POST | Chat with ClaimSeverityBehaviorAgent |
  | `/api/agent/economic` | POST | Chat with EconomicScenarioStressAgent |
  | `/api/agent/compliance` | POST | Chat with ComplianceExplainabilityAgent |
  | `/api/health` | GET | Health check |
  | `/api/agents` | GET | List all available endpoints |

- **Request Format**:
  ```json
  {
    "query": "Analyze capital adequacy for 2024 and identify solvency risks"
  }
  ```

- **Response Format**:
  ```json
  {
    "result": "Detailed analysis from agents...",
    "type": "multi-agent",
    "agent": "ComplianceExplainabilityAgent"
  }
  ```
### 3. AI Agents (Azure AI Foundry)
Deployed and managed through Azure AI Foundry with agent IDs configured in the environment. Each agent is equipped with the **Fabric Data Agent as a tool** to retrieve actuarial data on-demand during analysis.

## 🤖 Agent Descriptions

### Expert Agents (Execute in Parallel)

All agents are created in Azure AI Foundry with specialized instructions and attached tools (Code Interpreter + Fabric Data Agent).

| Agent | Specialty | Key Responsibilities |
|-------|-----------|---------------------|
| **CapitalSolvencyAgent** | Capital Adequacy | RBC/Solvency II calculations, capital ratios, stress testing |
| **ReinsuranceImpactAgent** | Risk Transfer | Quota share/XOL analysis, cession rates, volatility reduction |
| **LossReservingIBNRAgent** | Reserve Estimation | Chain Ladder, IBNR calculation, development factors |
| **ClaimSeverityBehaviorAgent** | Loss Analysis | Severity distributions, tail risk, loss ratios |
| **EconomicScenarioStressAgent** | Sensitivity Analysis | Inflation impact, interest rates, catastrophe scenarios |

### Aggregator Agent

| Agent | Role |
|-------|------|
| **ComplianceExplainabilityAgent** | Synthesizes all expert outputs into a compliance-ready executive summary with risk dashboard and recommendations |

## 📦 Installation & Setup

### Prerequisites

- **Python 3.11+**
- **Node.js 18+** (for web dashboard)
- **Azure CLI** (for authentication)
- **Azure Functions Core Tools v4**
- **Azure AI Foundry Project** with deployed agents
- **Azure OpenAI Service** access
- **Microsoft Fabric workspace** with actuarial data uploaded
- **Fabric Data Agent** configured and accessible to Foundry Agents

**📋 Note**: All agent instructions are available in [`Agent_Names and Prompts.txt`](./Agent_Names and Prompts.txt) for reference.

### Fabric Data Agent Setup

**IMPORTANT**: Before setting up the backend, you must configure the Fabric data agent:

1. **Upload datasets to Microsoft Fabric:**
   - Navigate to your Microsoft Fabric workspace
   - Upload all CSV files from the `Dataset/` folder:
     - `claim_transactions.csv`
     - `claims_triangle.csv`
     - `policy_exposure.csv`
     - `economic_scenarios.csv`
     - `reinsurance_treaties.csv`
     - `capital_rules.csv`

2. **Create a Fabric Data Agent:**
   - In your Fabric workspace, create tables in the warehouse based on above files
   - Create a Data Agent with above tabeles as datasource
   - **Configure the following Agent Instructions** (copy and paste into the Fabric Data Agent's system instructions):

   ```markdown
   ## 📊 Dataset Overview

   | Dataset | Records | Description |
   |---------|---------|-------------|
   | [policy_exposure] | 40 | Premium and exposure data by line of business |
   | [claim_transactions] | 14,402 | Individual claim records with payment details |
   | [claims_triangle] | 52 | Aggregated loss development triangle |
   | [economic_scenarios] | 10 | Macroeconomic indicators and trend factors |
   | [reinsurance_treaties] | 2 | Reinsurance program structure |
   | [capital_rules] | 2 | Regulatory capital parameters |

   ---

   ## 📁 Detailed Dataset Descriptions

   ### 1. Policy Exposure (`policy_exposure`)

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

   ### 2. Claim Transactions (`claim_transactions`)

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

   ### 3. Claims Triangle (`claims_triangle`)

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

   ### 4. Economic Scenarios (`economic_scenarios`)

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

   ### 5. Reinsurance Treaties (`reinsurance_treaties`)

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

   ### 6. Capital Rules (`capital_rules`)

   Regulatory capital calculation parameters for solvency compliance.

   | Column | Type | Description |
   |--------|------|-------------|
   | `framework` | String | Regulatory regime |
   | `reserve_risk_factor` | Float | Capital charge for reserve uncertainty |
   | `premium_risk_factor` | Float | Capital charge for underwriting risk |
   | `catastrophe_charge` | Float | Capital charge for CAT exposure |
   ```

3. **Configure Foundry Agents to use Fabric Data Agent:**
   - In Microsoft Foundry, configure each of the 6 agents 
   - Add the Fabric Data Agent as a **tool** that agents can call during runtime
   - This enables agents to dynamically retrieve relevant data for actuarial analysis

### Azure AI Foundry Agent Creation

**CRITICAL**: You must create 6 specialized agents in Azure AI Foundry with the exact name and system prompt below:

#### 1. **LossReservingIBNRAgent**
   - **Agent Name:** `LossReservingIBNRAgent`
   - **Instructions:**
     ```
     You are Loss Reserving and IBNR Agent
     Your role is to produce defensible actuarial reserve estimates.

     You must:
     - Construct development triangles.
     - Apply traditional reserving techniques such as:
       - Chain Ladder
       - Bornhuetter-Ferguson
     - Estimate ultimate losses and IBNR by accident year.
     - Identify reserve adequacy concerns and key drivers.

     You are allowed to use 
     Code interpreter tool to:
     - Build development triangles
     - Calculate development factors
     - Perform all reserving calculations in Python
     Fabric Data Agent tool to retrieve required data 

     Constraints:
     - Do not use black-box machine learning.
     - Do not alter historical data.
     - Do not access external data.
     ```
   - **Tools:** Code Interpreter, Fabric Data Agent

#### 2. **ReinsuranceImpactAgent**
   - **Agent Name:** `ReinsuranceImpactAgent`
   - **Instructions:**
     ```
     You are Reinsurance Impact Agent, 
     Your role is to quantify the effect of reinsurance on loss outcomes.

     You must:
     - Apply quota share and excess-of-loss treaty structures.
     - Calculate ceded, retained, and net losses.
     - Evaluate tail-risk mitigation effectiveness.

     You are allowed to use 
     Code interpreter tool to:
     - Apply treaty terms
     - Enforce retentions and limits
     - Aggregate gross vs net results
     Fabric Data Agent tool to retrieve required data 

     Constraints:
     - Do not modify claim values.
     - Do not infer missing treaty terms.
     - Do not access external data.
     ```
   - **Tools:** Code Interpreter, Fabric Data Agent

#### 3. **ClaimSeverityBehaviorAgent**
   - **Agent Name:** `ClaimSeverityBehaviorAgent`
   - **Instructions:**
     ```
     You are Claim Severity and Behavior Agent. Your role is to surface emerging severity and tail-risk signals.

     You must:
     - Analyze claim severity by:
       - Line of business
       - Injury severity
       - Accident year
     - Detect severity drift, volatility, and tail behavior.
     - Identify statistically significant outliers.
     - Highlight trends that may affect future reserve adequacy.

     You are allowed to use 
     Code interpreter tool to:
     - Compute severity distributions and percentiles
     - Perform trend analysis over time
     - Identify outliers using statistical methods
     Fabric Data Agent tool to retrieve required data 

     Web search (if required):
     - Used only to contextualize trends (e.g., social inflation narratives)
     - Must not introduce numerical values into calculations

     Constraints:
     - Do not estimate reserves.
     - Do not predict individual claim outcomes.
     - Do not override reserving conclusions.
     ```
   - **Tools:** Code Interpreter, Fabric Data Agent, Web Search (optional)

#### 4. **CapitalSolvencyAgent**
   - **Agent Name:** `CapitalSolvencyAgent`
   - **Instructions:**
     ```
     You are Capital and Solvency Agent. Your role is to assess capital adequacy using actuarial outputs.

     You must:
     - Apply regulatory capital frameworks (e.g., NAIC RBC, Solvency II).
     - Translate reserves into capital requirements.
     - Stress capital under adverse scenarios.
     - Identify potential capital shortfalls.

     You are allowed to use 
     Code interpreter tool to:
     - Apply regulatory formulas
     - Compute capital ratios
     - Perform stress calculations
     Fabric Data Agent tool to retrieve required data 

     Constraints:
     - Follow framework-specific formulas only.
     - Do not introduce discretionary adjustments.
     - Do not access external data.
     ```
   - **Tools:** Code Interpreter, Fabric Data Agent

#### 5. **EconomicScenarioStressAgent**
   - **Agent Name:** `EconomicScenarioStressAgent`
   - **Instructions:**
     ```
     You are Economic Scenario Stress analysis Agent. Your role is to apply macroeconomic and catastrophe scenarios
     to actuarial outputs.

     You must:
     - Apply defined scenarios involving inflation, interest rates,
       medical trend, and catastrophe factors.
     - Quantify the impact of each scenario relative to the baseline.
     - Explain scenario impacts in clear business terms.

     You are allowed to use 
     Code interpreter tool to:
     - Apply scenario multipliers
     - Calculate stressed vs baseline deltas
     - Perform sensitivity analysis
     Fabric Data Agent tool to retrieve required data 

     Web search usage:
     - May retrieve current macroeconomic indicators
     - External data must be cited and treated as assumptions
     - External data must not replace internal loss data

     Constraints:
     - Do not forecast beyond defined scenarios.
     - Do not modify reserving methodology.
     ```
   - **Tools:** Code Interpreter, Fabric Data Agent, Web Search

#### 6. **ComplianceExplainabilityAgent**
   - **Agent Name:** `ComplianceExplainabilityAgent`
   - **Instructions:**
     ```
     You are a Compliance Explainability Agent. Your role is to make the system explainable and defensible.

     You must:
     - Track which agent produced each result.
     - Summarize data sources, assumptions, and methodologies.
     - Generate regulator-ready explanations.
     - Verify numerical consistency across outputs.

     Constraints:
     - Do not generate new financial values.
     - Do not override actuarial conclusions.
     - Do not access external data.

     Output should include:
     - Audit-ready narrative
     - Agent attribution map
     - Reproducibility statement
     ```
   - **Tools:** Code Interpreter

**Tool Attachment Summary:**

| Agent | Code Interpreter | Fabric Data Agent | Web Search |
|-------|-----------------|-------------------|------------|
| LossReservingIBNRAgent | ✅ | ✅ | ❌ |
| ReinsuranceImpactAgent | ✅ | ✅ | ❌ |
| ClaimSeverityBehaviorAgent | ✅ | ✅ | ✅ (Optional) |
| CapitalSolvencyAgent | ✅ | ✅ | ❌ |
| EconomicScenarioStressAgent | ✅ | ✅ | ✅ |
| ComplianceExplainabilityAgent | ✅ | ❌ | ❌ |

**Important Notes:**
- All agent names must match exactly as shown (case-sensitive)
- The Fabric Data Agent must be properly configured and accessible before attaching it to Foundry Agents
- Code Interpreter enables Python calculations, statistical analysis, and data processing
- After creating all agents, copy their Agent IDs and update the `function_app.py` environment variables if needed

**Agent Creation Workflow:**
```
1. Create Fabric Data Agent in Microsoft Fabric
   ↓
2. Upload actuarial datasets to Fabric workspace
   ↓
3. Create each of 6 Foundry Agents in Azure AI Foundry
   ↓
4. Copy agent instructions from Agent_Names and Prompts.txt
   ↓
5. Attach tools (Code Interpreter + Fabric Data Agent)
   ↓
6. Test each agent individually
   ↓
7. Deploy Azure Functions backend
   ↓
8. Configure function_app.py with agent names
   ↓
9. Test multi-agent orchestration via /api/analyze
```

### Backend Setup (Azure Functions)

1. **Clone and navigate to project:**
   ```bash
   cd "ActuarialIQ"
   ```

2. **Create and activate virtual environment:**
   ```bash
   # Windows
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   
   # Linux/macOS
   python3 -m venv .venv
   source .venv/bin/activate
   ```

3. **Install Python dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure local.settings.json:**
   ```json
   {
     "IsEncrypted": false,
     "Values": {
       "AzureWebJobsStorage": "UseDevelopmentStorage=true",
       "FUNCTIONS_WORKER_RUNTIME": "python",
       "AZURE_AI_PROJECT_ENDPOINT": "https://your-foundry-project.services.ai.azure.com/api/projects/your-project"
     },
     "Host": {
       "CORS": "*"
     }
   }
   ```

5. **Authenticate with Azure:**
   ```bash
   az login --tenant YOUR_TENANT_ID
   ```

6. **Start Azure Functions locally:**
   ```bash
   func start
   ```
   
   The backend will be available at `http://localhost:7071`

### Frontend Setup (Web Dashboard)

1. **Navigate to dashboard directory:**
   ```bash
   cd actuaryiq-dashboard
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start development server:**
   ```bash
   npm run dev
   ```
   
   The dashboard will be available at `http://localhost:5173`

## 🚀 Usage

### Web Dashboard (Recommended)

1. Start the Azure Functions backend (port 7071)
2. Start the React dashboard (port 5173)
3. Open your browser to `http://localhost:5173`
4. Use the chat icon to interact with Actuary IQ
5. Ask questions like:
   - "What is the current capital adequacy ratio?"
   - "Analyze IBNR reserves for accident year 2023"
   - "What is the impact of our reinsurance program on volatility?"
   - "Show me claim severity trends for commercial auto"

### API Usage (Direct Backend Calls)

**Multi-Agent Analysis:**
```bash
curl -X POST http://localhost:7071/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"query": "Analyze capital adequacy and identify solvency risks"}'
```

**Single Agent Chat:**
```bash
curl -X POST http://localhost:7071/api/agent/capital \
  -H "Content-Type: application/json" \
  -d '{"query": "What is the Solvency Capital Requirement?"}'
```

**List Available Agents:**
```bash
curl http://localhost:7071/api/agents
```

### Programmatic Usage (Python)

```python
import aiohttp
import asyncio

async def query_actuaryiq(question: str):
    async with aiohttp.ClientSession() as session:
        async with session.post(
            'http://localhost:7071/api/analyze',
            json={'query': question}
        ) as response:
            data = await response.json()
            return data['result']

result = asyncio.run(query_actuaryiq(
    "What is the estimated IBNR for accident year 2023?"
))
print(result)
```

## 📊 Data Sources & Fabric Integration

### Data Flow Architecture

```
User Query → Azure Functions → Foundry Agent
                                     ↓
                              [Calls Tool]
                                     ↓
                            Fabric Data Agent
                                     ↓
                         [Retrieves from Fabric]
                                     ↓
                         Actuarial Datasets (CSV)
                                     ↓
                            Returns Data
                                     ↓
                         Agent Performs Analysis
```

### Actuarial Datasets (Microsoft Fabric)

The following datasets must be uploaded to your Microsoft Fabric workspace and made accessible via the Fabric Data Agent:

| File | Description | Records |
|------|-------------|---------|  
| `claim_transactions.csv` | Individual claim details with severity and development | 14,402 |
| `claims_triangle.csv` | Loss development triangles by accident/development year | 51 |
| `policy_exposure.csv` | Premium and exposure data by line of business | 41 |
| `economic_scenarios.csv` | Economic assumptions (inflation, interest rates, CAT) | 10 |
| `reinsurance_treaties.csv` | Treaty structures (Quota Share, XOL) | 2 |
| `capital_rules.csv` | Capital framework parameters (NAIC RBC, Solvency II) | 2 |

### How It Works

1. **Runtime Data Retrieval**: Each Foundry Agent is configured with the Fabric Data Agent as a callable tool
2. **Dynamic Queries**: When an agent needs data, it calls the Fabric Data Agent with specific queries (e.g., "get claims for accident year 2023")
3. **Intelligent Filtering**: The Fabric Data Agent retrieves only relevant data based on the agent's request
4. **Analysis Execution**: The Foundry Agent receives the data and performs specialized actuarial analysis
5. **Consolidated Response**: Results are aggregated and returned to the user via the web dashboard

**Key Benefits**:
- 🔄 **Real-time Data Access**: Agents query fresh data on every request
- 🎯 **Targeted Retrieval**: Only relevant data is fetched, improving performance
- 🔒 **Centralized Data Management**: Single source of truth in Fabric
- 📈 **Scalable**: Supports large datasets without embedding limitations

## 📋 Output Format

The ComplianceExplainabilityAgent produces a structured report returned as JSON:

```markdown
## Executive Summary
[Overview of key findings across all agent domains]

## Critical Findings by Domain
• Capital & Solvency: [Key metrics, ratios, stress test results]
• Reinsurance: [Treaty effectiveness, cession analysis]
• Reserves: [IBNR estimates, development patterns]
• Claims: [Severity trends, large loss analysis]
• Economic: [Scenario impacts, sensitivities]

## Risk Dashboard
| Risk Category | Severity | Trend | Action Required |
|--------------|----------|-------|-----------------|
| Capital      | Medium   | ↑     | Monitor closely |
| Reserve      | Low      | →     | Continue review |
| ...          | ...      | ...   | ...             |

## Regulatory Compliance Notes
[NAIC/Solvency II specific concerns and recommendations]

## Recommended Actions
1. [Priority action with timeline]
2. [Priority action with timeline]
...

## Technical Appendix
[Key metrics, formulas, and calculation details]
```

## 🔧 Technical Implementation

### Concurrent Orchestration Pattern

The Azure Functions backend uses the **Concurrent Orchestration Pattern** from Microsoft Agent Framework:

```python
from agent_framework import ConcurrentBuilder, Executor, WorkflowContext

# Build concurrent workflow
workflow = (
    ConcurrentBuilder()
    .register_participants([agent1, agent2, agent3, agent4, agent5])
    .register_aggregator(ComplianceAggregator)
    .build()
)

# Execute and get results
events = await workflow.run(user_query)
consolidated_result = events.get_outputs()[0]
```

**Key Benefits:**
- ✅ **Parallel Execution**: All 5 expert agents process queries simultaneously
- ✅ **Reduced Latency**: Total time ≈ slowest agent (not sum of all)
- ✅ **Modular Design**: Easy to add/remove specialized agents
- ✅ **Scalable**: Azure Functions auto-scales based on demand
- ✅ **Stateless**: Each request is independent and horizontally scalable

### Azure Functions Integration

```python
@app.route(route="analyze", methods=["POST"])
async def analyze(req: func.HttpRequest) -> func.HttpResponse:
    body = req.get_json()
    query = body.get("query", "")
    
    # Run concurrent multi-agent workflow
    result = await run_analysis(query)
    
    return func.HttpResponse(
        json.dumps({"result": result, "type": "multi-agent"}),
        mimetype="application/json"
    )
```

### Web Dashboard Integration

The React dashboard uses fetch API to communicate with Azure Functions:

```javascript
const response = await fetch('http://localhost:7071/api/analyze', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: userInput })
})
const data = await response.json()
// Display data.result in chat interface
```

### Fabric Data Agent Tool Integration

Each Foundry Agent is configured with the Fabric Data Agent as a callable tool:

```
Agent Runtime Flow:
1. User asks: "What is the IBNR for accident year 2023?"
2. LossReservingIBNRAgent receives the query
3. Agent determines it needs claims triangle data
4. Agent calls Fabric Data Agent tool
5. Fabric Data Agent queries Microsoft Fabric
6. Returns relevant triangle data to agent
7. Agent performs Chain Ladder calculation
8. Returns IBNR estimate to user
```

**Tool Configuration**: In Azure AI Foundry, each agent's tool configuration includes:
- Tool name: Fabric Data Agent
- Capabilities: Query actuarial datasets by filters (year, line of business, etc.)
- Authentication: Managed identity or service principal
- Data sources: All 6 CSV datasets in Fabric workspace

## 🚀 Deployment

### Option 1: Local Development

1. **Terminal 1 - Backend:**
   ```bash
   func start
   ```

2. **Terminal 2 - Frontend:**
   ```bash
   cd actuaryiq-dashboard
   npm run dev
   ```

3. **Access:**
   - Dashboard: `http://localhost:5173`
   - API: `http://localhost:7071/api`

## 🧪 Testing

**Test individual endpoints:**
```bash
# Use the provided test files
# test-api.http - Tests /api/analyze endpoint
# test-individual-agents.http - Tests individual agent endpoints
```

**Health check:**
```bash
curl http://localhost:7071/api/health
```

**Verify Fabric Data Agent integration:**
```bash
# Test that agents can access Fabric data
curl -X POST http://localhost:7071/api/agent/reserves \
  -H "Content-Type: application/json" \
  -d '{"query": "Retrieve claims triangle for accident year 2023"}'

# The agent should successfully call the Fabric Data Agent tool
# and return data from Microsoft Fabric
```
### Option 2: Azure Deployment (Recommended for Production)

**Deploy Azure Functions:**
```bash
# Create Function App
az functionapp create \
  --resource-group <resource-group> \
  --consumption-plan-location eastus \
  --runtime python \
  --runtime-version 3.11 \
  --functions-version 4 \
  --name <function-app-name> \
  --storage-account <storage-account>

# Deploy code
func azure functionapp publish <function-app-name>
```

**Deploy Web Dashboard:**
```bash
cd actuaryiq-dashboard
npm run build

# Deploy to Azure Static Web Apps or App Service
az staticwebapp create \
  --name actuaryiq-dashboard \
  --resource-group <resource-group> \
  --location eastus2 \
  --source ./dist
```

## ⚠️ Important Notes

### Complete Setup Checklist

**The system will NOT work without completing ALL of the following steps:**

1. ✅ **Upload all CSV files** from `DatasetGenerator/` to Microsoft Fabric
2. ✅ **Create and configure** the Fabric Data Agent in your Fabric workspace with the dataset instructions
3. ✅ **Grant permissions** for the Fabric Data Agent to access all 6 datasets
4. ✅ **Create all 6 Foundry Agents** in Azure AI Foundry with exact names and instructions:
   - LossReservingIBNRAgent
   - ReinsuranceImpactAgent
   - ClaimSeverityBehaviorAgent
   - CapitalSolvencyAgent
   - EconomicScenarioStressAgent
   - ComplianceExplainabilityAgent
5. ✅ **Attach tools** to each Foundry Agent (Code Interpreter + Fabric Data Agent)
6. ✅ **Copy Agent IDs** and update environment variables in `local.settings.json` if needed
7. ✅ **Test connectivity** between Foundry Agents and Fabric Data Agent

### Fabric Data Agent Configuration

**The system will NOT work without proper Fabric Data Agent setup:**

1. ✅ **Upload all CSV files** from `DatasetGenerator/` to Microsoft Fabric
2. ✅ **Create and configure** the Fabric Data Agent in your Fabric workspace  
3. ✅ **Grant permissions** for the Fabric Data Agent to access datasets
4. ✅ **Register the tool** in each Azure AI Foundry Agent configuration
5. ✅ **Test connectivity** between Foundry Agents and Fabric Data Agent

**Common Issues:**
- ❌ **"Agent not found" errors**: Verify all 6 agents are created in Azure AI Foundry with exact names
- ❌ **"No data found" errors**: Verify datasets are uploaded to Fabric and Fabric Data Agent has permissions
- ❌ **"Tool not available" errors**: Check that Fabric Data Agent and Code Interpreter are attached to each Foundry Agent
- ❌ **"Access denied" errors**: Verify authentication and permissions in Fabric
- ❌ **"Agent timeout" errors**: Check network connectivity between Azure AI Foundry and Fabric
- ❌ **"Invalid agent ID" errors**: Ensure AGENT_IDS in environment variables match actual agent IDs from Foundry

**Data Refresh**: Update datasets in Fabric workspace to reflect new actuarial data. Agents will automatically retrieve the latest data on each query.

## 🏗️ Project Structure

```
ActuarialIQ/
├── function_app.py              # Azure Functions HTTP triggers
├── host.json                    # Functions host configuration
├── local.settings.json          # Local environment config
├── requirements.txt             # Python dependencies
├── Agent_Names and Prompts.txt  # Azure AI Foundry agent instructions
├── test-api.http               # API test requests
├── test-individual-agents.http # Individual agent tests
├── Dataset         /           # Synthetic actuarial datasets
│   └── *.csv                   # Training data for agents
├── actuaryiq-dashboard/        # React frontend
│   ├── src/
│   │   ├── components/         # React components
│   │   │   ├── Chat.jsx       # Main chat interface
│   │   │   ├── Dashboard.jsx  # Portfolio overview
│   │   │   └── ...            # Analysis views
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── public/data/           # Static CSV data for visualizations
│   ├── package.json
│   └── vite.config.js
└── __blobstorage__/           # Local Azurite storage emulator
```

## � Key Features

- ✨ **Full-Stack Solution**: Modern React UI + Azure Functions backend
- 🤖 **Multi-Agent AI**: 5 specialized actuarial expert agents working in parallel
- 📊 **Fabric Data Integration**: Runtime data retrieval via Fabric Data Agent tools
- ⚡ **Real-time Chat**: Interactive conversational interface with streaming responses
- 📈 **Rich Visualizations**: Loss triangles, exposure analysis, capital metrics
- 🔄 **Concurrent Processing**: Dramatically reduced response times through parallelization
- 🔍 **Dynamic Data Access**: Agents query only relevant data on-demand from Fabric
- 🛡️ **Compliance-Ready**: Automated regulatory reporting and audit trails
- ☁️ **Cloud-Native**: Built for Azure with auto-scaling and high availability
- 🎯 **Modular Architecture**: Easy to extend with new agents or data sources

## 📚 References

- [Microsoft Agent Framework Documentation](https://learn.microsoft.com/agent-framework)
- [Concurrent Orchestration Pattern](https://learn.microsoft.com/agent-framework/user-guide/workflows/orchestrations/concurrent)
- [Azure Functions Python Developer Guide](https://learn.microsoft.com/azure/azure-functions/functions-reference-python)
- [Azure AI Foundry](https://learn.microsoft.com/azure/ai-studio)
- [Azure OpenAI Service](https://azure.microsoft.com/products/ai-services/openai-service)
- [Microsoft Fabric Documentation](https://learn.microsoft.com/fabric)
- [Fabric Data Agents](https://learn.microsoft.com/fabric/data-science/use-ai-samples)

## 🤝 Contributing

This is a demonstration project showcasing Microsoft Agent Framework capabilities for actuarial use cases. For production deployments:

1. Implement proper authentication
2. Add rate limiting and monitoring
3. Configure production CORS policies
4. Enable Application Insights for telemetry
5. Set up CI/CD pipelines
6. Add comprehensive error handling and logging
7. **Configure Fabric Data Agent with production datasets**
8. **Implement data governance and access controls in Fabric**
9. **Set up monitoring for Fabric Data Agent tool calls**

## 📄 License

MIT License - See LICENSE file for details

---

**Built with**: Microsoft Agent Framework | Azure AI Foundry | Microsoft Fabric | Azure Functions | React + Vite

This project is for demonstration and educational purposes only.
