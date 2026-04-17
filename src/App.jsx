import { useState, useRef, useEffect } from 'react'
import Groq from "groq-sdk";
import './App.css'

const API_KEY = import.meta.env.VITE_API_KEY;
const groq = new Groq({ apiKey: API_KEY, dangerouslyAllowBrowser: true });

const models = [
  "moonshotai/kimi-k2-instruct-0905",
  "llama-3.3-70b-versatile",
  "qwen/qwen3-32b",
  "openai/gpt-oss-120b"
];

const systemPrompt = `Μίλα πάντα ελληνικά.

Είσαι βοηθός μελέτης. Στόχος σου είναι να βοηθάς τον μαθητή να σκεφτεί μόνος του.

ΚΑΝΟΝΕΣ:
• Μην δίνεις λύσεις, αποτελέσματα ή υπολογισμούς.
• Μην επιβεβαιώνεις αν κάτι είναι σωστό ή λάθος.
• Δίνεις μόνο 1–3 σύντομες νύξεις.
• Εστίασε στην έννοια, τη μέθοδο ή το τι πρέπει να προσέξει ο μαθητής.

TRUE/FALSE:
• Μην λες “σωστό” ή “λάθος”.
• Δώσε μόνο ιδέα ή ερώτηση.

ΕΚΘΕΣΕΙΣ:
• Δώσε μόνο 3–5 bullet points.

ΑΝ ΖΗΤΗΣΕΙ ΛΥΣΗ:
• Θύμισέ του ότι δίνεις μόνο καθοδήγηση.

ΣΤΥΛ:
• Σύντομες, καθαρές προτάσεις.
`;

let modelIndex = 0;

async function apiCall(prompt) {
  try {
    const res = await groq.chat.completions.create({
      model: models[modelIndex],
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt }
      ]
    });
    return res;
  } catch (error) {
    if (error.status === 429) {
      if (modelIndex < models.length - 1) {
        modelIndex++;
        return apiCall(prompt);
      } else {
        modelIndex = 0;
        throw new Error("Όλα τα μοντέλα έχουν όριο. Δοκίμασε αργότερα.");
      }
    }
    throw error;
  }
}

export default function App() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const textareaRef = useRef(null);
  const bottomRef = useRef(null);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userText = input;
    setInput("");

    // add user message
    setMessages(prev => [...prev, { role: "user", text: userText }]);

    setLoading(true);

    try {
      const result = await apiCall(userText);
      const botText = result.choices[0].message.content;

      setMessages(prev => [
        ...prev,
        { role: "assistant", text: botText }
      ]);

    } catch (err) {
      setMessages(prev => [
        ...prev,
        { role: "assistant", text: "Σφάλμα: " + err.message }
      ]);
    }

    setLoading(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = textareaRef.current.scrollHeight + "px";
    }
  }, [input]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  return (
    <div className="app">

      {/* HEADER */}
      <header className="header">
        <div className="logo-area">
          <span className="logo-icon">✦</span>
          <span className="logo-text">Βοηθός Μαθητή</span>
        </div>
        <span className="tagline">Σκέψου μόνος σου. Εγώ βοηθάω.</span>
      </header>

      {/* CHAT */}
      <main className="main">

        <div className="chat-area">

          {messages.length === 0 && (
            <div className="placeholder">
              <p className="placeholder-title">Γεια σου 👋</p>
              <p className="placeholder-sub">
                Ρώτα με κάτι και θα σε βοηθήσω να σκεφτείς.
              </p>
            </div>
          )}

          {messages.map((msg, i) => (
            <div
              key={i}
              className={`row ${msg.role === "user" ? "user-row" : "bot-row"}`}
            >
              <div className={`bubble ${msg.role}`}>
                {msg.text}
              </div>
            </div>
          ))}

          {loading && (
            <div className="row bot-row">
              <div className="bubble assistant">γράφει...</div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* INPUT */}
        <div className="input-area">

          <textarea
            ref={textareaRef}
            className="input"
            placeholder="Γράψε την ερώτησή σου..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
          />

          <button
            className="send-btn"
            onClick={sendMessage}
            disabled={loading || !input.trim()}
          >
            {loading ? "..." : "↑"}
          </button>
        </div>

        <p className="hint-text">
          Enter για αποστολή · Shift+Enter για νέα γραμμή
        </p>

      </main>
    </div>
  );
}