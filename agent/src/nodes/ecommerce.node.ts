// Step 3: Define model node

import {
  SystemMessage,
  AIMessage,
  ToolMessage,
} from "@langchain/core/messages";
import { GraphNode } from "@langchain/langgraph";
import { MessagesState } from "../state";
import { model as OpenAIModel } from "../models/open-ai";
import {
  image_generation,
  publish,
  scheduler,
  video_generation,
} from "../tools";
import { loadPrompt } from "../util";
import { summarizeChat } from "../summarization";

const toolsByName = {
  [image_generation.name]: image_generation,
  [video_generation.name]: video_generation,
  [scheduler.name]: scheduler,
  [publish.name]: publish,
} as Record<string, any>;
const model = OpenAIModel.bindTools(Object.values(toolsByName));

export const ecommerceNode: GraphNode<typeof MessagesState> = async (state) => {
  if (state.messages.length > 0 && state.messages.length % 50) {
    console.log(
      "Summarization triggered at messages count ",
      state.messages.length,
    );

    summarizeChat({
      messages: state.messages,
    });
  }

  return {
    messages: [
      await model.invoke([
        new SystemMessage(loadPrompt("ecommerce")),
        ...state.messages,
      ]),
    ],
    llmCalls: 1,
  };
};

// Step 4: Define tool node

export const ecommerceNodeTools: GraphNode<typeof MessagesState> = async (
  state,
) => {
  const lastMessage = state.messages.at(-1);

  if (lastMessage == null || !AIMessage.isInstance(lastMessage)) {
    return { messages: [] };
  }

  const result: ToolMessage[] = [];
  for (const toolCall of lastMessage.tool_calls ?? []) {
    const tool = toolsByName[toolCall.name];
    const observation = await tool.invoke(toolCall);
    result.push(observation);
  }

  return { messages: result, llmCalls: state.llmCalls + 1 };
};
