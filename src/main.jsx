import { Component } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'

class ErrorScreen extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  render() {
    if (!this.state.error) return this.props.children
    return <div style={{ padding: 24 }}>
      <h2>Something went wrong</h2>
      <pre style={{ whiteSpace: 'pre-wrap' }}>{String(this.state.error)}</pre>
      <button onClick={() => { sessionStorage.clear(); location.reload() }}>Back to sign in</button>
    </div>
  }
}

createRoot(document.getElementById('root')).render(<ErrorScreen><App /></ErrorScreen>)
