import { OllamaEmbeddings } from "@langchain/community/embeddings/ollama";
import { MemoryVectorStore } from "langchain/vectorstores/memory";
import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";
import fs from "fs";
import path from "path";
import pdf from "pdf-parse/lib/pdf-parse.js";

let vectorStore = null;

async function loadDocumentsFromDir(dirPath) {
  const documents = [];
  if (!fs.existsSync(dirPath)) return documents;

  const files = fs.readdirSync(dirPath);
  for (const file of files) {
    const filePath = path.join(dirPath, file);
    const stats = fs.statSync(filePath);
    
    if (stats.isFile()) {
      let content = "";
      if (file.endsWith(".txt")) {
        content = fs.readFileSync(filePath, "utf-8");
      } else if (file.endsWith(".pdf")) {
        const dataBuffer = fs.readFileSync(filePath);
        const data = await pdf(dataBuffer);
        content = data.text;
      }

      if (content) {
        documents.push(content);
      }
    }
  }
  return documents;
}

export async function initVectorStore() {
  if (vectorStore) return vectorStore;

  const docs1 = await loadDocumentsFromDir("./docs");
  const docs2 = await loadDocumentsFromDir("./uploads");
  const allTexts = [...docs1, ...docs2];

  if (allTexts.length === 0) {
    // Fallback if no docs exist yet
    allTexts.push("No specific context available yet.");
  }

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 500,
    chunkOverlap: 50
  });

  const docs = await splitter.createDocuments(allTexts);

  const embeddings = new OllamaEmbeddings({
    model: "nomic-embed-text"
  });

  vectorStore = await MemoryVectorStore.fromDocuments(
    docs,
    embeddings
  );

  return vectorStore;
}

export async function clearVectorStore() {
  vectorStore = null;
}

export async function getContext(query) {
  const store = await initVectorStore();
  const results = await store.similaritySearch(query, 3);
  return results.map(r => r.pageContent).join("\n---\n");
}