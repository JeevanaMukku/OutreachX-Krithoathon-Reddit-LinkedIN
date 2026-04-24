// ── Header.jsx ───────────────────────────────────────────────

export default function Header({ activePanel, setActivePanel, onRefresh, loading }) {
  return (
    <header className="sticky top-0 z-50 bg-mono-100/95 backdrop-blur shadow-sm border-b border-mono-300/30">
      <div className="max-w-[1200px] mx-auto w-full px-6 py-4 flex items-center justify-between">
        
        {/* Left: Logo & Subtitle */}
        <div className="flex flex-col">
          <h1 className="text-2xl font-bold text-mono-700 tracking-tight leading-none mb-0.5">
            Outreach<span className="text-mono-500">X</span>
          </h1>
          <span className="text-[11px] font-semibold text-mono-400 tracking-wide uppercase">
            AI Lead Generation CRM
          </span>
        </div>

        {/* Right: Minimal Icons */}
        <div className="flex items-center gap-3">
          {/* Kanban / Profile toggle */}
          <button
            onClick={() => setActivePanel(activePanel === 'kanban' ? 'profile' : 'kanban')}
            className="w-10 h-10 rounded-full flex items-center justify-center bg-mono-200/50 hover:bg-mono-300 text-mono-600 transition-colors"
            title={activePanel === 'kanban' ? 'View Profile' : 'Back to Board'}
          >
            {activePanel === 'kanban' ? (
               <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                 <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
               </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 0v10m0-10a2 2 0 012-2h2a2 2 0 012 2v10a2 2 0 01-2 2h-2a2 2 0 01-2-2" />
              </svg>
            )}
          </button>

          {/* Refresh button */}
          <button
            onClick={onRefresh}
            disabled={loading}
            className="w-10 h-10 rounded-full flex items-center justify-center bg-mono-600 hover:bg-mono-500 text-mono-100 transition-all disabled:opacity-50 shadow-sm"
            title="Refresh Leads"
          >
            <svg
              className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
              fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>

      </div>
    </header>
  )
}
