import { useState } from 'react'
import { useGame } from '../context/GameContext'

export default function CategoryScreen() {
  const { room, playerId, send } = useGame()
  const [category, setCategory] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const giverId = room?.category_giver_id
  const giverName = room?.players?.find((p) => p.player_id === giverId)?.name ?? '…'
  const isGiver = playerId === giverId

  const handleSubmit = (e) => {
    e.preventDefault()
    const trimmed = category.trim()
    if (!trimmed) return
    send('set_category', { category: trimmed })
    setSubmitted(true)
  }

  if (!isGiver) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="text-5xl mb-4">⏳</div>
        <h1 className="text-2xl font-black text-white mb-2">Waiting…</h1>
        <p className="text-slate-400">
          <span className="text-violet-400 font-semibold">{giverName}</span> is picking a category
        </p>
        <div className="mt-8 flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-2.5 h-2.5 rounded-full bg-violet-500 animate-bounce"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 max-w-md mx-auto">
      {submitted ? (
        <div className="text-center">
          <div className="text-5xl mb-4">✨</div>
          <h1 className="text-2xl font-black text-white mb-2">Generating…</h1>
          <p className="text-slate-400 text-sm">AI is creating the secret word</p>
          <div className="mt-6 flex gap-1.5 justify-center">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-2.5 h-2.5 rounded-full bg-violet-500 animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="text-5xl mb-4">🎯</div>
          <h1 className="text-2xl font-black text-white mb-1">Your Turn!</h1>
          <p className="text-slate-400 text-center text-sm mb-8">
            Pick a category. Everyone will see it, but only you know what word the AI picks.
          </p>

          <form onSubmit={handleSubmit} className="w-full space-y-4">
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g. Food, Animals, Sports…"
              maxLength={30}
              autoFocus
              autoComplete="off"
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-4 text-white placeholder:text-slate-500 text-lg focus:outline-none focus:ring-2 focus:ring-violet-500 text-center"
            />
            <button
              type="submit"
              disabled={!category.trim()}
              className="w-full bg-violet-600 hover:bg-violet-500 active:bg-violet-700 disabled:opacity-40 text-white font-bold py-4 rounded-xl text-lg transition-colors"
            >
              Confirm Category
            </button>
          </form>
        </>
      )}
    </div>
  )
}
