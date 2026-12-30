# Filebot-cli

Hands-on Generative AI workshop projects, experiments, and upgrades built with Node.js, LangChain, and LangGraph at **Sheryians Coding School** (mentored by **Ankur Prajapati**).

## Featured Project: Filebot (`class-8`)

A modular command-line AI assistant powered by LangGraph (`StateGraph`) and Cohere (via the `@langchain/openai` compatibility layer), featuring custom file CRUD tools and persistent local configuration.

### Features
* **Agentic Workflow (LangGraph):** Conditional routing between `LLM` and `TOOL` nodes using `StateGraph` and Zod state validation.
* **Custom File Tools (`langchain/tool` + `fs/promises`):**
  * `read_file` — Read file contents from a given path
  * `create_files` — Create new files with generated content
  * `update_files` — Update existing files with targeted edits
  * `list_files` — List files inside the current directory
* **Persistent CLI Config:** Stores and validates the Cohere API key locally in `~/filebot/config.json`.
* **Interactive Terminal Loop:** Maintains conversation history across turns using `readline/promises`.
* **Modular Architecture:** Clean separation of AI logic (`ai/`), utilities (`utils/`), and CLI entry point (`src/index.js`).

## Upgrade Module: `bot-ai`

Extends the core workshop build beyond the terminal with real-time messaging and voice experiments:
* **WhatsApp Integration:** Session-backed WhatsApp messaging via `whatsapp.utils.js`
* **Voice & Real-Time Layer:** WebSocket and server setup (`server.js`, `ws.utils.js`) with a browser test interface (`voice-test.htm`)

## Project Structure

```text
Filebot-cli/
├── bot-ai/
│   ├── src/
│   │   ├── ai/
│   │   │   ├── graph.js
│   │   │   ├── model.js
│   │   │   └── tool.js
│   │   └── utils/
│   │       ├── bot.utils.js
│   │       ├── config.utils.js
│   │       ├── constant.utils.js
│   │       ├── rl.utils.js
│   │       ├── whatsapp.utils.js
│   │       └── ws.utils.js
│   ├── server.js
│   ├── voice-test.htm
│   ├── package.json
│   └── package-lock.json
├── class-6/
├── class-7/
├── class-8/
│   ├── src/
│   │   ├── ai/
│   │   │   ├── graph.js          # LangGraph StateGraph (LLM <-> TOOL loop)
│   │   │   ├── model.js          # ChatOpenAI (Cohere compatibility) + bindTools
│   │   │   └── tool.js           # read_file, create_files, update_files, list_files
│   │   ├── utils/
│   │   │   ├── config.utils.js   # API key verification & config file handling
│   │   │   ├── constant.utils.js # Home & config directory paths
│   │   │   └── rl.utils.js       # Shared readline interface
│   │   └── index.js              # CLI entry point
│   ├── package.json
│   └── package-lock.json
├── demo/
├── task-0/
├── .gitignore
├── index.html
└── README.md
