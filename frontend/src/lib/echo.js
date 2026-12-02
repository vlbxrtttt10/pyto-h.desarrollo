import Echo from 'laravel-echo'
import Pusher from 'pusher-js'

window.Pusher = Pusher

// Si no se define VITE_REVERB_HOST, los WebSockets van al mismo servidor que
// sirve la pagina (asi funciona detras del Nginx de docker compose).
const sameOrigin = !import.meta.env.VITE_REVERB_HOST
const secure = sameOrigin
  ? window.location.protocol === 'https:'
  : (import.meta.env.VITE_REVERB_SCHEME || 'http') === 'https'
const defaultPort = window.location.port || (secure ? 443 : 80)
const port = Number(import.meta.env.VITE_REVERB_PORT || (sameOrigin ? defaultPort : 8080))

const echo = new Echo({
  broadcaster: 'reverb',
  key: import.meta.env.VITE_REVERB_APP_KEY,
  wsHost: import.meta.env.VITE_REVERB_HOST || window.location.hostname,
  wsPort: port,
  wssPort: port,
  forceTLS: secure,
  enabledTransports: ['ws', 'wss'],
})

export default echo
