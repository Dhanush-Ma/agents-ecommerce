import {
  BaseMessage,
  MessageStructure,
  MessageToolSet,
  MessageType,
} from "@langchain/core/messages";

export const summarizeChat = async ({
  messages,
}: {
  messages: BaseMessage<MessageStructure<MessageToolSet>, MessageType>[];
}) => {
  const previousSummary = null;

  const filteredMessages = previousSummary ? messages.slice(50 * -1) : messages;

  const llmMessages = [
    {
      role: "system",
      content:
        "You are a helpful assistant that summarizes chat conversations. The summary should be concise and include important details from the conversation.",
    },
  ];

  if (previousSummary) {
    llmMessages.push({
      role: "user",
      content: `Here is the previous summary of the conversation: ${previousSummary}. Make sure to include relevant information from it in the new summary.`,
    });
  }

  llmMessages.push({
    role: "user",
    content: `Here is the chat conversation:\n${formatMessages(filteredMessages)}`,
  });
};

export function formatMessages(messages: BaseMessage[]): string {
  return messages
    .map((m, i) => {
      const role = m.type;
      const contentString =
        typeof m.content === "string" ? m.content : JSON.stringify(m.content);
      return `<${role} index="${i}">\n${contentString}\n</${role}>`;
    })
    .join("\n");
}
