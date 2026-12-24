import React from 'react';

interface SceneBoundaryProps {
  fallback: React.ReactNode;
  children: React.ReactNode;
}

/** If a 3D scene fails (lost chunk, driver issue) the page keeps its 2D version. */
export class SceneBoundary extends React.Component<SceneBoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
