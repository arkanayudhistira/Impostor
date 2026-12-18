import { createContext, useContext, useState, useRef, useCallback, useEffect } from 'react'

const GameContext = createContext(null)

// In dev, Vite proxies /api and /ws to localhost:8000 automatically.
// In production, VITE_API_URL can be set to override (e.g. https://myapp.railway.app).
const API_BASE = import.meta.env.VITE_API_URL || ''

function buildWsUrl(code, pid) {
  if (API_BASE) {
    // Replace http(s) with ws(s)
    return `${API_BASE.replace(/^http/, 'ws')}/ws/${code}/${pid}`
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${proto}//${window.location.host}/ws/${code}/${pid}`
}

export function GameProvider({ children }) {
  const [playerId, setPlayerId] = useState(() => localStorage.getItem('playerId') ?? '')
  const [roomCode, setRoomCode] = useState(() => localStorage.getItem('roomCode') ?? '')
  const [room, setRoom] = useState(null)
  const [roleCard, setRoleCard] = useState(null)
  const [gameOver, setGameOver] = useState(null)
  const [error, setError] = useState('')

  const wsRef = useRef(null)
  const reconnectTimerRef = useRef(null)

  // --------------------------------------------------------------------------
  // WebSocket management
  // --------------------------------------------------------------------------

  const connect = useCallback((code, pid) => {
    clearTimeout(reconnectTimerRef.current)

    // Close any existing connection without triggering reconnect
    if (wsRef.current) {
      wsRef.current.onclose = null
      wsRef.current.close()
    }

    const ws = new WebSocket(buildWsUrl(code, pid))

    ws.onopen = () => setError('')

    ws.onmessage = ({ data }) => {
      try {
        const msg = JSON.parse(data)
        switch (msg.type) {
          case 'room_updated':
            setRoom(msg.data)
            if (msg.data?.phase === 'lobby' || msg.data?.phase === 'category_input') {
              setRoleCard(null)
              setGameOver(null)
            }
            break
          case 'role_card':    setRoleCard(msg.data); break
          case 'game_over':    setGameOver(msg.data); break
          case 'error':        setError(msg.data?.message ?? 'Server error'); break
        }
      } catch {
        // ignore malformed frames
      }
    }

    ws.onclose = (event) => {
      if (event.code === 4004) {
        // Server has no record of this player/room (e.g. server restarted) — go home
        _clearSession()
        return
      }
      // Auto-reconnect after 2 s if credentials are still in storage
      reconnectTimerRef.current = setTimeout(() => {
        if (localStorage.getItem('playerId') === pid && localStorage.getItem('roomCode') === code) {
          connect(code, pid)
        }
      }, 2000)
    }

    wsRef.current = ws
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-connect on mount if credentials exist (e.g. page refresh)
  useEffect(() => {
    const pid = localStorage.getItem('playerId')
    const code = localStorage.getItem('roomCode')
    if (pid && code) {
      setPlayerId(pid)
      setRoomCode(code)
      connect(code, pid)
    }
    return () => {
      clearTimeout(reconnectTimerRef.current)
      if (wsRef.current) {
        wsRef.current.onclose = null
        wsRef.current.close()
      }
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const send = useCallback((type, data = {}) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type, data }))
    }
  }, [])

  // --------------------------------------------------------------------------
  // Session helpers
  // --------------------------------------------------------------------------

  function _saveSession(pid, code) {
    localStorage.setItem('playerId', pid)
    localStorage.setItem('roomCode', code)
    setPlayerId(pid)
    setRoomCode(code)
    setRoleCard(null)
    setGameOver(null)
    setError('')
  }

  function _clearSession() {
    clearTimeout(reconnectTimerRef.current)
    if (wsRef.current) {
      wsRef.current.onclose = null
      wsRef.current.close()
      wsRef.current = null
    }
    localStorage.removeItem('playerId')
    localStorage.removeItem('roomCode')
    setPlayerId('')
    setRoomCode('')
    setRoom(null)
    setRoleCard(null)
    setGameOver(null)
    setError('')
  }

  // --------------------------------------------------------------------------
  // Public API
  // --------------------------------------------------------------------------

  const createRoom = async (name) => {
    const res = await fetch(`${API_BASE}/api/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ host_name: name }),
    })
    const body = await res.json()
    if (!res.ok) throw new Error(body.detail ?? 'Failed to create room')
    _saveSession(body.player_id, body.room_code)
    connect(body.room_code, body.player_id)
  }

  const joinRoom = async (code, name) => {
    const res = await fetch(`${API_BASE}/api/rooms/${code}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ player_name: name }),
    })
    const body = await res.json()
    if (!res.ok) throw new Error(body.detail ?? 'Failed to join room')
    _saveSession(body.player_id, body.room_code)
    connect(body.room_code, body.player_id)
  }

  const leaveRoom = useCallback(() => _clearSession(), []) // eslint-disable-line react-hooks/exhaustive-deps

  const isHost = room?.host_id === playerId

  return (
    <GameContext.Provider value={{
      playerId, roomCode, room, roleCard, gameOver,
      isHost, error, setError,
      send, createRoom, joinRoom, leaveRoom,
    }}>
      {children}
    </GameContext.Provider>
  )
}

export const useGame = () => useContext(GameContext)
