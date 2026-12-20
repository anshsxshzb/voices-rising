import React, { Component, ErrorInfo, ReactNode } from 'react';
import { auth } from '../lib/firebase';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: ''
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  private handleReset = () => {
    auth.signOut().then(() => {
      window.location.href = '/';
    });
  };

  public render() {
    if (this.state.hasError) {
      let displayMessage = "Something went wrong.";
      
      try {
        const parsedError = JSON.parse(this.state.errorMessage);
        if (parsedError.error && parsedError.error.includes('Missing or insufficient permissions')) {
          displayMessage = "You do not have permission to access this data. Please ensure you are logged in with an authorized account.";
        }
      } catch (e) {
        // Not a JSON error, use default
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF8F5] dark:bg-[#111110] py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-md w-full space-y-6 bg-white dark:bg-[#171715] p-10 rounded-none  border border-[#D8D3C8] dark:border-[#32312D] text-center">
            <h2 className="text-2xl font-serif font-bold text-red-700 dark:text-red-400">Access Denied</h2>
            <p className="text-sm text-[#5C584F] dark:text-[#9A968B] leading-relaxed">{displayMessage}</p>
            <button
              onClick={this.handleReset}
              className="inline-flex items-center px-6 py-2.5  text-sm font-semibold text-white bg-[#161513] dark:bg-[#EAE6DC] dark:text-[#111110] hover:opacity-90 transition-opacity"
            >
              Sign Out & Return Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
