import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || '界面渲染遇到意外错误' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.href = import.meta.env.BASE_URL || '/';
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#faf9f7] p-6">
          <div className="max-w-md rounded-[4px] border border-[#e8e5df] border-t-2 border-t-[#9a1647] bg-white p-6 text-center shadow-sm">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-[3px] bg-[#fcf4f7] text-[#9a1647]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h1 className="text-base font-semibold text-[#1f242d]">页面遇到了一点问题</h1>
            <p className="mt-1.5 text-sm text-[#78716c]">{this.state.message}</p>
            <Button className="mt-5" onClick={this.handleReload}>
              返回首页
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
