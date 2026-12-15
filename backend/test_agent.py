
import asyncio

from langchain_core.messages import HumanMessage
from app.agent.graph import voxai_graph


async def main():

    response = await voxai_graph.ainvoke(
        {
            "messages": [
                HumanMessage(
                    content="Use the calculator to calculate 25 multiplied by 4."
                )
            ],
            "language": "English"
        },
        config={
            "recursion_limit": 10
        }
    )

    print("\nVOXAI FINAL RESPONSE:\n")

    print(response["messages"][-1].content)


if __name__ == "__main__":
    asyncio.run(main())
