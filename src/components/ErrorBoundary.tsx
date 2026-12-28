import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิด',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#13202e] p-6 text-[#f4f1ea]">
          <div className="max-w-md rounded-xl border border-[#e2ad42]/30 bg-[#101924] p-6 text-center shadow-2xl">
            <h1 className="font-display text-2xl font-semibold text-[#e2ad42]">
              เกิดข้อผิดพลาดของระบบ
            </h1>
            <p className="mt-3 text-sm text-[#cbd5e1]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-lg bg-[#e2ad42] px-5 py-2.5 font-display text-sm font-semibold text-[#101924] transition-colors hover:bg-[#efc05e]"
            >
              โหลดหน้าใหม่
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
