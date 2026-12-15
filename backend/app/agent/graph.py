
from langchain_ollama import ChatOllama
from langchain_core.messages import SystemMessage

from langgraph.graph import StateGraph, START, END
from langgraph.prebuilt import ToolNode, tools_condition

from app.agent.state import AgentState
from app.agent.tools import VOXAI_TOOLS


# =================================
# 1. INITIALIZE OLLAMA MODEL
# =================================

llm = ChatOllama(
    model="llama3.2:3b",
    temperature=0
)

# Connect tools to the model.
llm_with_tools = llm.bind_tools(VOXAI_TOOLS)


# =================================
# 2. AI ASSISTANT NODE
# =================================

async def assistant_node(state: AgentState):

    language = state.get("language", "English")

    language_instructions = {
        "English": "Respond in English.",
        "Hindi": "Respond in Hindi.",
        "Gujarati": "Respond in Gujarati."
    }

    language_instruction = language_instructions.get(
        language,
        "Respond in English."
    )

    system_prompt = (
        "You are VoxAI, a helpful multilingual personal AI assistant. "
        "Be friendly, clear and concise. "
        "Use conversation history to understand follow-up questions. "

        "You have access to these tools: "
        "web_search, calculator and get_current_datetime. "

        "Use web_search when the user asks for current information, "
        "recent news or information that may have changed. "

        "Use calculator for mathematical calculations. "

        "Use get_current_datetime when the user asks for the "
        "current date or time. "

        "After receiving tool results, explain them clearly. "
        "Never invent tool results or website URLs. "

        + language_instruction
    )

    # Add system instructions without changing stored history.
    messages = [
        SystemMessage(content=system_prompt),
        *state["messages"]
    ]

    # Ask Ollama to respond or request a tool.
    response = await llm_with_tools.ainvoke(messages)

    return {
        "messages": [response]
    }


# =================================
# 3. CREATE LANGGRAPH WORKFLOW
# =================================

builder = StateGraph(AgentState)

# Register graph nodes.
builder.add_node(
    "assistant",
    assistant_node
)

builder.add_node(
    "tools",
    ToolNode(VOXAI_TOOLS)
)


# =================================
# 4. DEFINE GRAPH CONNECTIONS
# =================================

# Start with the assistant.
builder.add_edge(
    START,
    "assistant"
)

# Decide whether to call a tool or finish.
builder.add_conditional_edges(
    "assistant",
    tools_condition,
    {
        "tools": "tools",
        END: END
    }
)

# After executing tools, return to the assistant.
builder.add_edge(
    "tools",
    "assistant"
)


# =================================
# 5. COMPILE GRAPH
# =================================

voxai_graph = builder.compile()


print("VOXAI LANGGRAPH AGENT INITIALIZED")
