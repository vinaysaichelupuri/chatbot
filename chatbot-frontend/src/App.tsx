// App.jsx
import { useState, useRef, useEffect } from "react";
import "./App.css";
import ReactMarkdown from "react-markdown";

const TypingIndicator = () => (
  <div className="message bot">
    <div className="avatar">A</div>
    <div className="bubble typing">
      <span></span>
      <span></span>
      <span></span>
    </div>
  </div>
);

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface Chat {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: number;
}

const INITIAL_MESSAGE: Message = {
  role: "assistant",
  content: "Hello! I'm your AI assistant. How can I help you today?"
};

export default function App() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<{message: string, isError: boolean} | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load chats from localStorage on mount
  useEffect(() => {
    const savedChats = localStorage.getItem("chatbot_chats");
    if (savedChats) {
      try {
        const parsed = JSON.parse(savedChats);
        setChats(parsed);
        if (parsed.length > 0) {
          setActiveChatId(parsed[0].id);
        } else {
          createNewChat();
        }
      } catch (e) {
        console.error("Failed to parse saved chats", e);
        createNewChat();
      }
    } else {
      createNewChat();
    }
  }, []);

  useEffect(() => {
    if (chats.length > 0) {
      localStorage.setItem("chatbot_chats", JSON.stringify(chats));
    }
  }, [chats]);

  const createNewChat = () => {
    const newChat: Chat = {
      id: Date.now().toString(),
      title: "New Chat",
      messages: [INITIAL_MESSAGE],
      updatedAt: Date.now()
    };
    setChats(prev => [newChat, ...prev]);
    setActiveChatId(newChat.id);
  };

  const clearHistory = () => {
    if (window.confirm("Are you sure you want to clear all chat history?")) {
      const newChat: Chat = {
        id: Date.now().toString(),
        title: "New Chat",
        messages: [INITIAL_MESSAGE],
        updatedAt: Date.now()
      };
      setChats([newChat]);
      setActiveChatId(newChat.id);
      localStorage.setItem("chatbot_chats", JSON.stringify([newChat]));
    }
  };

  const deleteChat = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (chats.length <= 1) {
      clearHistory();
      return;
    }
    const updatedChats = chats.filter(c => c.id !== id);
    setChats(updatedChats);
    if (activeChatId === id) {
      setActiveChatId(updatedChats[0].id);
    }
  };

  const activeChat = chats.find(c => c.id === activeChatId) || null;
  const messages = activeChat?.messages || [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading || !activeChatId) return;

    const userMsg: Message = { role: "user", content: text };
    
    // Update local state immediately
    setChats(prev => prev.map(chat => {
      if (chat.id === activeChatId) {
        const updatedMessages = [...chat.messages, userMsg];
        // Auto-update title based on first user message if it's still "New Chat"
        const newTitle = chat.title === "New Chat" ? (text.length > 30 ? text.substring(0, 30) + "..." : text) : chat.title;
        return {
          ...chat,
          messages: updatedMessages,
          title: newTitle,
          updatedAt: Date.now()
        };
      }
      return chat;
    }));

    setInput("");
    setLoading(true);

    try {
      const currentChat = chats.find(c => c.id === activeChatId);
      const updatedMessages = [...(currentChat?.messages || []), userMsg];

      const res = await fetch("http://localhost:5000/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          messages: updatedMessages
        })
      });

      if (!res.ok) {
        throw new Error("API request failed");
      }

      const data = await res.json();
      const reply = data.reply || data.message || "Sorry, I couldn't process that.";
      const botMsg: Message = { role: "assistant", content: reply };

      setChats(prev => prev.map(chat => {
        if (chat.id === activeChatId) {
          return {
            ...chat,
            messages: [...chat.messages, botMsg],
            updatedAt: Date.now()
          };
        }
        return chat;
      }));
    } catch (error) {
      console.error(error);
      const errorMsg: Message = {
        role: "assistant",
        content: "Something went wrong. Please try again."
      };
      setChats(prev => prev.map(chat => {
        if (chat.id === activeChatId) {
          return {
            ...chat,
            messages: [...chat.messages, errorMsg],
            updatedAt: Date.now()
          };
        }
        return chat;
      }));
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadStatus(null);
    
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("http://localhost:5000/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error("Upload failed");

      await res.json();
      setUploadStatus({ message: "Indexed: " + file.name, isError: false });
      
      // Clear status after 5 seconds
      setTimeout(() => setUploadStatus(null), 5000);
    } catch (error) {
      console.error(error);
      setUploadStatus({ message: "Failed to upload", isError: true });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="app">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-title">Conversations</div>
          <button className="new-chat-btn" onClick={createNewChat}>
            + New Chat
          </button>
        </div>

        <div className="chat-list">
          {chats.map(chat => (
            <div
              key={chat.id}
              className={`chat-history-item ${chat.id === activeChatId ? "active" : ""}`}
              onClick={() => setActiveChatId(chat.id)}
            >
              <div className="chat-title-text">{chat.title}</div>
              <button 
                className="delete-item-btn" 
                onClick={(e) => deleteChat(e, chat.id)}
                title="Delete chat"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2M10 11v6M14 11v6"/>
                </svg>
              </button>
            </div>
          ))}
        </div>

        <div className="sidebar-footer">
          <div className="knowledge-section">
            <div className="sidebar-title">Knowledge Base</div>
            <input 
              type="file" 
              ref={fileInputRef} 
              style={{ display: "none" }} 
              onChange={handleFileUpload}
              accept=".txt,.pdf"
            />
            <button 
              className="upload-btn" 
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? (
                <div className="spinner"></div>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v4M17 8l-5-5-5 5M12 3v12"/>
                </svg>
              )}
              {uploading ? "Indexing..." : "Upload Context"}
            </button>
            {uploadStatus && (
              <div className={`upload-status ${uploadStatus.isError ? "error" : "success"}`}>
                {uploadStatus.message}
              </div>
            )}
          </div>

          <div className="actions-section">
            {chats.length > 0 && (
              <button className="clear-history-btn" onClick={clearHistory}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                </svg>
                Clear History
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="main">
        <header className="header">
          <div className="header-left">
            <div className="header-dot" />
            Vinay Sai AI Assistant
          </div>
        </header>

        <main className="chat-window">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`message ${m.role === "user" ? "user" : "bot"}`}
            >
              {m.role === "assistant" && <div className="avatar">A</div>}

              <div className="bubble">
                <ReactMarkdown>{m.content}</ReactMarkdown>
              </div>

              {m.role === "user" && <div className="avatar user-av">U</div>}
            </div>
          ))}

          {loading && <TypingIndicator />}
          <div ref={bottomRef}></div>
        </main>

        <footer className="input-area">
          <input
            className="input"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && sendMessage()}
            placeholder="Type a message…"
            disabled={loading}
          />

          <button
            className="send-btn"
            onClick={sendMessage}
            disabled={loading || !input.trim()}
          >
            Send
          </button>
        </footer>
      </div>
    </div>
  );
}