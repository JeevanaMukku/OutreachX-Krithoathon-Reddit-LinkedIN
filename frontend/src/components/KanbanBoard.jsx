// ── KanbanBoard.jsx ──────────────────────────────────────────

import LeadCard from './LeadCard'

export default function KanbanBoard({ leads, onCardClick }) {
  // Strict filtering from the single source of truth array
  const newLeads = leads.filter(l => l.status === 'new' || !l.status)
  const drafts = leads.filter(l => l.status === 'draft')
  const contacted = leads.filter(l => l.status === 'contacted')
  const replies = leads.filter(l => l.status === 'replied')

  const COLUMNS = [
    { id: 'leads',     label: 'Leads',     items: newLeads },
    { id: 'drafts',    label: 'Drafts',    items: drafts },
    { id: 'contacted', label: 'Contacted', items: contacted },
  ]

  return (
    <div className="flex-1 flex flex-col min-h-0">
      
      {/* ── Main Kanban Columns (Strict 3-Column Grid) ── */}
      <div className="flex-1 grid grid-cols-3 gap-6 overflow-hidden pb-2">
        {COLUMNS.map(col => (
          <div key={col.id} className="kanban-col flex flex-col bg-mono-200/20 border border-mono-300/30 rounded-2xl overflow-hidden shadow-sm h-full">
            {/* Sticky Column header */}
            <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-3 bg-mono-100/80 backdrop-blur border-b border-mono-300/40">
              <span className="text-sm font-bold tracking-wide text-mono-700">{col.label}</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold text-mono-600 bg-mono-300/40">
                {col.items.length}
              </span>
            </div>

            {/* Column body (scrollable) */}
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
              {col.items.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center opacity-40">
                  <svg className="w-8 h-8 mb-2 text-mono-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0a2 2 0 01-2 2H6a2 2 0 01-2 2m16-4V17a2 2 0 01-2 2H6a2 2 0 01-2 2" />
                  </svg>
                  <p className="text-xs font-medium">No {col.label.toLowerCase()} found</p>
                  {col.id === 'leads' && (
                    <p className="text-[10px] mt-1 text-center px-4">Click the refresh icon in the header to fetch real-time Reddit leads.</p>
                  )}
                </div>
              ) : (
                col.items.map(lead => (
                  <LeadCard
                    key={lead.id}
                    lead={lead}
                    onClick={onCardClick}
                  />
                ))
              )}
            </div>
          </div>
        ))}
      </div>

      {/* ── Horizontal Replies Section ── */}
      <div className="mt-6 pt-4 border-t border-mono-300/50 shrink-0">
        <div className="flex items-center gap-2 mb-3 px-1">
          <svg className="w-5 h-5 text-mono-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
          </svg>
          <span className="text-sm font-bold tracking-wide text-mono-700">Replies ({replies.length})</span>
        </div>
        
        <div className="flex gap-4 overflow-x-auto pb-4 px-1">
          {replies.length === 0 ? (
            <p className="text-sm text-mono-400 italic">No replies yet.</p>
          ) : (
            replies.map(lead => (
              <div key={lead.id} className="w-[320px] flex-none">
                <LeadCard lead={lead} onClick={onCardClick} />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
