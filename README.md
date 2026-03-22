# Running the Application

## 1. Backend (Agent - LangGraph)

Copy environment file and add your API keys:

```bash
cp .env.example .env
```

Install dependencies:

```bash
npm install
npm install --save-dev @langchain/langgraph-cli
```

Start the agent:

```bash
npx @langchain/langgraph-cli dev
```

The agent will be available at:

```
http://localhost:2024
```

## 2. Frontend (Chatbot UI)

Navigate to UI directory:

```bash
cd ui
```

Copy environment file and add your API keys:

```bash
cp .env.example .env
```

Install dependencies:

```bash
npm install
```

Start the frontend:

```bash
npm run dev
```

The frontend will be available at:

```
http://localhost:3000
```

## Notes

- Make sure to rename `.env.example` to `.env` in both backend and frontend.
- Ensure all required environment variables are configured before running the application.
