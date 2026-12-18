import { useState, useEffect } from 'react'
import { useGame } from '../context/GameContext'

export default function HomeScreen() {
  const {
    createRoom,
    joinRoom,
    inviteCode,
    joiningInvite,
    error: contextError,
    setError: setContextError,
  } = useGame()
  const [tab, setTab] = useState(() => (inviteCode ? 'join' : 'create'))
  const [name, setName] = useState(() => localStorage.getItem('playerName') ?? '')
  const [code, setCode] = useState(() => inviteCode || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (inviteCode) {
      setTab('join')
      setCode(inviteCode)
    }
  }, [inviteCode])

  const displayError = error || contextError

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setContextError('')
    setLoading(true)
    try {
      if (tab === 'create') {
        await createRoom(name.trim())
      } else {
        await joinRoom(code.trim().toUpperCase(), name.trim())
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (joiningInvite) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="text-5xl mb-4 animate-bounce">🕵️</div>
        <h1 className="text-2xl font-black text-white mb-2">Joining Room…</h1>
        <p className="text-slate-400 text-sm">
          Connecting to <span className="font-mono font-bold text-violet-400">{inviteCode}</span>
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6">
      {/* Logo */}
      <div className="mb-10 text-center">
        <div className="text-6xl mb-3">🕵️</div>
        <h1 className="text-4xl font-black text-white tracking-tight">IMPOSTOR</h1>
        <p className="text-slate-400 mt-1 text-sm">The word deduction party game</p>
      </div>

      {/* Card */}
      <div className="w-full max-w-sm bg-slate-900 rounded-2xl p-6 shadow-2xl">
        {/* Invite notice */}
        {inviteCode && (
          <div className="bg-violet-950/60 border border-violet-700 rounded-xl px-3 py-2.5 mb-4 text-center">
            <p className="text-violet-200 text-xs">
              You&apos;re invited to room{' '}
              <span className="font-mono font-bold text-white">{inviteCode}</span>
            </p>
          </div>
        )}

        {/* Tabs */}
        <div className="flex rounded-xl bg-slate-800 p-1 mb-6">
          {['create', 'join'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => { setTab(t); setError(''); setContextError('') }}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors ${
                tab === t ? 'bg-violet-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              {t === 'create' ? 'Create Room' : 'Join Room'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-slate-400 text-sm mb-1">Your Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              maxLength={20}
              autoFocus={!!inviteCode}
              autoComplete="off"
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
              required
            />
          </div>

          {tab === 'join' && (
            <div>
              <label className="block text-slate-400 text-sm mb-1">Room Code</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="XXXXXX"
                maxLength={6}
                autoComplete="off"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder:text-slate-500 tracking-widest text-center font-mono text-xl uppercase focus:outline-none focus:ring-2 focus:ring-violet-500"
                required
              />
            </div>
          )}

          {displayError && (
            <p className="text-red-400 text-sm text-center bg-red-950 rounded-lg px-3 py-2">{displayError}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-violet-600 hover:bg-violet-500 active:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-xl transition-colors text-base"
          >
            {loading ? 'Loading…' : tab === 'create' ? 'Create Room' : 'Join Room'}
          </button>
        </form>
      </div>
    </div>
  )
}
