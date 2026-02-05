"""
ActuaryIQ Azure Function - HTTP Trigger
Simple demo wrapping the orchestrator as an Azure Function (Python v2 model)

Endpoints:
- POST /api/analyze - Full multi-agent concurrent analysis
- POST /api/agent/capital - Chat with CapitalSolvencyAgent
- POST /api/agent/reinsurance - Chat with ReinsuranceImpactAgent  
- POST /api/agent/reserves - Chat with LossReservingIBNRAgent
- POST /api/agent/claims - Chat with ClaimSeverityBehaviorAgent
- POST /api/agent/economic - Chat with EconomicScenarioStressAgent
- POST /api/agent/compliance - Chat with ComplianceExplainabilityAgent
- GET /api/health - Health check
"""

import azure.functions as func
import asyncio
import json
import os

from azure.identity.aio import DefaultAzureCredential
from azure.ai.projects.aio import AIProjectClient
from agent_framework.azure import AzureAIProjectAgentProvider, AzureAIAgentClient
from agent_framework import ConcurrentBuilder, Executor, WorkflowContext, handler, ChatAgent
from typing import Any, Never

app = func.FunctionApp()

# Config
ENDPOINT = os.getenv("AZURE_AI_PROJECT_ENDPOINT")
AGENT_NAMES = {
    "capital_solvency": "CapitalSolvencyAgent",
    "reinsurance_impact": "ReinsuranceImpactAgent",
    "loss_reserving_ibnr": "LossReservingIBNRAgent",
    "claim_severity": "ClaimSeverityBehaviorAgent",
    "economic_scenario": "EconomicScenarioStressAgent",
    "compliance": "ComplianceExplainabilityAgent",
}

# Agent IDs for direct chat (set via environment variables or discovered at runtime)
AGENT_IDS = {
    "capital_solvency": os.getenv("CAPITAL_SOLVENCY_AGENT_ID", ""),
    "reinsurance_impact": os.getenv("REINSURANCE_IMPACT_AGENT_ID", ""),
    "loss_reserving_ibnr": os.getenv("LOSS_RESERVING_IBNR_AGENT_ID", ""),
    "claim_severity": os.getenv("CLAIM_SEVERITY_AGENT_ID", ""),
    "economic_scenario": os.getenv("ECONOMIC_SCENARIO_AGENT_ID", ""),
    "compliance": os.getenv("COMPLIANCE_AGENT_ID", ""),
}


class Aggregator(Executor):
    def __init__(self, provider):
        super().__init__(id="aggregator")
        self.provider = provider

    @handler
    async def aggregate(self, results: list[Any], ctx: WorkflowContext[Never, str]) -> None:
        agent = await self.provider.get_agent(name=AGENT_NAMES["compliance"])
        sections = []
        for r in results:
            try:
                text = r.agent_response.messages[-1].text
                sections.append(f"### {r.executor_id}\n{text}")
            except:
                sections.append(f"### {r.executor_id}: (no output)")
        
        prompt = f"Consolidate these expert analyses into a compliance report:\n\n{chr(10).join(sections)}"
        response = await agent.run(prompt)
        await ctx.yield_output(response.messages[-1].text)


async def run_analysis(query: str) -> str:
    """Run full concurrent multi-agent analysis."""
    async with (
        DefaultAzureCredential() as cred,
        AIProjectClient(endpoint=ENDPOINT, credential=cred) as client,
        AzureAIProjectAgentProvider(project_client=client) as provider,
    ):
        # Get agents
        agents = {}
        for key in ["capital_solvency", "reinsurance_impact", "loss_reserving_ibnr", "claim_severity", "economic_scenario"]:
            agents[key] = await provider.get_agent(name=AGENT_NAMES[key])
        
        # Build workflow
        workflow = (
            ConcurrentBuilder()
            .register_participants([lambda a=agent: a for agent in agents.values()])
            .register_aggregator(lambda: Aggregator(provider))
            .build()
        )
        
        events = await workflow.run(query)
        outputs = events.get_outputs()
        return outputs[0] if outputs else "No output"


async def chat_with_agent(agent_key: str, query: str) -> str:
    """Chat with a single agent directly."""
    agent_id = AGENT_IDS.get(agent_key)
    
    # If no agent ID configured, try to discover it via provider
    if not agent_id:
        async with (
            DefaultAzureCredential() as cred,
            AIProjectClient(endpoint=ENDPOINT, credential=cred) as client,
            AzureAIProjectAgentProvider(project_client=client) as provider,
        ):
            agent = await provider.get_agent(name=AGENT_NAMES[agent_key])
            response = await agent.run(query)
            return response.messages[-1].text
    
    # Use direct ChatAgent with agent_id
    async with (
        DefaultAzureCredential() as cred,
        ChatAgent(
            chat_client=AzureAIAgentClient(
                async_credential=cred,
                agent_id=agent_id
            ),
            instructions=f"You are the {AGENT_NAMES[agent_key]}, an expert actuarial AI assistant."
        ) as agent,
    ):
        result = await agent.run(query)
        return result.text


# =============================================================================
# MULTI-AGENT ORCHESTRATED ANALYSIS
# =============================================================================

@app.route(route="analyze", methods=["POST"])
async def analyze(req: func.HttpRequest) -> func.HttpResponse:
    """POST /api/analyze - Run full multi-agent actuarial analysis"""
    try:
        body = req.get_json()
        query = body.get("query", "")
        
        if not query:
            return func.HttpResponse(
                json.dumps({"error": "Missing 'query' in request body"}),
                status_code=400,
                mimetype="application/json"
            )
        
        result = await run_analysis(query)
        
        return func.HttpResponse(
            json.dumps({"result": result, "type": "multi-agent"}),
            mimetype="application/json"
        )
    except Exception as e:
        return func.HttpResponse(
            json.dumps({"error": str(e)}),
            status_code=500,
            mimetype="application/json"
        )


additional_instructions = """
Respond with only the direct answer or analysis requested.
Do not include:

thanks
disclaimers
apologies
meta commentary
references to being an AI model

Do not justify your output.
Do not restate the question.
Do not add greetings or closing statements.
Return the final result in clear language.
"""

# =============================================================================
# INDIVIDUAL AGENT ENDPOINTS
# =============================================================================

@app.route(route="agent/capital", methods=["POST"])
async def agent_capital(req: func.HttpRequest) -> func.HttpResponse:
    """POST /api/agent/capital - Chat with CapitalSolvencyAgent"""
    try:
        body = req.get_json()
        query = body.get("query", "")
        
        if not query:
            return func.HttpResponse(
                json.dumps({"error": "Missing 'query' in request body"}),
                status_code=400,
                mimetype="application/json"
            )
        
        result = await chat_with_agent("capital_solvency", additional_instructions + " " + query)
        
        return func.HttpResponse(
            json.dumps({
                "result": result,
                "agent": "CapitalSolvencyAgent",
                "type": "single-agent"
            }),
            mimetype="application/json"
        )
    except Exception as e:
        return func.HttpResponse(
            json.dumps({"error": str(e), "agent": "CapitalSolvencyAgent"}),
            status_code=500,
            mimetype="application/json"
        )


@app.route(route="agent/reinsurance", methods=["POST"])
async def agent_reinsurance(req: func.HttpRequest) -> func.HttpResponse:
    """POST /api/agent/reinsurance - Chat with ReinsuranceImpactAgent"""
    try:
        body = req.get_json()
        query = body.get("query", "")
        
        if not query:
            return func.HttpResponse(
                json.dumps({"error": "Missing 'query' in request body"}),
                status_code=400,
                mimetype="application/json"
            )
        
        result = await chat_with_agent("reinsurance_impact", additional_instructions + " " + query)
        
        return func.HttpResponse(
            json.dumps({
                "result": result,
                "agent": "ReinsuranceImpactAgent",
                "type": "single-agent"
            }),
            mimetype="application/json"
        )
    except Exception as e:
        return func.HttpResponse(
            json.dumps({"error": str(e), "agent": "ReinsuranceImpactAgent"}),
            status_code=500,
            mimetype="application/json"
        )


@app.route(route="agent/reserves", methods=["POST"])
async def agent_reserves(req: func.HttpRequest) -> func.HttpResponse:
    """POST /api/agent/reserves - Chat with LossReservingIBNRAgent"""
    try:
        body = req.get_json()
        query = body.get("query", "")
        
        if not query:
            return func.HttpResponse(
                json.dumps({"error": "Missing 'query' in request body"}),
                status_code=400,
                mimetype="application/json"
            )
        
        result = await chat_with_agent("loss_reserving_ibnr", additional_instructions + " " + query)
        
        return func.HttpResponse(
            json.dumps({
                "result": result,
                "agent": "LossReservingIBNRAgent",
                "type": "single-agent"
            }),
            mimetype="application/json"
        )
    except Exception as e:
        return func.HttpResponse(
            json.dumps({"error": str(e), "agent": "LossReservingIBNRAgent"}),
            status_code=500,
            mimetype="application/json"
        )


@app.route(route="agent/claims", methods=["POST"])
async def agent_claims(req: func.HttpRequest) -> func.HttpResponse:
    """POST /api/agent/claims - Chat with ClaimSeverityBehaviorAgent"""
    try:
        body = req.get_json()
        query = body.get("query", "")
        
        if not query:
            return func.HttpResponse(
                json.dumps({"error": "Missing 'query' in request body"}),
                status_code=400,
                mimetype="application/json"
            )
        
        result = await chat_with_agent("claim_severity", additional_instructions + " " + query)
        
        return func.HttpResponse(
            json.dumps({
                "result": result,
                "agent": "ClaimSeverityBehaviorAgent",
                "type": "single-agent"
            }),
            mimetype="application/json"
        )
    except Exception as e:
        return func.HttpResponse(
            json.dumps({"error": str(e), "agent": "ClaimSeverityBehaviorAgent"}),
            status_code=500,
            mimetype="application/json"
        )


@app.route(route="agent/economic", methods=["POST"])
async def agent_economic(req: func.HttpRequest) -> func.HttpResponse:
    """POST /api/agent/economic - Chat with EconomicScenarioStressAgent"""
    try:
        body = req.get_json()
        query = body.get("query", "")
        
        if not query:
            return func.HttpResponse(
                json.dumps({"error": "Missing 'query' in request body"}),
                status_code=400,
                mimetype="application/json"
            )
        
        result = await chat_with_agent("economic_scenario", additional_instructions + " " + query)
        
        return func.HttpResponse(
            json.dumps({
                "result": result,
                "agent": "EconomicScenarioStressAgent",
                "type": "single-agent"
            }),
            mimetype="application/json"
        )
    except Exception as e:
        return func.HttpResponse(
            json.dumps({"error": str(e), "agent": "EconomicScenarioStressAgent"}),
            status_code=500,
            mimetype="application/json"
        )


@app.route(route="agent/compliance", methods=["POST"])
async def agent_compliance(req: func.HttpRequest) -> func.HttpResponse:
    """POST /api/agent/compliance - Chat with ComplianceExplainabilityAgent"""
    try:
        body = req.get_json()
        query = body.get("query", "")
        
        if not query:
            return func.HttpResponse(
                json.dumps({"error": "Missing 'query' in request body"}),
                status_code=400,
                mimetype="application/json"
            )
        
        result = await chat_with_agent("compliance", additional_instructions + " " + query)
        
        return func.HttpResponse(
            json.dumps({
                "result": result,
                "agent": "ComplianceExplainabilityAgent",
                "type": "single-agent"
            }),
            mimetype="application/json"
        )
    except Exception as e:
        return func.HttpResponse(
            json.dumps({"error": str(e), "agent": "ComplianceExplainabilityAgent"}),
            status_code=500,
            mimetype="application/json"
        )


# =============================================================================
# HEALTH & INFO ENDPOINTS
# =============================================================================

@app.route(route="health", methods=["GET"])
def health(req: func.HttpRequest) -> func.HttpResponse:
    """GET /api/health - Health check"""
    return func.HttpResponse(json.dumps({"status": "ok"}), mimetype="application/json")


@app.route(route="agents", methods=["GET"])
def list_agents(req: func.HttpRequest) -> func.HttpResponse:
    """GET /api/agents - List all available agent endpoints"""
    agents_info = {
        "endpoints": {
            "multi_agent": {
                "path": "/api/analyze",
                "method": "POST",
                "description": "Full concurrent multi-agent analysis with aggregation"
            },
            "capital_solvency": {
                "path": "/api/agent/capital",
                "method": "POST",
                "agent": "CapitalSolvencyAgent",
                "description": "Capital adequacy, Solvency II SCR, NAIC RBC calculations"
            },
            "reinsurance_impact": {
                "path": "/api/agent/reinsurance",
                "method": "POST",
                "agent": "ReinsuranceImpactAgent",
                "description": "Reinsurance treaty analysis, cession ratios, tail risk"
            },
            "loss_reserving_ibnr": {
                "path": "/api/agent/reserves",
                "method": "POST",
                "agent": "LossReservingIBNRAgent",
                "description": "IBNR estimation, Chain Ladder, Bornhuetter-Ferguson"
            },
            "claim_severity": {
                "path": "/api/agent/claims",
                "method": "POST",
                "agent": "ClaimSeverityBehaviorAgent",
                "description": "Claim severity trends, large loss analysis, segmentation"
            },
            "economic_scenario": {
                "path": "/api/agent/economic",
                "method": "POST",
                "agent": "EconomicScenarioStressAgent",
                "description": "Economic stress testing, inflation, interest rate sensitivity"
            },
            "compliance": {
                "path": "/api/agent/compliance",
                "method": "POST",
                "agent": "ComplianceExplainabilityAgent",
                "description": "Regulatory compliance, report synthesis, audit trail"
            }
        },
        "usage": {
            "method": "POST",
            "body": {"query": "Your actuarial question here"},
            "content_type": "application/json"
        }
    }
    return func.HttpResponse(json.dumps(agents_info, indent=2), mimetype="application/json")
