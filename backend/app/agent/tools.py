
import ast
import operator
from datetime import datetime
from zoneinfo import ZoneInfo

from ddgs import DDGS
from langchain_core.tools import tool


# =================================
# SAFE CALCULATOR OPERATORS
# =================================

OPERATORS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.Pow: operator.pow,
    ast.Mod: operator.mod,
    ast.USub: operator.neg,
    ast.UAdd: operator.pos,
}


def evaluate_expression(node):

    if isinstance(node, ast.Constant):

        if isinstance(node.value, (int, float)):
            return node.value

        raise ValueError("Only numbers are allowed.")

    if isinstance(node, ast.BinOp):

        operation = OPERATORS.get(type(node.op))

        if operation is None:
            raise ValueError("Unsupported mathematical operator.")

        left = evaluate_expression(node.left)
        right = evaluate_expression(node.right)

        # Prevent excessively large calculations.
        if abs(right) > 1000000:
            raise ValueError("Number is too large.")

        result = operation(left, right)

        if abs(result) > 10**15:
            raise ValueError("Result is too large.")

        return result

    if isinstance(node, ast.UnaryOp):

        operation = OPERATORS.get(type(node.op))

        if operation is None:
            raise ValueError("Unsupported operator.")

        return operation(evaluate_expression(node.operand))

    raise ValueError("Invalid mathematical expression.")


# =================================
# TOOL 1: WEB SEARCH
# =================================

@tool
def web_search(query: str) -> str:
    
    """
    Search the internet for current information, news,
    recent developments, facts and websites.
    Use this tool when the user needs up-to-date information.
    """
    print("VOXAI WEB SEARCH CALLED:", query)
    try:

        results = DDGS(timeout=15).text(
            query,
            max_results=5,
            backend="auto",
            region="in-en"
        )
        print("VOXAI WEB SEARCH RESULTS:", len(results))
        if not results:
            return "No search results were found."

        formatted_results = []

        for index, result in enumerate(results, start=1):

            formatted_results.append(
                f"""
Result {index}
Title: {result.get('title', 'Untitled')}
URL: {result.get('href', '')}
Description: {result.get('body', '')}
"""

            )

        return "\n".join(formatted_results)

    except Exception as e:

        print(
            "WEB SEARCH ERROR:",
            type(e).__name__,
            str(e)
        )

        return "Web search is temporarily unavailable."


# =================================
# TOOL 2: CALCULATOR
# =================================

@tool
def calculator(expression: str) -> str:
    """
    Perform mathematical calculations.

    Supports addition, subtraction, multiplication,
    division, modulo and powers.
    """

    try:

        if len(expression) > 100:
            return "Expression is too long."

        tree = ast.parse(expression, mode="eval")

        result = evaluate_expression(tree.body)

        return str(result)

    except ZeroDivisionError:

        return "Cannot divide by zero."

    except Exception as e:

        return f"Calculation error: {str(e)}"


# =================================
# TOOL 3: DATE AND TIME
# =================================

@tool
def get_current_datetime() -> str:
    """
    Get the current date, time and timezone
    in India.
    """

    try:

        current_time = datetime.now(
            ZoneInfo("Asia/Kolkata")
        )

        return current_time.strftime(
            "%A, %d %B %Y, %I:%M:%S %p IST"
        )

    except Exception as e:

        return f"Date and time error: {str(e)}"


# =================================
# ALL VOXAI TOOLS
# =================================

VOXAI_TOOLS = [
    web_search,
    calculator,
    get_current_datetime
]
