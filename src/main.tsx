import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import { store } from './app/store'
import { hydrateAuth } from './features/auth/store/authSlice'
import { ThemeProvider } from './shared/context/ThemeContext'
import App from './App'
import './index.css'

// Restore persisted session before the first render to avoid a flash of
// unauthenticated state that would trigger a redirect to /login.
store.dispatch(hydrateAuth())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <Provider store={store}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </Provider>
    </ThemeProvider>
  </StrictMode>,
)
