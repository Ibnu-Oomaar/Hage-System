import { Component } from 'react'
import Button from '../common/Button.jsx'

/** Keeps a rendering fault from leaving the student with a blank page. */
export default class ErrorBoundary extends Component {
  state = { failed: false, resetKey: this.props.resetKey }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  // Navigating somewhere else gives the next screen a fresh start.
  static getDerivedStateFromProps(props, state) {
    return props.resetKey === state.resetKey ? null : { failed: false, resetKey: props.resetKey }
  }

  componentDidCatch(error) {
    console.error(error)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-semibold">This page stopped working</h1>
        <p className="mt-2 text-sm leading-6 text-muted">Reload to try again. Your saved information is not affected.</p>
        <Button className="mt-5" icon="refresh" onClick={() => window.location.reload()}>
          Reload page
        </Button>
      </div>
    )
  }
}
