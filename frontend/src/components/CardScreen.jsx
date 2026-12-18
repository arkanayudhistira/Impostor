import { useState } from 'react'
import { useGame } from '../context/GameContext'

export default function CardScreen() {
  const { roleCard, room, send } = useGame()
  const [revealed, setRevealed] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const isImpostor = roleCard?.role === 'impostor'
  const isMisled = roleCard?.mode === 'misled'
  const isGuessMode = roleCard?.mode === 'guess'

  // True impostor in normal mode sees no word — just "You are the Impostor"
  const isBlindImpostor = isImpostor && roleCard?.mode === 'normal'

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 max-w-md mx-auto">
      <p className="text-slate-400 text-sm mb-6">
        Category:{' '}
        <span className="text-white font-semibold">{roleCard?.category ?? room?.category}</span>
      </p>

      {!revealed ? (
        <>
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="w-full max-w-xs aspect-square bg-slate-800 border-2 border-slate-700 hover:border-violet-500 active:scale-95 rounded-3xl flex flex-col items-center justify-center gap-3 transition-all"
          >
            <div className="text-6xl">🃏</div>
            <p className="text-white font-bold text-xl">Tap to Reveal</p>
          </button>
          <p className="text-slate-600 text-xs mt-4 text-center">
            Make sure no one else can see your screen
          </p>
        </>
      ) : (
        <>
          {/* Role card */}
          <div
            className={`w-full max-w-xs rounded-3xl p-8 flex flex-col items-center gap-4 ${
              isMisled
                ? 'bg-slate-800 border-2 border-slate-600'
                : isImpostor
                ? 'bg-red-950 border-2 border-red-600'
                : 'bg-blue-950 border-2 border-blue-600'
            }`}
          >
            <div className="text-5xl">{isMisled ? '🃏' : isImpostor ? '🔪' : '👤'}</div>

            {!isMisled && (
              <p
                className={`text-lg font-black text-center ${
                  isImpostor ? 'text-red-400' : 'text-blue-400'
                }`}
              >
                {isImpostor ? 'You Are the Impostor' : 'Regular Player'}
              </p>
            )}

            <div
              className={`w-full rounded-2xl p-4 text-center ${
                isMisled
                  ? 'bg-slate-700/50'
                  : isImpostor
                  ? 'bg-red-900/40'
                  : 'bg-blue-900/40'
              }`}
            >
              {isBlindImpostor ? (
                <p className="text-slate-300 text-sm leading-relaxed">
                  Blend in. Listen carefully to others' clues to figure out the word.
                </p>
              ) : isGuessMode && isImpostor ? (
                <p className="text-slate-300 text-sm leading-relaxed">
                  Blend in. You only know the category — listen carefully to others&apos; answers to figure out the question.
                </p>
              ) : (
                <>
                  <p className="text-slate-400 text-xs mb-1">
                    {isGuessMode ? 'Your Question' : 'Your Word'}
                  </p>
                  <p className="text-white font-bold text-xl leading-snug">{roleCard?.word}</p>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => { send('card_viewed'); setSubmitted(true) }}
            className="mt-8 w-full max-w-xs bg-violet-600 hover:bg-violet-500 active:bg-violet-700 text-white font-bold py-4 rounded-2xl text-lg transition-colors"
          >
            Got it!
          </button>
        </>
      )}

      {/* Waiting overlay — shown after this player confirms */}
      {submitted && (() => {
        const connected = room?.players?.filter((p) => p.connected) ?? []
        const viewed = connected.filter((p) => p.card_viewed).length
        const total = connected.length
        return (
          <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 z-50">
            <div className="text-5xl mb-4 animate-spin" style={{ animationDuration: '2s' }}>⏳</div>
            <h2 className="text-white font-black text-2xl mb-1">Waiting…</h2>
            <p className="text-slate-400 text-sm mb-6">
              {viewed}/{total} players ready
            </p>
            <div className="w-full max-w-xs space-y-2">
              {connected.map((p) => (
                <div key={p.player_id} className="flex items-center gap-3 bg-slate-900 rounded-xl px-4 py-2.5">
                  <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${p.card_viewed ? 'bg-emerald-500' : 'bg-slate-600 animate-pulse'}`} />
                  <span className={`text-sm font-medium ${p.card_viewed ? 'text-white' : 'text-slate-500'}`}>{p.name}</span>
                  <span className="ml-auto text-xs">{p.card_viewed ? '✓' : '…'}</span>
                </div>
              ))}
            </div>
          </div>
        )
      })()}
    </div>
  )
}