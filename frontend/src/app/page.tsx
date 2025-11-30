"use client";

import { useEffect, useRef, useState } from "react";

type ToolRow = { id?: string; name?: string; args?: any; result?: string; status?: string };
type Message = { role: "user" | "assistant" | "system"; content: string; toolRows?: ToolRow[] };

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg: Message = { role: "user", content: input.trim() };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const resp = await fetch("http://localhost:3001/api/alteam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
      });

      if (!resp.body) {
        const text = await resp.text();
        setMessages((m) => [...m, { role: "assistant", content: text }]);
      } else {
        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let assistantText = "";
        let buffer = "";
        setMessages((m) => [...m, { role: "assistant", content: "", toolRows: [] }]);
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          buffer += chunk;
          const parts = buffer.split("\n");
          for (let i = 0; i < parts.length - 1; i++) {
            const line = parts[i].trim();
            if (line.startsWith("{") && line.endsWith("}")) {
              try {
                const payload = JSON.parse(line);
                if (payload?.type === "tool_call") {
                  setMessages((m) => {
                    const copy = [...m];
                    const idx = copy.findIndex((x) => x.role === "assistant" && x.content === "");
                    const target = idx !== -1 ? idx : copy.length - 1;
                    const rows = Array.isArray(copy[target].toolRows) ? [...(copy[target].toolRows as ToolRow[])] : [];
                    const rIdx = rows.findIndex((r) => r.id && r.id === payload.id);
                    const row: ToolRow = { id: payload.id, name: payload.name, args: payload.args };
                    if (rIdx === -1) rows.push(row);
                    else rows[rIdx] = { ...rows[rIdx], ...row };
                    copy[target] = { ...copy[target], toolRows: rows };
                    return copy;
                  });
                } else if (payload?.type === "tool_result") {
                  setMessages((m) => {
                    const copy = [...m];
                    const idx = copy.findIndex((x) => x.role === "assistant" && x.content === "");
                    const target = idx !== -1 ? idx : copy.length - 1;
                    const rows = Array.isArray(copy[target].toolRows) ? [...(copy[target].toolRows as ToolRow[])] : [];
                    const rIdx = rows.findIndex((r) => r.id && r.id === payload.id);
                    const row: ToolRow = { id: payload.id, name: payload.name, result: payload.content, status: payload.status };
                    if (rIdx === -1) rows.push(row);
                    else rows[rIdx] = { ...rows[rIdx], ...row };
                    copy[target] = { ...copy[target], toolRows: rows };
                    return copy;
                  });
                }
              } catch {}
            } else {
              assistantText += parts[i];
            }
          }
          buffer = parts[parts.length - 1];
          const bufferTrim = buffer.trimStart();
          if (!bufferTrim.startsWith("{")) {
            assistantText += buffer;
            buffer = "";
          }
          setMessages((m) => {
            const copy = [...m];
            const idx = copy.findIndex((x) => x.role === "assistant" && x.content === "");
            if (idx !== -1) copy[idx] = { ...copy[idx], content: assistantText };
            else copy[copy.length - 1] = { ...copy[copy.length - 1], content: assistantText };
            return copy;
          });
        }
      }
    } catch (err) {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: "Sorry, something went wrong." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
      <header style={{ padding: 12, borderBottom: "1px solid #e5e7eb" }}>
        AI Chat
      </header>
      <div
        ref={listRef}
        style={{
          flex: 1,
          overflowY: "auto",
          padding: 16,
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        {messages.length === 0 && !loading ? (
          <div
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div style={{ fontSize: 40, color: "white" }}>
              Hey there, ask me anything
            </div>
          </div>
        ) : (
          <>
            {messages.map((m, i) => (
              <div
                key={i}
                style={{
                  alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                  background: m.role === "user" ? "#2563eb" : "#f3f4f6",
                  color: m.role === "user" ? "white" : "#111827",
                  padding: "8px 12px",
                  borderRadius: 12,
                  maxWidth: "80%",
                  whiteSpace: "pre-wrap",
                }}
              >
                {m.content}
                {m.role === "assistant" && Array.isArray(m.toolRows) && m.toolRows.length > 0 ? (
                  <div style={{ marginTop: 8 }}>
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                      <thead>
                        <tr>
                          <th style={{ textAlign: "left", padding: 6, borderBottom: "1px solid #e5e7eb" }}>Name</th>
                          <th style={{ textAlign: "left", padding: 6, borderBottom: "1px solid #e5e7eb" }}>ID</th>
                          <th style={{ textAlign: "left", padding: 6, borderBottom: "1px solid #e5e7eb" }}>Args</th>
                          <th style={{ textAlign: "left", padding: 6, borderBottom: "1px solid #e5e7eb" }}>Result</th>
                        </tr>
                      </thead>
                      <tbody>
                        {m.toolRows.map((r, idx) => (
                          <tr key={idx}>
                            <td style={{ padding: 6, verticalAlign: "top" }}>{r.name ?? ""}</td>
                            <td style={{ padding: 6, verticalAlign: "top", color: "#6b7280", fontSize: 12 }}>{r.id ?? ""}</td>
                            <td style={{ padding: 6, verticalAlign: "top", color: "#374151", fontSize: 12 }}>{r.args ? JSON.stringify(r.args) : ""}</td>
                            <td style={{ padding: 6, verticalAlign: "top", color: "#374151", fontSize: 12 }}>{r.result ?? ""}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </div>
            ))}
            {loading && (
              <div style={{ color: "#6b7280", fontSize: 12 }}>Thinking…</div>
            )}
          </>
        )}
      </div>
      <form
        onSubmit={sendMessage}
        style={{ display: "flex", gap: 8, padding: 12, borderTop: "1px solid #e5e7eb" }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message"
          style={{ flex: 1, padding: 10, border: "1px solid #e5e7eb", borderRadius: 8 }}
        />
        <button
          type="submit"
          disabled={loading}
          style={{
            padding: "10px 16px",
            background: "#111827",
            color: "white",
            borderRadius: 8,
            border: 0,
          }}
        >
          Send
        </button>
      </form>
    </div>
  );
}
