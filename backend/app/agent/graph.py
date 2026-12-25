
from langchain_openai import ChatOpenAI
from langchain_core.messages import SystemMessage
from langgraph.graph import StateGraph, START, END
from langgraph.prebuilt import ToolNode, tools_condition

from app.config import settings
from app.agent.state import AgentState
from app.agent.tools import VOXAI_TOOLS


# Connect VoxAI to Groq
llm = ChatOpenAI(
    model="openai/gpt-oss-120b",
    base_url="https://api.groq.com/openai/v1",
    api_key=settings.GROQ_API_KEY,
    temperature=0,
)

# Enable tool calling
llm_with_tools = llm.bind_tools(VOXAI_TOOLS)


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
        "You have access to these tools: web_search, calculator and get_current_datetime. "
        "Use web_search when the user asks for current information, recent news or information that may have changed. "
        "Use calculator for mathematical calculations. "
        "Use get_current_datetime when the user asks for the current date or time. "
        "After receiving tool results, explain them clearly. "
        "Never invent tool results or website URLs. "
        + language_instruction
    )

    messages = [
        SystemMessage(content=system_prompt),
        *state["messages"]
    ]

    response = await llm_with_tools.ainvoke(messages)

    return {"messages": [response]}


builder = StateGraph(AgentState)

builder.add_node("assistant", assistant_node)
builder.add_node("tools", ToolNode(VOXAI_TOOLS))

builder.add_edge(START, "assistant")

builder.add_conditional_edges(
    "assistant",
    tools_condition,
    {
        "tools": "tools",
        END: END
    }
)

builder.add_edge("tools", "assistant")

voxai_graph = builder.compile()

print("VOXAI GROQ LANGGRAPH AGENT INITIALIZED")
