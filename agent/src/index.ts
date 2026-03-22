// Step 6: Build and compile the agent
import { HumanMessage } from "@langchain/core/messages";
import { StateGraph, START, END } from "@langchain/langgraph";
import { MessagesState } from "./state";
import { shouldContinueNode } from "./nodes/shouldContinue.node";
import { ecommerceNode, ecommerceNodeTools } from "./nodes/ecommerce.node";
import { schedulerService } from "./scheduler";

const workflow = new StateGraph(MessagesState)
  .addNode("ecommerceNode", ecommerceNode)
  .addNode("ecommerceNodeTools", ecommerceNodeTools)
  .addEdge(START, "ecommerceNode")
  .addConditionalEdges("ecommerceNode", shouldContinueNode, [
    "ecommerceNodeTools",
    END,
  ])
  .addEdge("ecommerceNodeTools", "ecommerceNode");

export const graph = workflow.compile();
graph.name = "Ecommerce Agent";

schedulerService.start();
