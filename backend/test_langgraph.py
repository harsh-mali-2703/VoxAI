
import asyncio

from app.agent.graph import voxai_graph


async def test_groq_tool_calling():
    response = await voxai_graph.ainvoke(
        {
            "messages": [
                {
                    "role": "user",
                    "content": "Use the calculator tool to calculate 25 multiplied by 4."
                }
            ],
            "language": "English",
        }
    )

    print("\nAI RESPONSE:")
    print(response["messages"][-1].content)


if __name__ == "__main__":
    asyncio.run(test_groq_tool_calling())
