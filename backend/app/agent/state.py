
from langgraph.graph import MessagesState


class AgentState(MessagesState):
    """
    State maintained throughout the VoxAI agent workflow.

    MessagesState automatically manages the conversation
    messages and appends new messages using a reducer.
    """

    language: str
