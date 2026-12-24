import { Component } from 'react';

/** Shows a readable message if WebGL is unavailable or the scene crashes. */
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="fallback" role="alert">
        <h1>Frost Bloom</h1>
        <p>The 3D winter could not start. Please use a current browser with WebGL 2 and hardware acceleration on.</p>
        <code>{String(this.state.error.message || this.state.error)}</code>
      </div>
    );
  }
}
