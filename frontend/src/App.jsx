import { useState, useEffect, useCallback } from 'react'
import { api } from './api'
import Header from './components/Header'
import KanbanBoard from './components/KanbanBoard'
import LeadPopup from './components/LeadPopup'
import ProfilePanel from './components/ProfilePanel'

export default function App() {
  const [leads, setLeads] = useState([])
  const [loading, setLoading] = useState(false)
  const [activePanel, setActivePanel] = useState('kanban')
  const [selectedLead, setSelectedLead] = useState(null)
  const [profile, setProfile] = useState(null)
  
  // Fetch existing state without scraping
  const fetchBoard = useCallback(async () => {
    try {
      const data = await api.getBoard()
      setLeads(data.board)
      return data
    } catch (err) {
      console.error(err)
    }
  }, [])

  // Actually scrape new leads
  const handleScrape = async () => {
    setLoading(true)
    setSelectedLead(null)
    try {
      const data = await api.fetchLeads()
      setLeads(data.board)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }


  const loadProfile = useCallback(async () => {
    try {
      const data = await api.getProfile()
      setProfile(data)
    } catch (_) {}
  }, [])

  useEffect(() => {
    fetchBoard().then(data => {
      if (data && data.board.length === 0) {
        handleScrape()
      }
    })
  }, [fetchBoard])

  useEffect(() => {
    if (activePanel === 'profile') loadProfile()
  }, [activePanel, loadProfile])

  const handleDraft = async (leadId, message) => {
    // Optimistic immutable update
    setLeads(prev => prev.map(l => l.id === leadId ? { ...l, status: 'draft', draftMessage: message } : l))
    setSelectedLead(null)
    try {
      await api.saveDraft(leadId, message)
    } catch (err) {
      // Revert on failure
      fetchBoard()
    }
  }

  const handleSend = async (leadId, message) => {
    // Optimistic immutable update
    setLeads(prev => prev.map(l => l.id === leadId ? { ...l, status: 'contacted', sentMessage: message } : l))
    setSelectedLead(null)
    loadProfile()
    try {
      await api.sendMessage(leadId, message)
      fetchBoard() // Refresh board to capture randomized 'replies' simulation from backend
    } catch (err) {
      // Revert on failure
      fetchBoard()
    }
  }

  const handleDissolve = async (leadId) => {
    // Optimistic immutable update
    setLeads(prev => prev.filter(l => l.id !== leadId))
    setSelectedLead(null)
    loadProfile()
    try {
      await api.dissolveLead(leadId)
    } catch (err) {
      fetchBoard()
    }
  }

  return (
    <div className="min-h-screen w-full bg-mono-100 flex flex-col font-sans">
      {/* ── Sticky Header ── */}
      <Header
        activePanel={activePanel}
        setActivePanel={setActivePanel}
        onRefresh={handleScrape}
        loading={loading}
      />

      {/* ── Main Dashboard Container ── */}
      <main className="flex-1 flex flex-col max-w-[1200px] mx-auto w-full px-6 pb-6 pt-4">
        {activePanel === 'kanban' ? (
          <KanbanBoard
            leads={leads}
            onCardClick={setSelectedLead}
          />
        ) : (
          <ProfilePanel profile={profile} leads={leads} />
        )}
      </main>

      {/* ── Modals ── */}
      {selectedLead && (
        <LeadPopup
          lead={selectedLead}
          onClose={() => setSelectedLead(null)}
          onDraft={handleDraft}
          onSend={handleSend}
          onDissolve={handleDissolve}
        />
      )}
    </div>
  )
}
