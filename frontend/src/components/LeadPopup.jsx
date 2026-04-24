import { useState, useEffect } from 'react'
import { api } from '../api'

const REFINEMENT_BUTTONS = [
  { label: 'Make it more formal' },
  { label: 'Make it more casual' },
  { label: 'Shorten message' },
  { label: 'Make it more persuasive' },
  { label: 'Simplify language' },
]

function formatDate(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('en-US', {
    weekday: 'short', year: 'numeric', month: 'long', day: 'numeric',
  })
}

function Section({ title, children }) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="section-label">{title}</h3>
      {children}
    </div>
  )
}

function Tag({ children, className = '' }) {
  return (
    <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-medium border ${className}`}>
      {children}
    </span>
  )
}

export default function LeadPopup({ lead, onClose, onDraft, onSend, onDissolve }) {
  const [aiData, setAiData] = useState(null)
  const [generating, setGenerating] = useState(false)
  const [refining, setRefining] = useState(false)
  const [draftStatus, setDraftStatus] = useState('')
  const [sendStatus, setSendStatus] = useState('')
  const [activeTab, setActiveTab] = useState('info') // info | why | approach | message
  const [copied, setCopied] = useState(false)
  const [confirmDissolve, setConfirmDissolve] = useState(false)

  // Auto-generate on popup open
  useEffect(() => {
    if (canTakeAction) {
      handleGenerate()
    }
  }, [lead.id])

  async function handleGenerate(instruction = '', existingMessage = '') {
    if (instruction) setRefining(true)
    else setGenerating(true)

    try {
      const res = await api.generate({
        lead_name: lead.lead_name,
        platform: lead.platform,
        post_content: lead.post_content,
        keywords: lead.matched_keywords || [],
        instruction: instruction || 'Write a professional outreach message',
        existing_message: existingMessage,
      })
      setAiData(res)
      setActiveTab('message')
    } catch (err) {
      console.error('Generate error:', err)
    } finally {
      setGenerating(false)
      setRefining(false)
    }
  }

  async function handleDraft() {
    const messageToSave = aiData?.message || lead.draftMessage;
    setDraftStatus('Saving draft...')
    await onDraft(lead.id, messageToSave)
    setDraftStatus('Saved ✓')
    setTimeout(() => {
      setDraftStatus('')
      onClose()
    }, 1000)
  }

  async function handleSend() {
    const messageToSend = aiData?.message || lead.draftMessage;
    // Extract the approach: if it's a string from aiData, use it; if object, stringify it; else fallback to lead.approach
    const approachToSave = aiData?.approach 
      ? (typeof aiData.approach === 'string' ? aiData.approach : JSON.stringify(aiData.approach))
      : lead.approach;

    if (!messageToSend) {
      setSendStatus('Cannot send empty message');
      setTimeout(() => setSendStatus(''), 2000);
      return;
    }
    setSendStatus('Sending message...')
    try {
      await onSend(lead.id, messageToSend, approachToSave)
      setSendStatus('Sent ✓')
      setTimeout(() => {
        setSendStatus('')
        onClose()
      }, 1000)
    } catch (err) {
      setSendStatus('Failed to send')
      setTimeout(() => setSendStatus(''), 2000)
    }
  }

  async function handleDissolveAction() {
    if (!confirmDissolve) {
      setConfirmDissolve(true)
      setTimeout(() => setConfirmDissolve(false), 3000)
      return
    }
    await onDissolve(lead.id)
    onClose()
  }

  function handleCopy() {
    if (aiData?.message) {
      navigator.clipboard.writeText(aiData.message)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const TABS = [
    { id: 'info',     label: 'Lead Info' },
    { id: 'why',      label: 'Why This Lead' },
    { id: 'approach', label: 'Approach' },
    { id: 'message',  label: 'AI Message' },
  ]

  // Actionability logic
  const canTakeAction = !lead.status || lead.status === 'new' || lead.status === 'draft'

  let parsedApproach = aiData?.approach || lead.approach;
  if (typeof parsedApproach === 'string') {
    try {
      parsedApproach = JSON.parse(parsedApproach);
    } catch (e) {
      // It's a plain string, leave it as is
    }
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 animate-fade-in"
        onClick={onClose}
      />

      {/* Popup */}
      <div className="dark-panel fixed inset-y-0 right-0 z-50 w-full max-w-xl flex flex-col animate-slide-up overflow-hidden">

        {/* Header */}
        <div className="flex-none px-6 py-4 border-b border-mono-600/30 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-mono-600 flex items-center justify-center text-base font-bold text-mono-100 flex-none shadow-sm">
            {(lead.lead_name || 'U')[0].toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-mono-100 truncate">u/{lead.lead_name}</p>
            <p className="text-xs text-mono-400">{lead.platform} · {formatDate(lead.date)}</p>
          </div>
          <div className="flex flex-col items-end mr-3">
            <span className="text-[10px] uppercase tracking-wider text-mono-400 font-semibold mb-0.5">Relevance</span>
            <span className="text-sm font-bold text-mono-300">{(lead.score / 10).toFixed(1)}</span>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-mono-700 text-mono-400 hover:text-mono-200 transition-colors ml-1">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex-none flex border-b border-mono-600/30 px-2 bg-mono-800">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 text-xs font-medium transition-all relative ${
                activeTab === tab.id
                  ? 'text-mono-200'
                  : 'text-mono-500 hover:text-mono-300'
              }`}
            >
              {tab.label}
              {activeTab === tab.id && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-mono-500 rounded-t" />
              )}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5">

          {/* ── TAB: Lead Info ─────────────────────────────── */}
          {activeTab === 'info' && (
            <div className="flex flex-col gap-4 animate-fade-in">
              <Section title="Full Post Content">
                <div className="mono-card p-4">
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                    {lead.post_content}
                  </p>
                </div>
              </Section>
            </div>
          )}

          {/* ── TAB: Why This Lead ─────────────────────────── */}
          {activeTab === 'why' && (
            <div className="flex flex-col gap-4 animate-fade-in">
              <Section title="Matched Keywords">
                {lead.matched_keywords?.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {lead.matched_keywords.map(kw => (
                      <Tag key={kw} className="bg-mono-700/50 text-mono-300 border-mono-600/30">
                        {kw}
                      </Tag>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-mono-500">No keywords matched</p>
                )}
              </Section>

              <Section title="AI Reasoning">
                {aiData?.why_this_lead ? (
                  <div className="flex flex-col gap-2">
                    {aiData.why_this_lead.map((reason, i) => (
                      <div key={i} className="mono-card p-3 flex gap-3">
                        <span className="text-mono-500 font-bold text-sm flex-none">{i + 1}.</span>
                        <p className="text-sm">{reason}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mono-card p-3">
                    <p className="text-sm text-mono-400">{lead.reasoning || "Analyzing lead..."}</p>
                  </div>
                )}
              </Section>
            </div>
          )}

          {/* ── TAB: Suggested Approach ────────────────────── */}
          {activeTab === 'approach' && (
            <div className="flex flex-col gap-4 animate-fade-in">
              {parsedApproach ? (
                typeof parsedApproach === 'string' ? (
                  <Section title="Strategy">
                    <div className="mono-card p-4 border-l-2 border-mono-500">
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{parsedApproach}</p>
                    </div>
                  </Section>
                ) : (
                  <>
                    <Section title="Pain Point">
                      <div className="mono-card p-4 border-l-2 border-mono-600">
                        <p className="text-sm">{parsedApproach.pain_point}</p>
                      </div>
                    </Section>
                    <Section title="Pitch">
                      <div className="mono-card p-4 border-l-2 border-mono-500">
                        <p className="text-sm">{parsedApproach.pitch}</p>
                      </div>
                    </Section>
                    <Section title="Recommended Tone">
                      <div className="mono-card p-4 border-l-2 border-mono-400">
                        <p className="text-sm">{parsedApproach.tone}</p>
                      </div>
                    </Section>
                  </>
                )
              ) : generating ? (
                <div className="flex flex-col gap-3">
                  {[1,2,3].map(i => <div key={i} className="skeleton h-20 rounded-xl" />)}
                </div>
              ) : !canTakeAction ? (
                <div className="mono-card p-4 text-center">
                  <p className="text-sm text-mono-400">Approach not available.</p>
                </div>
              ) : (
                <div className="mono-card p-4 text-center">
                  <p className="text-sm text-mono-400">Analysis missing.</p>
                </div>
              )}
            </div>
          )}

          {/* ── TAB: AI Message ────────────────────────────── */}
          {activeTab === 'message' && (
            <div className="flex flex-col gap-4 animate-fade-in">
              {!canTakeAction ? (
                // ── Read-only Sent Message (Contacted/Replied leads) ──
                <Section title="Sent Message">
                  <div className="relative bg-mono-800 border border-mono-500/40 p-5 rounded-lg shadow-inner">
                    <div className="absolute top-0 right-0 bg-mono-500 text-mono-100 text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-bl-lg rounded-tr-lg">
                      Read Only
                    </div>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap text-mono-200 mt-2">
                      {aiData?.message || lead.sentMessage || lead.draftMessage || "Message content archived."}
                    </p>
                  </div>
                </Section>
              ) : (
                // ── Editable / Generatable Message (Leads/Drafts) ──
                <>
                  <Section title="Generated Message">
                    {generating ? (
                      <div className="flex flex-col gap-2">
                        <div className="text-xs text-mono-400 flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-mono-500 animate-pulse" />
                          Generating AI message...
                        </div>
                        {[1,2,3,4].map(i => <div key={i} className={`skeleton rounded-lg h-4 ${i === 4 ? 'w-2/3' : 'w-full'}`} />)}
                      </div>
                    ) : refining ? (
                      <div className="flex flex-col gap-2">
                        <div className="text-xs text-mono-400 flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-mono-400 animate-pulse" />
                          Refining message...
                        </div>
                        {[1,2,3].map(i => <div key={i} className={`skeleton rounded-lg h-4 ${i === 3 ? 'w-1/2' : 'w-full'}`} />)}
                      </div>
                    ) : aiData?.message ? (
                      <div className="relative mono-card p-4">
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">
                          {aiData.message}
                        </p>
                        <button
                          onClick={handleCopy}
                          className="absolute top-3 right-3 p-1.5 rounded-md hover:bg-mono-600/50 text-mono-400 hover:text-mono-200 transition-colors"
                          title="Copy to clipboard"
                        >
                          {copied ? (
                            <svg className="w-4 h-4 text-mono-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          ) : (
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            </svg>
                          )}
                        </button>
                      </div>
                    ) : (
                      <div className="mono-card p-4 text-center">
                        <p className="text-sm text-mono-500">Message generation failed. Try again.</p>
                        <button onClick={() => handleGenerate()} className="btn-primary mt-3 text-xs">Retry</button>
                      </div>
                    )}
                  </Section>

                  {/* Refinement buttons */}
                  {aiData?.message && !generating && !refining && (
                    <Section title="Refine Message">
                      <div className="flex flex-wrap gap-2">
                        {REFINEMENT_BUTTONS.map(btn => (
                          <button
                            key={btn.label}
                            onClick={() => handleGenerate(btn.label, aiData.message)}
                            className="btn-ghost text-xs flex items-center gap-1.5"
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    </Section>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Action footer */}
        <div className="flex-none border-t border-mono-600/30 px-5 py-4 bg-mono-800">
          <div className="flex items-center justify-between gap-4">
            
            <button
              onClick={handleDissolveAction}
              className="btn-danger-ghost"
              title="Delete permanently"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
              </svg>
              {confirmDissolve ? "Click again to dissolve" : "Dissolve Lead"}
            </button>

            {canTakeAction && (
              <div className="flex gap-2">
                <button
                  onClick={handleDraft}
                  disabled={!!draftStatus || !!sendStatus}
                  className="btn-ghost flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  {draftStatus === 'Saving draft...' ? 'Saving...' : 'Save Draft'}
                </button>
                <button
                  onClick={handleSend}
                  disabled={!!draftStatus || !!sendStatus}
                  className="btn-primary flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                  {sendStatus === 'Sending message...' ? 'Sending...' : 'Send Message'}
                </button>
              </div>
            )}

            {!canTakeAction && (
              <span className="text-xs text-mono-500 italic pr-2">
                No further actions available for {lead.status} leads.
              </span>
            )}
          </div>
        </div>

      </div>
    </>
  )
}
