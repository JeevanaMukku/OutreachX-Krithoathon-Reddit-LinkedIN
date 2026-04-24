// ============================================================
//  db.js — In-memory database for OutreachX
// ============================================================

const store = {
  allLeads: [],

  // Search session metadata
  lastSearchKeywords: [],
  lastSource: "mock",
};

// ── Lead operations ──────────────────────────────────────────

function setLeads(newLeads) {
  // Add leads that do not already exist to prevent duplicates
  const existingIds = new Set(store.allLeads.map(l => l.id));
  
  newLeads.forEach(lead => {
    if (!existingIds.has(lead.id)) {
      lead.status = "new";
      store.allLeads.push(lead);
    }
  });
}

function getLeads() {
  return store.allLeads;
}

function findLeadAnywhere(id) {
  return store.allLeads.find((l) => l.id === id);
}

function deleteLead(id) {
  const initialLength = store.allLeads.length;
  store.allLeads = store.allLeads.filter((l) => l.id !== id);
  return initialLength > store.allLeads.length;
}

// ── Kanban moves ─────────────────────────────────────────────

function moveToDraft(id, draftMessage) {
  const lead = store.allLeads.find((l) => l.id === id);
  if (!lead) return false;

  lead.status = "draft";
  if (draftMessage) lead.draftMessage = draftMessage;
  lead.draftedAt = new Date().toISOString();
  return true;
}

function moveToContacted(id, sentMessage, approach) {
  const lead = store.allLeads.find((l) => l.id === id);
  if (!lead) return false;

  if (sentMessage) lead.sentMessage = sentMessage;
  if (approach) lead.approach = approach;
  lead.contactedAt = new Date().toISOString();
  
  // Simulate ~20% reply rate
  if (Math.random() < 0.2) {
    lead.status = "replied";
  } else {
    lead.status = "contacted";
  }

  return true;
}

// ── Session metadata ─────────────────────────────────────────

function setSearchMeta(keywords, source) {
  store.lastSearchKeywords = keywords;
  store.lastSource = source;
}

function getSearchMeta() {
  return {
    keywords: store.lastSearchKeywords,
    source: store.lastSource,
  };
}

// ── Analytics ────────────────────────────────────────────────

function getStats() {
  const totalLeads = store.allLeads.length;
  
  const messagesSent = store.allLeads.filter(l => l.status === 'contacted' || l.status === 'replied').length;
  const repliesReceived = store.allLeads.filter(l => l.status === 'replied').length;

  const conversionRate =
    totalLeads > 0 ? ((messagesSent / totalLeads) * 100).toFixed(1) : "0.0";

  const responseRate =
    messagesSent > 0
      ? ((repliesReceived / messagesSent) * 100).toFixed(1)
      : "0.0";

  return {
    totalLeads,
    messagesSent,
    repliesReceived,
    conversionRate: `${conversionRate}%`,
    responseRate: `${responseRate}%`,
    leadsInPipeline: store.allLeads.filter(l => l.status === 'new').length,
    draftsCount: store.allLeads.filter(l => l.status === 'draft').length,
    contactedCount: store.allLeads.filter(l => l.status === 'contacted').length,
  };
}

// ── Full store read (for board state) ────────────────────────

function getBoardState() {
  // Returns flat array
  return store.allLeads;
}

module.exports = {
  setLeads,
  getLeads,
  findLeadAnywhere,
  deleteLead,
  moveToDraft,
  moveToContacted,
  setSearchMeta,
  getSearchMeta,
  getStats,
  getBoardState,
};
