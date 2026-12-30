import { tool } from "langchain"
import * as z from "zod"
import fs from "node:fs/promises"
import path from "node:path";

const WORKSPACE_ROOT = path.resolve(process.cwd());

function normalizeInputPath(rawPath) {
  let cleaned = String(rawPath ?? "").trim();
  if (cleaned.startsWith("file:///")) {
    cleaned = decodeURIComponent(cleaned.replace(/^file:\/\/\//, ""));
    if (/^[A-Za-z]\//.test(cleaned)) {
      cleaned = `${cleaned[0]}:/${cleaned.slice(2)}`;
    }
  }
  cleaned = cleaned.replace(/:\d+$/, "");
  return path.isAbsolute(cleaned)
    ? path.resolve(cleaned)
    : path.resolve(WORKSPACE_ROOT, cleaned);
}

const readFileTool = tool(
  async ({ filePath }) => {
    try {
      const content = await fs.readFile(filePath, "utf-8")
      return content
    } catch (error) {
      return `Failed to read file at ${filePath}: ${error.message}`
    }
  }, {
  name: "read_file",
  description: "Reads the content of a file given its file path",
  schema: z.object({
    filePath: z.string().describe("The path to the file to read")
  })
}
)

// const createFilesTool = tool(
//   async ({ files }) => {
//     const results = await Promise.all(files.map(async ({ filePath, content }) => {
//       await fs.writeFile(filePath, content, "utf-8")
//       return `Successfully created file at ${filePath}`
//     }))
//     return JSON.stringify(results)
//   },
//   {
//     name: "create_files",
//     description: "Write content to a file at the given path.",
//     schema: z.object({
//       files: z.array(z.object({
//         filePath: z.string(),
//         content: z.string(),
//       }))
//     })
//   }
// );
const createFilesTool = tool(
  async ({ files }) => {
    const results = await Promise.all(
      files.map(async ({ filePath, content }) => {
        const resolvedPath = normalizeInputPath(filePath);

        try {
          await fs.mkdir(path.dirname(resolvedPath), { recursive: true });
          await fs.writeFile(resolvedPath, content, "utf-8");
          return `Successfully created file at ${resolvedPath}`;
        } catch (error) {
          return `Failed to create file at ${resolvedPath}: ${error.message}`;
        }
      })
    );
    return JSON.stringify(results);
  },
  {
    name: "create_files",
    description: "Write content to one or more files, creating parent directories automatically.",
    schema: z.object({
      files: z
        .array(
          z.object({
            filePath: z.string(),
            content: z.string(),
          })
        )
        .min(1),
    }),
  }
);

const listFilesTool = tool(async ({ }) => {
  const files = await fs.readdir(".")
  return files.join("\n")
}, {
  name: "list_files",
  description: "list all files in present directry",
  schema: z.object({})
})

const updateFilesTool = tool(async ({ edit }) => {
  const results = await Promise.all(edit.map(async ({ filePath, oldContent, newContent }) => {
    const fileContent = await fs.readFile(filePath, "utf-8");
    const updateContent = fileContent.replace(oldContent, newContent);
    await fs.writeFile(filePath, updateContent, "utf-8")
    return `new text ${filePath}`
  }))
  return results.join("\n")
}, {
  name: "update_files",
  description:
    "Replace an exact unique text snippet in an existing file inside the workspace.",
  schema: z.object({
    edit: z.array(z.object({
      filePath: z.string().describe("The path to the file to update"),
      oldContent: z.string().describe("The old content of the file that should be replaced"),
      newContent: z.string().describe("The new content to replace the old content with")
    }))
  })
})


export default [readFileTool, createFilesTool, listFilesTool, updateFilesTool]