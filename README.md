# ActuaryIQ - Actuarial Intelligence Platform

A full-stack actuarial intelligence platform combining a **React web dashboard** with an **Azure Functions backend** that calls the **ActuarialRiskAndCapitalAgent** hosted on **Azure AI Foundry**. The agent uses file search, code interpreter, web search, and Microsoft Fabric data tools to analyze P&C insurance data and deliver actuarial insights via a modern chat interface.

## Architecture

```
┌───────────────────────────────────────────────────────────────┐
│                     Web UI (React + Vite)                     │
│              ActuaryIQ Dashboard + Chat Interface              │
│                  Azure Static Web App (SWA)                   │
└────────────────────────────┬──────────────────────────────────┘
                             │ HTTP POST /api/agent/actuarial-iq
                             ▼
┌───────────────────────────────────────────────────────────────┐
│           Azure Functions (Python, Flex Consumption)          │
│           Managed Identity → DefaultAzureCredential           │
│                                                               │
│   AIProjectClient → Responses API + Agent Reference           │
└────────────────────────────┬──────────────────────────────────┘
                             │
                ┌────────────▼──────────────┐
                │    Azure AI Foundry       │
                │  ActuarialRiskAndCapital  │
                │        Agent              │
                │                           │
                │  Tools:                   │
                │  • file_search            │
                │  • code_interpreter       │
                │  • web_search             │
                │  • Fabric Data Agent      │
                └────────────┬──────────────┘
                             │
                    ┌────────▼────────────────┐
                    │  Microsoft Fabric       │
                    │  Actuarial Datasets     │
                    │  • Claims triangles     │
                    │  • Policy exposures     │
                    │  • Claim transactions   │
                    │  • Economic scenarios   │
                    │  • Reinsurance treaties │
                    │  • Capital rules        │
                    └─────────────────────────┘
```

## Project Structure

```
├── api/                        # Azure Function backend
│   ├── function_app.py         # Single endpoint (Responses API)
│   ├── host.json               # Functions host config
│   ├── requirements.txt        # Python dependencies (3 packages)
│   ├── local.settings.json     # Local dev settings
│   └── .funcignore             # Deployment exclusions
├── web/                        # React frontend (SWA)
│   ├── src/
│   │   ├── App.jsx
│   │   └── components/
│   │       ├── Chat.jsx          # Chat interface with tool calls panel
│   │       ├── Dashboard.jsx     # Main dashboard
│   │       ├── ClaimsAnalysis.jsx
│   │       ├── LossTriangle.jsx
│   │       ├── CapitalAnalysis.jsx
│   │       ├── ExposureAnalysis.jsx
│   │       ├── ReinsuranceView.jsx
│   │       └── EconomicScenarios.jsx
│   ├── .env.development          # Local dev API URL (localhost:7071)
│   ├── public/data/              # CSV datasets (dashboard + Fabric upload)
│   │   ├── claim_transactions.csv
│   │   ├── claims_triangle.csv
│   │   ├── policy_exposure.csv
│   │   ├── economic_scenarios.csv
│   │   ├── reinsurance_treaties.csv
│   │   └── capital_rules.csv
│   ├── package.json
│   └── vite.config.js
├── infra/                      # Bicep IaC (azd-compatible)
│   ├── main.bicep              # All resources + RBAC
│   ├── main.parameters.json    # azd parameter mappings
│   └── abbreviations.json      # Resource naming prefixes
├── tests/                      # API test requests
│   └── test-api.http
├── azure.yaml                  # azd project definition
├── .gitignore
└── README.md
```

## Tech Stack

| Component | Technology |
|-----------|-----------|
| **Backend** | Azure Functions (Python 3.11, Flex Consumption) |
| **Frontend** | React 18 + Vite (Azure Static Web App) |
| **AI** | Azure AI Foundry — Responses API with agent reference |
| **SDK** | `azure-ai-projects >= 2.0.0b1` |
| **Auth** | `DefaultAzureCredential` (managed identity, no keys) |
| **Data** | Microsoft Fabric (via Fabric Data Agent tool on the agent) |
| **IaC** | Bicep + Azure Developer CLI (`azd up`) |

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/agent/actuarial-iq` | POST | Chat with ActuarialRiskAndCapitalAgent |
| `/api/health` | GET | Health check |

### Request

```json
{
  "query": "Analyze capital adequacy for 2024 and identify solvency risks"
}
```

### Response

```json
{
  "result": "Based on the analysis...",
  "tool_calls": [
    { "type": "file_search", "results": [...] },
    { "type": "code_interpreter", "code": "...", "outputs": [...] },
    { "type": "fabric_data_agent", "subtype": "output", "documents": [...] },
    { "type": "web_search", "status": "completed" }
  ],
  "agent": "ActuarialRiskAndCapitalAgent",
  "type": "single-agent"
}
```

## Prerequisites

- Python 3.11+
- Node.js 18+
- Azure CLI + Azure Developer CLI (`azd`)
- Azure Functions Core Tools v4
- Azure AI Foundry project with **ActuarialRiskAndCapitalAgent** deployed
- Microsoft Fabric workspace with actuarial datasets

## Foundry Agent Setup

### Step 1: Create the Fabric Data Agent

1. **Upload datasets to Microsoft Fabric:**
   - Navigate to your Microsoft Fabric workspace
   - Create tables in a warehouse from all CSV files in `web/public/data/`:
     - `claim_transactions.csv`
     - `claims_triangle.csv`
     - `policy_exposure.csv`
     - `economic_scenarios.csv`
     - `reinsurance_treaties.csv`
     - `capital_rules.csv`

2. **Create a Data Agent** in your Fabric workspace with those tables as the datasource

3. **Paste the following instructions** into the Fabric Data Agent's system prompt:

   ```
   ## Dataset Overview

   | Dataset | Records | Description |
   |---------|---------|-------------|
   | policy_exposure | 40 | Premium and exposure data by line of business |
   | claim_transactions | 14,402 | Individual claim records with payment details |
   | claims_triangle | 52 | Aggregated loss development triangle |
   | economic_scenarios | 10 | Macroeconomic indicators and trend factors |
   | reinsurance_treaties | 2 | Reinsurance program structure |
   | capital_rules | 2 | Regulatory capital parameters |

   ## Dataset Schemas

   ### policy_exposure
   | Column | Type | Description |
   |--------|------|-------------|
   | policy_year | Integer | Year of coverage (2015-2024) |
   | line_of_business | String | Insurance product line (Auto BI, Auto PD, GL, Property) |
   | earned_premium_usd | Float | Revenue earned from policies |
   | exposure_units | Integer | Count of insured units |
   | avg_limit_usd | Float | Average policy limit per exposure |

   ### claim_transactions
   | Column | Type | Description |
   |--------|------|-------------|
   | claim_id | String | Unique claim identifier (CLM######) |
   | accident_year | Integer | Year when the loss occurred |
   | line_of_business | String | Links to policy exposure |
   | loss_amount_usd | Float | Total estimated/ultimate loss |
   | paid_to_date_usd | Float | Cumulative amount paid |
   | status | String | Open or Closed |
   | injury_severity | String | Minor, Moderate, or Severe |

   ### claims_triangle
   | Column | Type | Description |
   |--------|------|-------------|
   | accident_year | Integer | Year losses occurred (origin period) |
   | development_month | Integer | Maturity period (12, 24, 36, 48, 60 months) |
   | incurred_loss_usd | Float | Total incurred losses (paid + case reserves) |
   | paid_loss_usd | Float | Cumulative paid losses |
   | claim_count | Integer | Number of reported claims |

   ### economic_scenarios
   | Column | Type | Description |
   |--------|------|-------------|
   | year | Integer | Calendar year |
   | inflation_pct | Float | General economic inflation rate |
   | interest_rate_pct | Float | Risk-free discount rate |
   | medical_trend_pct | Float | Healthcare cost inflation |
   | catastrophe_factor | Float | CAT event multiplier (1.0 = normal) |

   ### reinsurance_treaties
   | Column | Type | Description |
   |--------|------|-------------|
   | treaty_id | String | Unique treaty identifier |
   | type | String | Treaty structure type (Quota Share / Excess of Loss) |
   | retention_usd | Float | Retained loss amount (attachment point) |
   | limit_usd | Float | Maximum reinsurance coverage |
   | ceded_pct | Float | Percentage ceded to reinsurer (for QS) |

   ### capital_rules
   | Column | Type | Description |
   |--------|------|-------------|
   | framework | String | Regulatory regime (NAIC RBC / Solvency II) |
   | reserve_risk_factor | Float | Capital charge for reserve uncertainty |
   | premium_risk_factor | Float | Capital charge for underwriting risk |
   | catastrophe_charge | Float | Capital charge for CAT exposure |
   ```

### Step 2: Create the Foundry Agent

1. In **Azure AI Foundry**, create an agent named exactly: `ActuarialRiskAndCapitalAgent`

2. **Paste the following system instructions** into the agent:

   ```
   You are the Actuarial Risk and Capital Agent. You are a senior P&C actuarial analyst
   with expertise across all actuarial domains: reserving, claims, reinsurance, capital,
   and economic scenario analysis.

   You must:
   - Construct development triangles and apply Chain Ladder / Bornhuetter-Ferguson methods
   - Estimate ultimate losses and IBNR by accident year
   - Analyze claim severity by line of business, injury severity, and accident year
   - Apply quota share and excess-of-loss reinsurance treaty structures
   - Calculate net vs gross reserves and reinsurance recoverables
   - Apply NAIC RBC and Solvency II regulatory capital frameworks
   - Perform economic stress testing (inflation, interest rates, catastrophe scenarios)
   - Produce compliance-ready executive summaries with risk dashboards

   You are allowed to use:
   - Code Interpreter: for all Python calculations, statistical analysis, and visualizations
   - File Search: to search uploaded actuarial documents and reference materials
   - Fabric Data Agent: to query actuarial datasets (claims, exposures, triangles, etc.)
   - Web Search: to retrieve current market data and economic indicators (cite sources)

   Constraints:
   - Do not use black-box machine learning for reserving
   - Do not alter historical data
   - Follow framework-specific formulas for capital calculations
   - External data from web search must be cited and treated as assumptions
   - All calculations must be reproducible and auditable
   ```

3. **Attach tools** to the agent:

   | Tool | Required |
   |------|----------|
   | Code Interpreter | Yes |
   | File Search | Yes |
   | Web Search | Yes |
   | Fabric Data Agent (from Step 1) | Yes |

4. **Test the agent** in the Foundry playground before deploying the Function App

### Datasets

| File | Description | Records |
|------|-------------|---------|
| `claim_transactions.csv` | Individual claim records with severity | 14,402 |
| `claims_triangle.csv` | Loss development triangles | 51 |
| `policy_exposure.csv` | Premium and exposure by line of business | 41 |
| `economic_scenarios.csv` | Inflation, interest rates, CAT factors | 10 |
| `reinsurance_treaties.csv` | Quota Share + Excess of Loss treaties | 2 |
| `capital_rules.csv` | NAIC RBC and Solvency II parameters | 2 |

## Local Development

### Backend (api/)

```bash
cd api
python -m venv .venv
.\.venv\Scripts\Activate.ps1       # Windows
pip install -r requirements.txt
az login --tenant YOUR_TENANT_ID
func start
```

Configure `api/local.settings.json`:

```json
{
  "IsEncrypted": false,
  "Values": {
    "AzureWebJobsStorage": "UseDevelopmentStorage=true",
    "FUNCTIONS_WORKER_RUNTIME": "python",
    "AZURE_AI_PROJECT_ENDPOINT": "https://your-foundry.services.ai.azure.com/api/projects/your-project",
    "AZURE_AI_MODEL_DEPLOYMENT_NAME": "gpt-4.1",
    "AGENT_NAME_ACTUARIAL_RISK": "ActuarialRiskAndCapitalAgent"
  },
  "Host": { "CORS": "*" }
}
```

Backend runs at `http://localhost:7071`.

### Frontend (web/)

```bash
cd web
npm install
npm run dev
```

The frontend reads `VITE_API_BASE_URL` to locate the backend. In local dev, `web/.env.development` defaults to `http://localhost:7071`. In production, `azd` auto-injects the deployed Function App URL via a `prebuild` hook.

Dashboard runs at `http://localhost:5173`.

## Deploy to Azure (`azd up`)

The project is fully configured for Azure Developer CLI. A single command provisions all infrastructure and deploys both services.

```bash
azd init
azd env set AZURE_AI_PROJECT_ENDPOINT "https://your-foundry.services.ai.azure.com/api/projects/your-project"
azd env set AZURE_AGENT_NAME "ActuarialRiskAndCapitalAgent"
azd env set AZURE_AI_MODEL_DEPLOYMENT_NAME "gpt-4.1"
azd env set AZURE_SWA_SKU "Free"
azd env set AZURE_PYTHON_VERSION "3.11"
azd up
```

### What `azd up` provisions

| Resource | Details |
|----------|---------|
| **Function App** | Python 3.11, Flex Consumption (FC1), system-assigned managed identity |
| **Static Web App** | React dashboard, built from `web/` |
| **Storage Account** | Identity-based access (no keys), blob container for deployment |
| **App Service Plan** | Flex Consumption tier |
| **Application Insights** | Connected to Log Analytics workspace |

### RBAC roles auto-assigned to the Function App's managed identity

| Role | Purpose |
|------|---------|
| Storage Blob Data Owner | Function App runtime + deployment storage |
| Cognitive Services OpenAI User | Call OpenAI models via AI Foundry |
| Cognitive Services User | General Cognitive Services access |
| Azure AI Developer | Manage agents and runs in AI Foundry |
| Azure AI Inference Deployment Operator | Use model deployments |
> **Important:** The Bicep assigns these roles on the **deployment resource group** only. If your AI Foundry project is in a **different resource group**, you must manually assign the same 4 AI roles on that resource group:
>
> ```bash
> # Get the Function App's managed identity principal ID
> PRINCIPAL_ID=$(az functionapp identity show -g <DEPLOY_RG> -n <FUNC_NAME> --query principalId -o tsv)
>
> # Assign roles on the Foundry resource group
> az role assignment create --assignee $PRINCIPAL_ID --role "Cognitive Services OpenAI User" --scope /subscriptions/<SUB_ID>/resourceGroups/<FOUNDRY_RG>
> az role assignment create --assignee $PRINCIPAL_ID --role "Cognitive Services User" --scope /subscriptions/<SUB_ID>/resourceGroups/<FOUNDRY_RG>
> az role assignment create --assignee $PRINCIPAL_ID --role "Azure AI Developer" --scope /subscriptions/<SUB_ID>/resourceGroups/<FOUNDRY_RG>
> az role assignment create --assignee $PRINCIPAL_ID --role "Azure AI Inference Deployment Operator" --scope /subscriptions/<SUB_ID>/resourceGroups/<FOUNDRY_RG>
> ```
>
> RBAC propagation takes up to 5 minutes.

### Grant read access on the Fabric Data Agent (post-deployment)

After `azd up` completes and the Function App's managed identity exists, you must grant it read access to the Fabric Data Agent:

1. Open **Azure AI Foundry → your project → Connected resources** (or the Fabric Data Agent's sharing/permissions settings).
2. Add **read** permission for:
   - **The Foundry project identity** — so the Foundry agent can invoke the Fabric Data Agent tool at runtime.
   - **The Function App's managed identity** (`func-<name>`) — so requests originating from the Function App are authorized to use the Fabric Data Agent.
3. Wait a few minutes for permissions to propagate.

> **Without these permissions** the agent will return `tool_user_error` / "technical error" when it tries to query Fabric data. This step cannot be done before deployment because the managed identity is created by `azd up`.

## Infrastructure Files

| File | Purpose |
|------|---------|
| `azure.yaml` | azd project definition (services: `api` + `web`) |
| `infra/main.bicep` | All Azure resources + RBAC assignments |
| `infra/main.parameters.json` | Parameter mappings to azd environment variables |
| `infra/abbreviations.json` | Resource naming prefixes |

## Usage

```bash
# Chat with the agent
curl -X POST http://localhost:7071/api/agent/actuarial-iq \
  -H "Content-Type: application/json" \
  -d '{"query": "Analyze capital adequacy for 2024 and identify solvency risks"}'

# Health check
curl http://localhost:7071/api/health
```

### Example Queries

- "What is the current capital adequacy ratio under NAIC RBC?"
- "Analyze IBNR reserves for accident year 2023 using Chain Ladder"
- "What is the impact of our reinsurance program on loss volatility?"
- "Show me claim severity trends for commercial auto"
- "Run an economic stress test with 5% inflation"

## References

- [Azure AI Foundry](https://learn.microsoft.com/azure/ai-studio)
- [azure-ai-projects SDK](https://pypi.org/project/azure-ai-projects/)
- [Azure Functions Flex Consumption](https://learn.microsoft.com/azure/azure-functions/flex-consumption-plan)
- [Azure Developer CLI (azd)](https://learn.microsoft.com/azure/developer/azure-developer-cli/)
- [Microsoft Fabric](https://learn.microsoft.com/fabric)

---

**Built with**: Azure AI Foundry | Microsoft Fabric | Azure Functions | React + Vite | Azure Developer CLI
