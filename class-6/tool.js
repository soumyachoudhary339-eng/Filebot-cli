import { tool } from "langchain";
import fs from "fs/promises";
import * as z from "zod";

const event = JSON.parse(await fs.readFile("./events.json", "utf-8"));


export const createEventTool = tool(
    async ({ date, description }) => {
        event.push({ date, description });
        await fs.writeFile("./events.json", JSON.stringify(event, null, 2));
        return "Event created successfully"
    }, {
    name: "createEventTool",
    description: "Create a new event with a date and description",
    schema: z.object({
        date: z.string(),
        description: z.string()
    })
})

export const listeventsTool = tool(
    async ({ }) => {
        let lists = JSON.parse(await fs.readFile("./events.json", "utf-8"));
        return JSON.stringify(lists);
    }, {
    name: "listeventsTool",
    description: "List all events",
    schema: z.object({})
})

