import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // intentionally do not expose internal error details to the UI
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-vh-100 d-flex align-items-center justify-content-center p-3">
          <div className="pastel-card p-4 p-md-5 text-center" style={{ maxWidth: '460px' }}>
            <div
              className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
              style={{
                width: 60,
                height: 60,
                background: 'var(--accent-soft)',
                color: 'var(--accent-text)',
              }}
            >
              <i className="bi bi-exclamation-triangle-fill fs-3" />
            </div>
            <h1 className="h5 fw-bold font-display mb-2">เกิดข้อผิดพลาดในการแสดงผล</h1>
            <p className="small text-muted-theme mb-4">
              ขออภัยในความไม่สะดวก กรุณาลองโหลดหน้าใหม่อีกครั้งเพื่อใช้งานแดชบอร์ดต่อ
            </p>
            <button
              type="button"
              className="btn btn-pastel-primary px-4 py-2"
              onClick={this.handleReload}
            >
              <i className="bi bi-arrow-clockwise me-2" />
              โหลดหน้าใหม่
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
