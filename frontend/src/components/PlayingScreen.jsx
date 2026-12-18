import { useGame } from '../context/GameContext'

export default function PlayingScreen() {
  const { room, playerId, roleCard, send } = useGame()

  const myPlayer = room?.players?.find((p) => p.player_id === playerId)
  const hasReady = myPlayer?.ready_to_vote ?? false
  const connected = room?.players?.filter((p) => p.connected) ?? []
  const readyCount = connected.filter((p) => p.ready_to_vote).length
  const total = connected.length
  const threshold = Math.floor(total / 2) + 1

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col p-4 max-w-md mx-auto">
      {/* Header */}
      <div className="pt-6 pb-4 text-center">
        <p className="text-slate-400 text-xs uppercase tracking-wider mb-1">Category</p>
        <p className="text-white font-black text-2xl">{room?.category}</p>
      </div>

      {/* Question — shown only to regular players during discussion in guess mode */}
      {room?.mode === 'guess' && roleCard?.role !== 'impostor' && roleCard?.word && (
        <div className="bg-indigo-950 border-2 border-indigo-600 rounded-2xl p-4 mb-4 text-center">
          <p className="text-indigo-400 text-xs uppercase tracking-wider mb-1">The Question</p>
          <p className="text-white font-semibold text-base leading-snug">{roleCard.word}</p>
        </div>
      )}

      {/* Instruction */}
      <div className="bg-slate-900 rounded-2xl p-4 mb-4 text-center">
        <p className="text-white font-semibold">🎙️ Give clues verbally</p>
        <p className="text-slate-400 text-sm mt-1">
          Discuss who you think the impostor is, then vote when ready
        </p>
      </div>

      {/* Ready status */}
      <div className="bg-slate-900 rounded-2xl p-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-slate-400 text-sm">Ready to vote</p>
          <p className="text-white font-bold text-sm">
            {readyCount}/{total}
            <span className="text-slate-500 font-normal"> (need {threshold})</span>
          </p>
        </div>
        {/* Progress dots */}
        <div className="flex gap-1.5">
          {connected.map((p, i) => (
            <div
              key={p.player_id}
              title={p.name}
              className={`h-2 flex-1 rounded-full transition-colors ${
                p.ready_to_vote ? 'bg-violet-500' : 'bg-slate-700'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Player list */}
      <div className="bg-slate-900 rounded-2xl p-4 mb-4 space-y-2">
        {room?.players?.map((p) => (
          <div key={p.player_id} className="flex items-center gap-3">
            <div
              className={`w-2 h-2 rounded-full flex-shrink-0 ${
                p.connected ? 'bg-emerald-500' : 'bg-slate-600'
              }`}
            />
            <span className={`text-sm ${p.connected ? 'text-white' : 'text-slate-500'}`}>
              {p.name}
            </span>
            {p.ready_to_vote && (
              <span className="ml-auto text-xs text-violet-400 font-semibold">Ready ✓</span>
            )}
          </div>
        ))}
      </div>

      <div className="flex-1" />

      {/* Ready to vote CTA */}
      <button
        type="button"
        onClick={() => send('ready_to_vote')}
        disabled={hasReady}
        className={`w-full py-5 rounded-2xl font-black text-xl transition-colors ${
          hasReady
            ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
            : 'bg-violet-600 hover:bg-violet-500 active:bg-violet-700 text-white'
        }`}
      >
        {hasReady ? `Waiting… (${readyCount}/${total} ready)` : '🗳️ Ready to Vote'}
      </button>
      <p className="text-center text-slate-600 text-xs mt-2 pb-4">
        Voting starts when {threshold} or more players are ready
      </p>
    </div>
  )
}
