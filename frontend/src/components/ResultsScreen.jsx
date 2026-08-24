import { useGame } from '../context/GameContext'

export default function ResultsScreen() {
  const { room, gameOver, isHost, send } = useGame()

  if (!gameOver) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <p className="text-slate-400">Loading results…</p>
      </div>
    )
  }

  const {
    winner,
    eliminated_name,
    impostor_names,
    impostors_caught,
    is_draw,
    secret_word,
    mode,
  } = gameOver

  const playersWin = winner === 'players'
  const label = mode === 'guess' ? 'The Question' : 'The Secret Word'

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col p-4 max-w-md mx-auto pb-8">
      {/* Result banner */}
      <div
        className={`rounded-3xl p-8 text-center mt-4 mb-4 ${
          playersWin
            ? 'bg-emerald-950 border-2 border-emerald-500'
            : 'bg-red-950 border-2 border-red-500'
        }`}
      >
        <div className="text-6xl mb-3">{playersWin ? '🎉' : '🔪'}</div>
        <h1
          className={`text-3xl font-black ${
            playersWin ? 'text-emerald-400' : 'text-red-400'
          }`}
        >
          {playersWin ? 'Players Win!' : 'Impostor Wins!'}
        </h1>
        <p className="text-slate-300 mt-2 text-sm">
          {playersWin
            ? `${eliminated_name} was correctly voted out!`
            : is_draw
            ? 'The vote ended in a draw — impostor wins!'
            : eliminated_name
            ? `${eliminated_name} was voted out — but they were innocent!`
            : 'The impostor survived the vote!'}
        </p>
      </div>

      {/* Secret word / question */}
      <div className="bg-slate-900 rounded-2xl p-4 mb-3">
        <p className="text-slate-400 text-xs uppercase tracking-wider mb-1">{label}</p>
        <p className="text-white font-bold text-lg leading-snug">{secret_word}</p>
      </div>

      {/* Impostor reveal */}
      <div className="bg-slate-900 rounded-2xl p-4 mb-3">
        <p className="text-slate-400 text-xs uppercase tracking-wider mb-2">
          {impostor_names.length > 1 ? 'The Impostors' : 'The Impostor'}
        </p>
        <div className="space-y-2">
          {impostor_names.map((name) => (
            <div key={name} className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-red-800 text-white flex items-center justify-center font-bold text-sm flex-shrink-0">
                {name[0].toUpperCase()}
              </div>
              <span className="text-white font-semibold">{name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Vote breakdown */}
      <div className="bg-slate-900 rounded-2xl p-4 mb-4">
        <p className="text-slate-400 text-xs uppercase tracking-wider mb-2">Vote Breakdown</p>
        <div className="space-y-1.5">
          {room?.players
            ?.filter((p) => p.vote_target)
            .map((p) => {
              const target = room.players.find((t) => t.player_id === p.vote_target)
              return (
                <div key={p.player_id} className="flex items-center gap-2 text-sm">
                  <span className="text-slate-300">{p.name}</span>
                  <span className="text-slate-600">→</span>
                  <span className="text-white font-medium">{target?.name ?? '?'}</span>
                </div>
              )
            })}
        </div>
      </div>

      {/* Play again */}
      {isHost ? (
        <button
          type="button"
          onClick={() => send('play_again')}
          className="w-full bg-violet-600 hover:bg-violet-500 active:bg-violet-700 text-white font-black py-4 rounded-2xl text-lg transition-colors"
        >
          🔄 Play Again
        </button>
      ) : (
        <p className="text-center text-slate-500 text-sm mt-2">
          Waiting for the host to start the next round…
        </p>
      )}
    </div>
  )
}
