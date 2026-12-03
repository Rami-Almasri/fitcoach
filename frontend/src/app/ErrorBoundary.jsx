import { Component } from 'react'
import ServerErrorPage from '../features/errors/ServerErrorPage'

/**
 * Catches render errors below it and shows the branded 500 page with a retry.
 * Pass `fallback` (element or `(error, reset) => element`) to customise; `resetKey` resets on change (e.g. pathname).
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
    this.reset = this.reset.bind(this)
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) this.reset()
  }

  reset() {
    this.setState({ error: null })
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    const { fallback } = this.props
    if (typeof fallback === 'function') return fallback(error, this.reset)
    if (fallback) return fallback
    return <ServerErrorPage onRetry={this.reset} embedded={this.props.embedded} />
  }
}
