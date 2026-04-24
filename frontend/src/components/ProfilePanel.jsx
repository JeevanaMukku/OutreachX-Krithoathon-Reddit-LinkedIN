// ── ProfilePanel.jsx ─────────────────────────────────────────

function StatCard({ label, value, sub }) {
  return (
    <div className="flex flex-col bg-mono-200/40 border border-mono-300/30 p-5 rounded-xl shadow-sm">
      <p className="text-[11px] font-bold uppercase tracking-widest text-mono-500 mb-1">{label}</p>
      <p className="text-3xl font-black text-mono-700">{value ?? '—'}</p>
      {sub && <p className="text-xs text-mono-400 font-medium mt-1">{sub}</p>}
    </div>
  )
}

function MetricRow({ label, value }) {
  const num = parseFloat(value) || 0
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-semibold text-mono-600">{label}</span>
          <span className="text-sm font-black text-mono-700">{value}</span>
        </div>
        <div className="h-2 bg-mono-300/20 rounded-full overflow-hidden shadow-inner">
          <div
            className="h-full rounded-full bg-mono-500 transition-all duration-700"
            style={{ width: `${Math.min(num, 100)}%` }}
          />
        </div>
      </div>
    </div>
  )
}

export default function ProfilePanel({ profile, leads }) {
  const stats = profile?.stats
  const user  = profile?.profile

  const leadsCount = leads?.filter(l => l.status === 'new' || !l.status).length || 0
  const draftsCount = leads?.filter(l => l.status === 'draft').length || 0
  const contactedCount = leads?.filter(l => l.status === 'contacted').length || 0
  const repliesCount = leads?.filter(l => l.status === 'replied').length || 0
  const totalLeads = leadsCount + draftsCount + contactedCount + repliesCount

  return (
    <div className="h-full overflow-y-auto py-8">
      <div className="max-w-4xl mx-auto flex flex-col gap-8 animate-fade-in px-4">
        
        <div className="text-center mb-2">
          <h2 className="text-3xl font-black text-mono-700 tracking-tight">Your Dashboard</h2>
          <p className="text-mono-500 font-medium mt-2">Overview of your current outreach session</p>
        </div>

        {/* ── Block: Profile Info ── */}
        <div className="bg-mono-200/50 border border-mono-300/40 p-6 rounded-2xl shadow-sm flex items-center gap-6">
          <div className="w-20 h-20 rounded-2xl bg-mono-600 flex items-center justify-center text-3xl font-black text-mono-100 shadow-md">
            {user?.avatar || 'DU'}
          </div>
          <div className="flex-1">
            <h2 className="text-2xl font-black text-mono-700 leading-tight">{user?.username || 'Demo User'}</h2>
            <p className="text-sm text-mono-500 font-medium mt-1">
              User ID: <span className="font-mono bg-mono-300/30 px-2 py-0.5 rounded">{user?.userId || 'UX123'}</span>
            </p>
            <div className="flex items-center gap-2 mt-3">
              <span className="px-3 py-1 bg-mono-500 text-mono-100 text-xs rounded-lg font-bold shadow-sm">
                Free Plan
              </span>
              <span className="px-3 py-1 bg-mono-300/30 text-mono-600 border border-mono-400/20 text-xs rounded-lg font-bold">
                ● Active
              </span>
            </div>
          </div>
          <div className="text-right bg-mono-100/50 p-4 rounded-xl border border-mono-300/20">
            <p className="text-[11px] font-bold uppercase tracking-widest text-mono-500">Current Session</p>
            <p className="text-2xl font-black text-mono-700 mt-1">{totalLeads} leads</p>
            <p className="text-xs font-medium text-mono-400 mt-0.5">tracked in pipeline</p>
          </div>
        </div>

        {/* ── Block: Activity Stats ── */}
        <div>
          <h3 className="text-lg font-black text-mono-700 mb-4 px-1">Activity Overview</h3>
          <div className="grid grid-cols-3 gap-5">
            <StatCard
              label="Total Leads"
              value={stats?.totalLeads ?? totalLeads}
              sub="This session"
            />
            <StatCard
              label="Messages Sent"
              value={stats?.messagesSent ?? contactedCount}
              sub="Simulated sends"
            />
            <StatCard
              label="Replies Received"
              value={stats?.repliesReceived ?? repliesCount}
              sub="Currently in inbox"
            />
          </div>
        </div>

        {/* ── Block: Pipeline Breakdown ── */}
        <div>
          <h3 className="text-lg font-black text-mono-700 mb-4 px-1">Pipeline Breakdown</h3>
          <div className="bg-mono-200/50 border border-mono-300/40 p-6 rounded-2xl shadow-sm flex gap-6 divide-x divide-mono-300/30">
            {[
              { label: 'In Pipeline', value: leadsCount },
              { label: 'Drafts',      value: draftsCount },
              { label: 'Contacted',   value: contactedCount },
              { label: 'Replies',     value: repliesCount },
            ].map(item => (
              <div key={item.label} className="flex-1 text-center px-4">
                <p className="text-4xl font-black text-mono-600">{item.value}</p>
                <p className="text-[11px] font-bold uppercase tracking-widest text-mono-500 mt-2">{item.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── Block: Performance Metrics ── */}
        <div className="mb-8">
          <h3 className="text-lg font-black text-mono-700 mb-4 px-1">Performance Metrics</h3>
          <div className="bg-mono-200/50 border border-mono-300/40 p-6 rounded-2xl shadow-sm flex flex-col gap-6">
            <MetricRow label="Conversion Rate (Estimated)" value={stats?.conversionRate || '24.5%'} />
            <MetricRow label="Response Rate"   value={stats?.responseRate   || '12.0%'} />
          </div>
        </div>

      </div>
    </div>
  )
}
