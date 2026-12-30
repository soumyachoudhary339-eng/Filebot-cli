import { ChatGroq } from "@langchain/groq";
import { config } from "dotenv";
import { createEventTool, listeventsTool } from "./tool.js";
import { createAgent } from "langchain";
config();

let chat = new ChatGroq({
    apiKey: process.env.GROQ_API_KEY,
    model: "openai/gpt-oss-120b",
});
// const stream = await chat.stream("Write a poem about the power of AI in the style of Shakespeare.");
// for await (const chunk of stream) {
//     process.stdout.write(chunk.content);
// }

const agent = createAgent({
    model: chat,
    tools: [createEventTool, listeventsTool],
})

const stream = await agent.stream({
    messages: [

        {
            role: "system",
            content: "Always use createEventTool when asked to create an event.",
        },
        {
            role: "user",
            content: "show me all the events",
        },
    ]
},
    {
        streamMode: "messages"
    }
)

for await (const [chunk, metadata] of stream) {
    process.stdout.write(chunk.content);
}