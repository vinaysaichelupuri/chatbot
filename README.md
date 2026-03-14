# Personal Chatbot with RAG

A full-stack Retrieval-Augmented Generation (RAG) chatbot project that answers questions based on a specific knowledge base, built with a modern React frontend and a Node.js/Express backend using LangChain and local LLMs via Ollama.

## Project Structure

This is a monorepo containing two main parts:

- **`chatbot-frontend`**: A React application built with TypeScript and Vite. It provides the user interface for interacting with the chatbot.
- **`chatbot-backend`**: A Node.js application using Express and LangChain. It uses `Ollama` to run local Llama 3 models for chat generation and `nomic-embed-text` for vector embeddings, creating a RAG pipeline.

## Prerequisites

Before running this project, ensure you have the following installed:
- [Node.js](https://nodejs.org/) (v18 or higher)
- [npm](https://www.npmjs.com/)
- [Ollama](https://ollama.com/) (Required for local LLMs)

**Ollama Setup:**
You must pull the required models before starting the backend:
```bash
ollama pull llama3
ollama pull nomic-embed-text
```

## Getting Started

### 1. Backend Setup

Navigate to the backend directory, install dependencies, and start the development server:
```bash
cd chatbot-backend
npm install
npm run dev
```
The backend will run on `http://localhost:5000`.

### 2. Frontend Setup

In a new terminal, navigate to the frontend directory, install dependencies, and start the development server:
```bash
cd chatbot-frontend
npm install
npm run dev
```
The frontend will start on your local Vite port (usually `http://localhost:5173`).

## Technologies Used

- **Frontend**: React 19, TypeScript, Vite
- **Backend**: Node.js, Express.js
- **AI & RAG**: LangChain, Ollama (Llama 3, Nomic Embed Text), ChromaDB / Memory Vector Store

## License

ISC License
