import { useGame } from '../context/GameContext'

export default function VotingScreen() {
  const { room, playerId, send } = useGame()

  const myPlayer = room?.players?.find((p) => p.player_id === playerId)
  const hasVoted = !!myPlayer?.vote_target
  const connected = room?.players?.filter((p) => p.connected) ?? []
  const votedCount = connected.filter((p) => p.vote_target).length

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col p-4 max-w-md mx-auto pb-8">
      {/* Header */}
      <div className="pt-6 pb-4 text-center">
        <div className="text-4xl mb-2">🗳️</div>
        <h1 className="text-white font-black text-2xl">Vote!</h1>
        <p className="text-slate-400 text-sm mt-1">Who is the impostor?</p>
        <p className="text-slate-500 text-xs mt-1">
          {votedCount}/{connected.length} voted
        </p>
      </div>

      {/* Player grid */}
      <div className="grid grid-cols-2 gap-3">
        {room?.players?.map((player) => {
          const isMyVote = myPlayer?.vote_target === player.player_id
          const votersForThis = room.players.filter((p) => p.vote_target === player.player_id)
          const isMe = player.player_id === playerId
          const disabled = hasVoted || !player.connected

          return (
            <button
              key={player.player_id}
              type="button"
              onClick={() => !disabled && send('cast_vote', { target_id: player.player_id })}
              disabled={disabled}
              className={`rounded-2xl p-4 text-left transition-all ${
                isMyVote
                  ? 'bg-red-900/80 border-2 border-red-500'
                  : disabled
                  ? 'bg-slate-800/60 border-2 border-slate-700/60 opacity-50'
                  : 'bg-slate-800 border-2 border-slate-700 hover:border-slate-500 active:scale-95'
              }`}
            >
              {/* Avatar */}
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-black mb-2 ${
                  isMyVote ? 'bg-red-600 text-white' : 'bg-slate-700 text-slate-200'
                }`}
              >
                {player.name[0].toUpperCase()}
              </div>

              <p className="text-white font-semibold text-sm truncate">{player.name}</p>
              {isMe && <p className="text-slate-500 text-xs">You</p>}
              {!player.connected && <p className="text-slate-600 text-xs">Disconnected</p>}

              {/* Among Us style vote badges */}
              {votersForThis.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {votersForThis.map((voter) => (
                    <div
                      key={voter.player_id}
                      title={`${voter.name} voted here`}
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                        voter.player_id === playerId
                          ? 'bg-red-500 text-white ring-1 ring-red-300'
                          : 'bg-slate-600 text-slate-200'
                      }`}
                    >
                      {voter.name[0].toUpperCase()}
                    </div>
                  ))}
                </div>
              )}
            </button>
          )
        })}
      </div>

      {hasVoted && (
        <p className="text-center text-slate-500 text-sm mt-6">
          Vote cast — waiting for others…
        </p>
      )}
    </div>
  )
}
