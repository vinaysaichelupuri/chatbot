import express from "express";
import cors from "cors";
import multer from "multer";
import path from "path";
import { getContext, clearVectorStore } from "./rag.js";

const app = express();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({ storage });

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("Server is running 🚀");
});

app.post("/api/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }
    
    // Clear the vector store so it re-indexes with the new file
    await clearVectorStore();
    
    res.json({ 
      message: "File uploaded successfully",
      filename: req.file.filename
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error uploading file" });
  }
});

app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;
    const userMessage = messages[messages.length - 1].content;

    const context = await getContext(userMessage);

    const augmentedMessages = [
      {
        role: "system",
        content: `You are a helpful assistant. Use the following context to answer questions if relevant. If the information is not in the context, answer based on your general knowledge.\n\nContext:\n${context}`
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