
from langchain_ollama import ChatOllama
from langchain_core.tools import tool


@tool
def calculator(expression: str) -> str:
    """Calculate a simple mathematical expression."""
    return str(eval(expression))


model = ChatOllama(
    model="llama3.2:3b",
    temperature=0
)

model_with_tools = model.bind_tools([calculator])

response = model_with_tools.invoke(
    "Use the calculator tool to calculate 25 multiplied by 4."
)

print("AI RESPONSE:")
print(response)

print("\nTOOL CALLS:")
print(response.tool_calls)
