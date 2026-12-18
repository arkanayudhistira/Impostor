import { useState } from 'react'
import { useGame } from '../context/GameContext'

const MODES = [
  {
    id: 'normal',
    label: 'Normal',
    icon: '🎭',
    desc: 'Impostor sees "You are the Impostor"',
  },
  {
    id: 'misled',
    label: 'Misled',
    icon: '🌀',
    desc: 'Impostor gets a similar-but-wrong word',
  },
  {
    id: 'guess',
    label: 'Guess the Answer',
    icon: '❓',
    desc: 'Players answer a question; impostor only knows the category',
  },
]

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Fallback below for non-HTTPS contexts
    }
  }
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  document.body.removeChild(textarea)
  return ok
}

export default function LobbyScreen() {
  const { room, playerId, isHost, send, leaveRoom } = useGame()
  const [copied, setCopied] = useState(false)
  const [linkCopied, setLinkCopied] = useState(false)

  const connectedPlayers = room?.players?.filter((p) => p.connected) ?? []
  const maxImpostors = Math.floor((connectedPlayers.length - 1) / 2)
  const canStart = isHost && connectedPlayers.length >= 3
  const inviteUrl = room?.code ? `${window.location.origin}/?room=${room.code}` : ''

  const copyCode = async () => {
    if (!room?.code) return
    await copyText(room.code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const copyInviteLink = async () => {
    if (!inviteUrl) return
    await copyText(inviteUrl)
    setLinkCopied(true)
    setTimeout(() => setLinkCopied(false), 2000)
  }

  return (
    <div className="min-h-screen bg-slate-950 p-4 max-w-md mx-auto flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between pt-4 pb-4">
        <button onClick={leaveRoom} className="text-slate-400 hover:text-white text-sm transition-colors">
          ← Leave
        </button>
        <h1 className="text-white font-bold">Lobby</h1>
        <div className="w-12" />
      </div>

      {/* Room code & invite link */}
      <div className="bg-slate-900 rounded-2xl p-5 mb-3 text-center">
        <p className="text-slate-400 text-xs mb-2 uppercase tracking-wider">Share this code</p>
        <button type="button" onClick={copyCode} className="group w-full">
          <div className="font-mono text-5xl font-black text-white tracking-widest group-hover:text-violet-400 transition-colors">
            {room?.code}
          </div>
          <p className="text-slate-500 text-xs mt-2">{copied ? '✓ Code copied!' : 'Tap code to copy'}</p>
        </button>

        <button
          type="button"
          onClick={copyInviteLink}
          className="mt-4 w-full bg-slate-800 hover:bg-slate-700 active:bg-slate-750 border border-slate-700 text-violet-300 font-semibold py-2.5 px-4 rounded-xl text-sm transition-colors"
        >
          {linkCopied ? '✓ Invite link copied!' : '🔗 Copy Invite Link'}
        </button>
      </div>

      {/* Players */}
      <div className="bg-slate-900 rounded-2xl p-4 mb-3">
        <h2 className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-3">
          Players ({connectedPlayers.length} connected)
        </h2>
        <div className="space-y-2">
          {room?.players?.map((p) => (
            <div key={p.player_id} className="flex items-center gap-3">
              <div
                className={`w-2 h-2 rounded-full flex-shrink-0 ${
                  p.connected ? 'bg-emerald-500' : 'bg-slate-600'
                }`}
              />
              <span className={`font-medium ${p.connected ? 'text-white' : 'text-slate-500'}`}>
                {p.name}
              </span>
              {p.player_id === room.host_id && (
                <span className="ml-auto text-xs bg-violet-900/60 text-violet-300 px-2 py-0.5 rounded-full">
                  Host
                </span>
              )}
              {p.player_id === playerId && p.player_id !== room.host_id && (
                <span className="ml-auto text-xs text-slate-500">You</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Settings */}
      {isHost ? (
        <div className="bg-slate-900 rounded-2xl p-4 mb-4 space-y-4">
          <h2 className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Settings</h2>

          {/* Mode selector */}
          <div className="space-y-2">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => send('set_mode', { mode: m.id })}
                className={`w-full text-left rounded-xl p-3 border-2 transition-colors ${
                  room?.mode === m.id
                    ? 'border-violet-500 bg-violet-950/50'
                    : 'border-slate-700 bg-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span>{m.icon}</span>
                  <span className="text-white font-semibold text-sm">{m.label}</span>
                  {room?.mode === m.id && (
                    <span className="ml-auto text-violet-400 text-xs font-bold">✓ Selected</span>
                  )}
                </div>
                <p className="text-slate-400 text-xs mt-0.5 ml-6">{m.desc}</p>
              </button>
            ))}
          </div>

          {/* Impostor count */}
          <div>
            <p className="text-slate-400 text-sm mb-2">
              Impostors: <span className="text-white font-bold">{room?.impostor_count}</span>
            </p>
            <div className="flex gap-2">
              {Array.from({ length: maxImpostors }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => send('set_impostor_count', { count: n })}
                  className={`w-10 h-10 rounded-lg font-bold text-sm transition-colors ${
                    room?.impostor_count === n
                      ? 'bg-violet-600 text-white'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 rounded-2xl p-4 mb-4 text-center">
          <p className="text-slate-400 text-sm">
            Mode:{' '}
            <span className="text-white font-semibold capitalize">
              {MODES.find((m) => m.id === room?.mode)?.label ?? room?.mode}
            </span>
            &ensp;·&ensp;Impostors:{' '}
            <span className="text-white font-semibold">{room?.impostor_count}</span>
          </p>
          <p className="text-slate-500 text-xs mt-2">Waiting for the host to start the game…</p>
        </div>
      )}

      <div className="flex-1" />

      {/* Start game button */}
      {isHost && (
        <button
          type="button"
          onClick={() => send('start_game')}
          disabled={!canStart}
          className="w-full bg-violet-600 hover:bg-violet-500 active:bg-violet-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-black py-4 rounded-2xl text-lg transition-colors"
        >
          {canStart
            ? 'Start Game 🚀'
            : `Need ${Math.max(0, 3 - connectedPlayers.length)} more player${3 - connectedPlayers.length !== 1 ? 's' : ''}`}
        </button>
      )}
    </div>
  )
}
