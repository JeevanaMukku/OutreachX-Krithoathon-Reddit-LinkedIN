// ── API base URL ────────────────────────────────────────────
const BASE = "http://localhost:3001/api";

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export const api = {
  fetchLeads:    ()       => request("/leads"),
  getBoard:      ()       => request("/board"),
  generate:      (body)   => request("/generate", { method: "POST", body: JSON.stringify(body) }),
  saveDraft:     (id, message) => request(`/draft/${id}`, { method: "POST", body: JSON.stringify({ message }) }),
  sendMessage:   (id, message) => request(`/send/${id}`, { method: "POST", body: JSON.stringify({ message }) }),
  dissolveLead:  (id)     => request(`/dissolve/${id}`, { method: "POST" }),
  getProfile:    ()       => request("/profile"),
  discoverLinkedIn: (keywords) => request("/discover/linkedin", { method: "POST", body: JSON.stringify({ keywords }) }),
};
