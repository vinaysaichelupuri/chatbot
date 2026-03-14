import { OllamaEmbeddings } from "@langchain/community/embeddings/ollama";
import { MemoryVectorStore } from "langchain/vectorstores/memory";
import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";
import fs from "fs";

let vectorStore = null;

export async function initVectorStore() {
  if (vectorStore) return vectorStore;

  const text = fs.readFileSync("./docs/knowledge.txt", "utf-8");

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 200,
    chunkOverlap: 20
  });

  const docs = await splitter.createDocuments([text]);

const embeddings = new OllamaEmbeddings({
  model: "nomic-embed-text"
});

  vectorStore = await MemoryVectorStore.fromDocuments(
    docs,
    embeddings
  );

  return vectorStore;
}

export async function getContext(query) {
  const store = await initVectorStore();
  const results = await store.similaritySearch(query, 3);
  return results.map(r => r.pageContent).join("\n---\n");
}