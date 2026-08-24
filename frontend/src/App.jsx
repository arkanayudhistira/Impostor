import { useGame } from './context/GameContext'
import HomeScreen from './components/HomeScreen'
import LobbyScreen from './components/LobbyScreen'
import CategoryScreen from './components/CategoryScreen'
import CardScreen from './components/CardScreen'
import PlayingScreen from './components/PlayingScreen'
import VotingScreen from './components/VotingScreen'
import ResultsScreen from './components/ResultsScreen'

const SCREENS = {
  lobby: LobbyScreen,
  category_input: CategoryScreen,
  card_viewing: CardScreen,
  playing: PlayingScreen,
  voting: VotingScreen,
  results: ResultsScreen,
}

export default function App() {
  const { room, playerId, error, setError } = useGame()

  // No session yet → show home
  if (!playerId || !room) return <HomeScreen />

  const Screen = SCREENS[room.phase] ?? HomeScreen

  return (
    <>
      {/* Global error toast */}
      {error && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-red-600 text-white text-sm px-4 py-3 flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError('')}
            className="ml-4 underline text-red-200 hover:text-white flex-shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}
      <Screen />
    </>
  )
}
