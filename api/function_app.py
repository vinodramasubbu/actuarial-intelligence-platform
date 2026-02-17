"""
ActuaryIQ Azure Function - HTTP Trigger
Using azure-ai-projects SDK with Responses API + Agent Reference

Endpoints:
- POST /api/agent/actuarial-iq - Chat with ActuarialRiskAndCapitalAgent
- GET /api/health - Health check
"""

import azure.functions as func
import json
import os

from azure.identity import DefaultAzureCredential
from azure.ai.projects import AIProjectClient

app = func.FunctionApp()

# Config - All values read from local.settings.json
ENDPOINT = os.getenv("AZURE_AI_PROJECT_ENDPOINT")
AGENT_NAME = os.getenv("AGENT_NAME_ACTUARIAL_RISK")


def chat_with_agent(query: str) -> dict:
    """Chat with the ActuarialRiskAndCapitalAgent using Responses API with agent reference."""
    project_client = AIProjectClient(
        endpoint=ENDPOINT,
        credential=DefaultAzureCredential(),
    )

    # Get an authenticated OpenAI client (api-version auto-set by SDK)
    openai_client = project_client.get_openai_client()

    # Call Responses API with agent reference (no need to fetch agent first)
    response = openai_client.responses.create(
        input=[{"role": "user", "content": query}],
        extra_body={"agent": {"name": AGENT_NAME, "type": "agent_reference"}},
    )

    # Extract tool calls from response output
    tool_calls = []
    for item in response.output:
        item_type = getattr(item, "type", None)

        if item_type == "function_call":
            tool_calls.append({
                "type": "function_call",
                "name": getattr(item, "name", None),
                "arguments": getattr(item, "arguments", None),
            })
        elif item_type == "file_search_call":
            results = getattr(item, "results", []) or []
            tool_calls.append({
                "type": "file_search",
                "results": [
                    {
                        "file_id": getattr(r, "file_id", None),
                        "filename": getattr(r, "filename", None),
                        "score": getattr(r, "score", None),
                        "text": (getattr(r, "text", None) or "")[:500],
                    }
                    for r in results
                ],
            })
        elif item_type == "code_interpreter_call":
            # Code is in item.code (not item.input)
            code = getattr(item, "code", None) or getattr(item, "input", None)
            outputs = []
            raw_outputs = getattr(item, "outputs", None) or []
            for o in raw_outputs:
                o_type = getattr(o, "type", None)
                entry = {"type": o_type}
                if o_type == "logs":
                    entry["text"] = getattr(o, "logs", None) or getattr(o, "text", None)
                elif o_type == "image":
                    entry["image_file_id"] = getattr(o, "image_file_id", None) or getattr(getattr(o, "image", None), "file_id", None)
                else:
                    entry["text"] = getattr(o, "text", None) or getattr(o, "logs", None)
                outputs.append(entry)
            tool_calls.append({
                "type": "code_interpreter",
                "code": code,
                "status": getattr(item, "status", None),
                "container_id": getattr(item, "container_id", None),
                "outputs": outputs,
            })
        elif item_type == "web_search_call":
            tool_calls.append({
                "type": "web_search",
                "status": getattr(item, "status", None),
            })
        elif item_type == "fabric_dataagent_preview_call":
            # Fabric call — extract query from arguments
            args_str = getattr(item, "arguments", None) or "{}"
            try:
                args = json.loads(args_str) if isinstance(args_str, str) else args_str
            except Exception:
                args = {"raw": str(args_str)[:500]}
            tool_calls.append({
                "type": "fabric_data_agent",
                "subtype": "call",
                "status": getattr(item, "status", None),
                "call_id": getattr(item, "call_id", None),
                "query": args.get("query") if isinstance(args, dict) else str(args)[:500],
            })
        elif item_type == "fabric_dataagent_preview_call_output":
            # Fabric output — extract documents from item.output
            output = getattr(item, "output", None) or {}
            if isinstance(output, str):
                try:
                    output = json.loads(output)
                except Exception:
                    pass
            documents = []
            if isinstance(output, dict):
                for doc in output.get("documents", []):
                    documents.append({
                        "id": doc.get("id"),
                        "content": (doc.get("content", "") or "")[:3000],
                    })
            tool_calls.append({
                "type": "fabric_data_agent",
                "subtype": "output",
                "status": getattr(item, "status", None),
                "call_id": getattr(item, "call_id", None),
                "documents": documents if documents else None,
                "raw": str(output)[:2000] if not documents else None,
            })
        elif item_type == "memory_search_call":
            memories = getattr(item, "memories", []) or []
            tool_calls.append({
                "type": "memory",
                "memories": [
                    (m.get("content", "") if isinstance(m, dict) else str(m))[:500]
                    for m in memories
                ],
            })
        elif item_type not in ("message", None):
            tool_calls.append({
                "type": item_type,
                "details": str(item)[:1000],
            })

    return {
        "text": response.output_text,
        "tool_calls": tool_calls,
    }


# =============================================================================
# ACTUARIAL-IQ ENDPOINT
# =============================================================================

@app.route(route="agent/actuarial-iq", methods=["POST"], auth_level=func.AuthLevel.ANONYMOUS)
def agent_actuarial_iq(req: func.HttpRequest) -> func.HttpResponse:
    """POST /api/agent/actuarial-iq - Chat with ActuarialRiskAndCapitalAgent"""
    try:
        body = req.get_json()
        query = body.get("query", "")

        if not query:
            return func.HttpResponse(
                json.dumps({"error": "Missing 'query' in request body"}),
                status_code=400,
                mimetype="application/json"
            )

        result = chat_with_agent(query)

        return func.HttpResponse(
            json.dumps({
                "result": result["text"],
                "tool_calls": result["tool_calls"],
                "agent": AGENT_NAME,
                "type": "single-agent"
            }),
            mimetype="application/json"
        )
    except Exception as e:
        return func.HttpResponse(
            json.dumps({"error": str(e), "agent": AGENT_NAME}),
            status_code=500,
            mimetype="application/json"
        )


# =============================================================================
# HEALTH ENDPOINT
# =============================================================================

@app.route(route="health", methods=["GET"], auth_level=func.AuthLevel.ANONYMOUS)
def health(req: func.HttpRequest) -> func.HttpResponse:
    """GET /api/health - Health check"""
    return func.HttpResponse(json.dumps({"status": "ok"}), mimetype="application/json")
