import express from "express";
import cors from "cors";
import { getContext } from "./rag.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("Server is running 🚀");
});

app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;
    const userMessage = messages[messages.length - 1].content;

    const context = await getContext(userMessage);

    const augmentedMessages = [
      {
        role: "system",
        content: `You are a helpful assistant. Use the following context about Vinay Sai Chelpuri to answer questions if relevant. If the information is not in the context, answer based on your general knowledge.\n\nContext:\n${context}`
      },
      ...messages
    ];

    const response = await fetch("http://localhost:11434/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "llama3",
        messages: augmentedMessages,
        stream: false
      })
    });

    const data = await response.json();

    res.json({
      reply: data.message.content
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      reply: "Error communicating with Llama"
    });
  }
});

const PORT = 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});