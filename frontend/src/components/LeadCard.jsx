// ── LeadCard.jsx ─────────────────────────────────────────────

function formatDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })
}

export default function LeadCard({ lead, onClick }) {
  // Truncate requirement to fit exactly one line
  const requirement = lead.summary || lead.post_content || ''
  
  return (
    <div
      onClick={() => onClick(lead)}
      className="mono-card-hover p-3 flex flex-col gap-1 bg-gradient-to-br from-mono-200/50 to-mono-100/50 group animate-fade-in"
    >
      {/* Line 1: Lead Name & Platform */}
      <div className="flex items-center justify-between">
        <p className="text-[15px] font-bold text-mono-700 truncate">
          {lead.platform === 'Reddit' ? `u/${lead.lead_name}` : lead.lead_name}
        </p>
        <span className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
          lead.platform === 'LinkedIn' 
            ? 'bg-blue-100 text-blue-600' 
            : 'bg-mono-300 text-mono-600'
        }`}>
          {lead.platform}
        </span>
      </div>

      {/* Line 2: Requirement (1 line max) */}
      <p className="text-sm text-mono-500 truncate leading-relaxed">
        {requirement}
      </p>

      {/* Line 3: Date + Score */}
      <div className="flex items-center justify-between mt-1">
        <span className="text-xs text-mono-400 font-medium">
          {formatDate(lead.date)}
        </span>
        <span className="text-xs font-bold text-mono-500 bg-mono-300/30 px-2 py-0.5 rounded">
          Score: {(lead.score / 10).toFixed(1)}
        </span>
      </div>
    </div>
  )
}
