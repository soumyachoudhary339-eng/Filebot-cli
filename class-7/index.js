import { ChatGroq } from "@langchain/groq"
import { createAgent } from "langchain"
import { config } from "dotenv"
import { createEventTool, listeventsTool } from "./tool.js"
import  readline  from "readline/promises"
import { stdin, stdout } from "process"
config()
const chat = new ChatGroq({
    model: "openai/gpt-oss-120b",
    apiKey: process.env.GROQ_API_KEY
})

const rl = readline.createInterface({
    input : stdin,
    output :stdout
})
const agent = new createAgent({
    model: chat,
    tools: [createEventTool, listeventsTool]
})

let messages=[]
while(true){
    const userInput = await rl.question("you:")
    
}
const stream = await agent.stream({
    messages: messages
},
    {
        streamMode: ["messages", "values"]
    })

for await (const [streamMode, chunk] of stream) {
    if (streamMode === "messages") {
        
        process.stdout.write(chunk[0].content)
    }
    if (streamMode === "values") {
        console.log("[Values]");
        console.log(chunk)
    }
}