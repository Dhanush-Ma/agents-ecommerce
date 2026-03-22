// Step 5: Define logic to determine whether to end
import { ConditionalEdgeRouter, END } from "@langchain/langgraph";
import { MessagesState } from "../state";
import { AIMessage } from "@langchain/core/messages";

export const shouldContinueNode: ConditionalEdgeRouter<typeof MessagesState> = (
  state,
) => {
  const lastMessage = state.messages.at(-1);

  // Check if it's an AIMessage before accessing tool_calls
  if (!lastMessage || !AIMessage.isInstance(lastMessage)) {
    return END;
  }

  // If the LLM has made 4 calls, we end the workflow to avoid infinite loops
  // Here in this case, number 4 is arbitrary and equal to number of tools + 1 (initial LLM call)
  console.log("LLM Calls so far:", state.llmCalls);
  if (state.llmCalls > 5) {
    return END;
  }

  // If the LLM makes a tool call, then perform an action
  if (lastMessage.tool_calls?.length) {
    return "ecommerceNodeTools";
  }

  // Otherwise, we stop (reply to the user)
  return END;
};
