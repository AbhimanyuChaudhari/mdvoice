import { useState, useRef, useEffect } from 'react'
import { Mic, Square, ChevronRight, RotateCcw, Loader2 } from 'lucide-react'

const API = '/api'

const CATEGORIES = ['All', 'Oncology', 'Biologic', 'Diabetes', 'Cardiology']

export default function App() {
  const [terms, setTerms] = useState([])
  const [selectedTerm, setSelectedTerm] = useState(null)
  const [activeCategory, setActiveCategory] = useState('All')
  const [phase, setPhase] = useState('select') // select | record | loading | result
  const [isRecording, setIsRecording] = useState(false)
  const [audioBlob, setAudioBlob] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const mediaRecorderRef = useRef(null)
  const chunksRef = useRef([])
  const recorderRef = useRef(null)

  useEffect(() => {
    fetch(`${API}/terms`)
      .then(r => r.json())
      .then(setTerms)
      .catch(() => setError('Could not connect to backend. Make sure it is running on port 8000.'))
  }, [])

  const filteredTerms = activeCategory === 'All'
    ? terms
    : terms.filter(t => t.category === activeCategory)

  const selectTerm = (term) => {
    setSelectedTerm(term)
    setAudioBlob(null)
    setError('')
    setResult(null)
    setPhase('record')
  }

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 16000,
        }
      })
      chunksRef.current = []

      // Pick best supported format — Whisper works well with webm/ogg/mp4
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')
        ? 'audio/ogg;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : ''

      const mr = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream)
      mr.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data) }
      mr.onstop = () => {
        // Stop mic immediately so no trailing audio leaks in
        stream.getTracks().forEach(t => t.stop())
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' })
        console.log('[DEBUG] Audio blob size:', blob.size, 'type:', blob.type)
        setAudioBlob(blob)
      }
      mr.start(250)
      mediaRecorderRef.current = mr
      setIsRecording(true)
      setError('')
    } catch {
      setError('Microphone access denied. Please allow microphone access.')
    }
  }

  const stopRecording = () => {
    mediaRecorderRef.current?.stop()
    setIsRecording(false)
  }

  const evaluate = async () => {
    if (!audioBlob || !selectedTerm) return
    setPhase('loading')
    setError('')

    try {
      const form = new FormData()
      const ext = audioBlob.type.includes('ogg') ? 'ogg' : audioBlob.type.includes('mp4') ? 'mp4' : 'webm'
      form.append('audio', audioBlob, `recording.${ext}`)
      form.append('term', selectedTerm.term)
      form.append('phonetic', selectedTerm.phonetic)

      const res = await fetch(`${API}/evaluate`, { method: 'POST', body: form })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setResult(data)
      setPhase('result')
    } catch (e) {
      setError(e.message)
      setPhase('record')
    }
  }

  const tryAgain = () => {
    setAudioBlob(null)
    setResult(null)
    setError('')
    setIsRecording(false)
    setPhase('record')
  }

  const backToSelect = () => {
    setSelectedTerm(null)
    setAudioBlob(null)
    setResult(null)
    setError('')
    setIsRecording(false)
    setPhase('select')
  }

  return (
    <div style={styles.root}>
      {/* Background glow */}
      <div style={styles.bgGlow1} />
      <div style={styles.bgGlow2} />

      <div style={styles.container}>
        {/* Header */}
        <header style={styles.header}>
          <div style={styles.logoTag}>SynthioLabs Demo · MedVoice</div>
          <h1 style={styles.h1}>
            Pharmaceutical<br />
            <em style={styles.h1em}>Pronunciation Trainer</em>
          </h1>
          <p style={styles.subtitle}>
            AI-powered voice evaluation for medical field reps.<br />
            Speak the drug name. Get instant feedback.
          </p>
        </header>

        {/* SELECT PHASE */}
        {phase === 'select' && (
          <div style={styles.card}>
            <div style={styles.sectionLabel}>Choose a drug name to practice</div>

            {/* Category filter */}
            <div style={styles.catRow}>
              {CATEGORIES.map(cat => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  style={{ ...styles.catBtn, ...(activeCategory === cat ? styles.catBtnActive : {}) }}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Terms grid */}
            <div style={styles.termsGrid}>
              {filteredTerms.map(t => (
                <button key={t.term} onClick={() => selectTerm(t)} style={styles.termBtn}>
                  <span style={styles.termName}>{t.term}</span>
                  <span style={styles.termCat}>{t.category}</span>
                </button>
              ))}
            </div>

            {error && <div style={styles.errorBox}>{error}</div>}
          </div>
        )}

        {/* RECORD PHASE */}
        {phase === 'record' && selectedTerm && (
          <div style={styles.card}>
            <button onClick={backToSelect} style={styles.backBtn}>← Back to terms</button>

            <div style={styles.bigTermRow}>
              <div style={styles.sectionLabel}>Now pronounce</div>
              <div style={styles.bigTerm}>{selectedTerm.term}</div>
              <div style={styles.phonetic}>/ {selectedTerm.phonetic} /</div>
              <div style={styles.categoryPill}>{selectedTerm.category}</div>
            </div>

            {/* Record area */}
            <div style={{ ...styles.recordArea, ...(isRecording ? styles.recordAreaActive : {}) }}>
              <button
                onClick={isRecording ? stopRecording : startRecording}
                style={{ ...styles.recordBtn, ...(isRecording ? styles.recordBtnActive : {}) }}
              >
                {isRecording ? <Square size={28} color="#ef4444" /> : <Mic size={28} color="#00d4ff" />}
              </button>

              {isRecording && (
                <div style={styles.waveform}>
                  {[...Array(7)].map((_, i) => (
                    <div key={i} style={{ ...styles.waveBar, animationDelay: `${i * 0.1}s` }} />
                  ))}
                </div>
              )}

              <div style={{ ...styles.recordLabel, ...(isRecording ? styles.recordLabelActive : {}) }}>
                {isRecording
                  ? 'Recording... click to stop'
                  : audioBlob
                  ? '✓ Recording saved'
                  : 'Click the mic to start recording'}
              </div>
            </div>

            {error && <div style={styles.errorBox}>{error}</div>}

            <button
              onClick={evaluate}
              disabled={!audioBlob || isRecording}
              style={{ ...styles.evalBtn, ...(!audioBlob || isRecording ? styles.evalBtnDisabled : {}) }}
            >
              Evaluate Pronunciation <ChevronRight size={18} style={{ marginLeft: 4 }} />
            </button>
          </div>
        )}

        {/* LOADING PHASE */}
        {phase === 'loading' && (
          <div style={{ ...styles.card, textAlign: 'center', padding: '64px 32px' }}>
            <Loader2 size={40} color="var(--accent)" style={styles.spinner} />
            <div style={{ marginTop: 20, color: 'var(--muted)', fontFamily: 'var(--font-mono)', fontSize: 13, letterSpacing: 2 }}>
              ANALYZING PRONUNCIATION...
            </div>
          </div>
        )}

        {/* RESULT PHASE */}
        {phase === 'result' && result && (
          <div style={styles.card}>
            <div style={styles.sectionLabel}>Evaluation Result — {selectedTerm?.term}</div>

            {/* Score row */}
            <div style={styles.scoreRow}>
              <ScoreCircle score={result.score} />
              <div>
                <VerdictBadge verdict={result.verdict} />
                <div style={{ color: 'var(--muted)', fontSize: 14, marginTop: 6 }}>
                  {selectedTerm?.category}
                </div>
              </div>
            </div>

            {/* Comparison */}
            <div style={styles.compRow}>
              <div style={{ ...styles.compBox, borderColor: '#f59e0b22' }}>
                <div style={styles.compLabel}>You said</div>
                <div style={{ ...styles.compVal, color: 'var(--yellow)' }}>{result.spoken || '—'}</div>
              </div>
              <div style={{ ...styles.compBox, borderColor: '#10b98122' }}>
                <div style={styles.compLabel}>Correct</div>
                <div style={{ ...styles.compVal, color: 'var(--green)' }}>{result.correct}</div>
              </div>
            </div>

            {/* Syllable breakdown */}
            <div style={styles.sectionLabel}>Syllable Breakdown</div>
            <div style={styles.syllables}>{result.syllable_breakdown}</div>

            {/* Feedback */}
            <div style={styles.sectionLabel}>Feedback</div>
            <div style={styles.feedbackBox}>{result.feedback}</div>

            <div style={styles.tipBox}>
              <strong style={{ color: 'var(--text)' }}>💡 Tip: </strong>
              {result.tip}
            </div>

            {/* Actions */}
            <div style={styles.actionRow}>
              <button onClick={tryAgain} style={styles.tryAgainBtn}>
                <RotateCcw size={15} style={{ marginRight: 6 }} /> Try Again
              </button>
              <button onClick={backToSelect} style={styles.backBtn2}>
                ← Different Term
              </button>
            </div>
          </div>
        )}

        <footer style={styles.footer}>
          <p>Built for SynthioLabs · Groq Whisper large-v3-turbo + Llama 3.3 70B</p>
        </footer>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes wave {
          0%, 100% { height: 6px; }
          50% { height: 28px; }
        }
        @keyframes pulseRing {
          0% { transform: scale(1); opacity: 0.5; }
          100% { transform: scale(1.5); opacity: 0; }
        }
      `}</style>
    </div>
  )
}

function ScoreCircle({ score }) {
  const color = score >= 80 ? '#10b981' : score >= 55 ? '#f59e0b' : '#ef4444'
  return (
    <div style={{ ...styles.scoreCircle, borderColor: color, boxShadow: `0 0 28px ${color}30` }}>
      <div style={{ ...styles.scoreNum, color }}>{score}</div>
      <div style={styles.scoreSmall}>/ 100</div>
    </div>
  )
}

function VerdictBadge({ verdict }) {
  const map = {
    'Excellent': { bg: '#10b98115', color: '#10b981', border: '#10b98130' },
    'Good':      { bg: '#10b98110', color: '#10b981', border: '#10b98120' },
    'Needs Work':{ bg: '#f59e0b10', color: '#f59e0b', border: '#f59e0b20' },
    'Incorrect': { bg: '#ef444410', color: '#ef4444', border: '#ef444420' },
  }
  const s = map[verdict] || map['Incorrect']
  return (
    <div style={{ display: 'inline-block', padding: '5px 16px', borderRadius: 20, fontSize: 13, fontWeight: 600, background: s.bg, color: s.color, border: `1px solid ${s.border}`, letterSpacing: 0.5 }}>
      {verdict}
    </div>
  )
}

const styles = {
  root: { minHeight: '100vh', position: 'relative', overflow: 'hidden' },
  bgGlow1: { position: 'fixed', top: '-30%', left: '-10%', width: '60%', height: '60%', background: 'radial-gradient(ellipse, rgba(0,212,255,0.04) 0%, transparent 70%)', pointerEvents: 'none' },
  bgGlow2: { position: 'fixed', bottom: '-30%', right: '-10%', width: '60%', height: '60%', background: 'radial-gradient(ellipse, rgba(124,58,237,0.04) 0%, transparent 70%)', pointerEvents: 'none' },
  container: { maxWidth: 860, margin: '0 auto', padding: '40px 20px', position: 'relative', zIndex: 1 },

  header: { textAlign: 'center', marginBottom: 48 },
  logoTag: { fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: 4, color: 'var(--accent)', textTransform: 'uppercase', marginBottom: 20, opacity: 0.8 },
  h1: { fontFamily: 'var(--font-display)', fontSize: 'clamp(32px,6vw,52px)', lineHeight: 1.1, marginBottom: 16 },
  h1em: { fontStyle: 'italic', color: 'var(--accent)' },
  subtitle: { color: 'var(--muted)', fontSize: 15, fontWeight: 300, lineHeight: 1.7 },

  card: { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: '32px', marginBottom: 24, position: 'relative' },
  sectionLabel: { fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 3, color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 16 },

  catRow: { display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  catBtn: { padding: '6px 16px', borderRadius: 20, border: '1px solid var(--border)', background: 'transparent', color: 'var(--muted)', fontSize: 13, transition: 'all 0.2s' },
  catBtnActive: { borderColor: 'var(--accent)', color: 'var(--accent)', background: 'rgba(0,212,255,0.06)' },

  termsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 },
  termBtn: { padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface2)', color: 'var(--text)', textAlign: 'left', transition: 'all 0.2s', display: 'flex', flexDirection: 'column', gap: 4 },
  termName: { fontSize: 14, fontWeight: 600 },
  termCat: { fontSize: 11, color: 'var(--muted)' },

  backBtn: { background: 'transparent', border: 'none', color: 'var(--muted)', fontSize: 13, marginBottom: 24, padding: 0, fontFamily: 'var(--font-mono)', letterSpacing: 1 },

  bigTermRow: { marginBottom: 32 },
  bigTerm: { fontFamily: 'var(--font-display)', fontSize: 'clamp(28px,5vw,44px)', marginBottom: 8 },
  phonetic: { fontFamily: 'var(--font-mono)', fontSize: 16, color: 'var(--accent)', letterSpacing: 1, marginBottom: 10 },
  categoryPill: { display: 'inline-block', padding: '4px 12px', borderRadius: 20, background: 'rgba(0,212,255,0.08)', border: '1px solid rgba(0,212,255,0.2)', color: 'var(--accent)', fontSize: 12 },

  recordArea: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, padding: '40px 24px', border: '1px dashed var(--border)', borderRadius: 16, background: 'var(--surface2)', marginBottom: 24, transition: 'all 0.3s' },
  recordAreaActive: { borderColor: '#ef4444', background: 'rgba(239,68,68,0.04)', boxShadow: '0 0 32px rgba(239,68,68,0.06)' },

  recordBtn: { width: 80, height: 80, borderRadius: '50%', border: '2px solid var(--accent)', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' },
  recordBtnActive: { borderColor: '#ef4444' },

  waveform: { display: 'flex', alignItems: 'center', gap: 3, height: 36 },
  waveBar: { width: 3, background: '#ef4444', borderRadius: 2, animation: 'wave 0.7s ease-in-out infinite', minHeight: 4 },

  recordLabel: { fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--muted)', letterSpacing: 2, textTransform: 'uppercase' },
  recordLabelActive: { color: '#ef4444' },

  evalBtn: { width: '100%', padding: '14px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg, #00d4ff, #7c3aed)', color: 'white', fontSize: 15, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' },
  evalBtnDisabled: { opacity: 0.35, cursor: 'not-allowed' },

  spinner: { animation: 'spin 1s linear infinite' },

  scoreRow: { display: 'flex', alignItems: 'center', gap: 24, marginBottom: 28 },
  scoreCircle: { width: 96, height: 96, borderRadius: '50%', border: '3px solid', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  scoreNum: { fontFamily: 'var(--font-display)', fontSize: 34, lineHeight: 1 },
  scoreSmall: { fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--muted)', letterSpacing: 1 },

  compRow: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 24 },
  compBox: { padding: '16px', borderRadius: 10, border: '1px solid', background: 'var(--surface2)' },
  compLabel: { fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--muted)', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 8 },
  compVal: { fontSize: 18, fontWeight: 600 },

  syllables: { fontFamily: 'var(--font-mono)', fontSize: 18, color: 'var(--accent)', letterSpacing: 3, textAlign: 'center', padding: '16px 20px', background: 'var(--surface2)', borderRadius: 10, border: '1px solid var(--border)', marginBottom: 24 },

  feedbackBox: { padding: '18px 20px', borderRadius: 10, borderLeft: '3px solid var(--accent)', background: 'rgba(0,212,255,0.04)', fontSize: 15, lineHeight: 1.7, marginBottom: 14 },
  tipBox: { padding: '14px 20px', borderRadius: 10, borderLeft: '3px solid #7c3aed', background: 'rgba(124,58,237,0.04)', fontSize: 14, color: 'var(--muted)', lineHeight: 1.7, marginBottom: 28 },

  actionRow: { display: 'flex', gap: 12 },
  tryAgainBtn: { flex: 1, padding: '12px', borderRadius: 10, border: '1px solid var(--accent)', background: 'rgba(0,212,255,0.06)', color: 'var(--accent)', fontSize: 14, fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  backBtn2: { flex: 1, padding: '12px', borderRadius: 10, border: '1px solid var(--border)', background: 'transparent', color: 'var(--muted)', fontSize: 14 },

  errorBox: { padding: '12px 16px', borderRadius: 10, border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.05)', color: '#ef4444', fontSize: 13, marginTop: 16 },

  footer: { textAlign: 'center', marginTop: 40, paddingTop: 20, borderTop: '1px solid var(--border)' },
}