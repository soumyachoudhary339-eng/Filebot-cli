// import {ChatGroq}from "@langchain/groq"
// import{config}from "dotenv"

// config()

// let chatGroq = new ChatGroq({
//     apiKey:process.env.GROQ_API_KEY,
//     model:"openai/gpt-oss-120b"
// })


import{config}from "dotenv"
import { ChatGroq } from "@langchain/groq";
import readline from "readline/promises";

config()
const chat = new ChatGroq({
  apiKey: process.env.GROQ_API_KEY,
  model: "openai/gpt-oss-120b",
  temperature: 0.2,
});

const rl = readline.createInterface({ 
    input : process.stdin,
    output : process.stdout 
    });
const messages = [
  { role: "system", content: "You are a helpful terminal assistant." },
];

console.log("Chat started. Type /bye to exit.\n");

while (true) {
  const userInput = await rl.question("You: ");
  if (userInput.trim() === "/bye") break;

  messages.push({ role: "user", content: userInput });

  const reply = await chat.invoke(messages);
  messages.push(reply);
  console.log(`AI: ${reply.content}\n`);
}

rl.close();