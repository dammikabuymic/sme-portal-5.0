import React from 'react';
import { AppShell } from './AppShell';
import { StorefrontErrorBoundary } from '../common/StorefrontErrorBoundary';
import { ThemeProvider } from '../../context/ThemeContext';

export default function App() {
  return (
    <StorefrontErrorBoundary>
      <ThemeProvider>
        <AppShell />
      </ThemeProvider>
    </StorefrontErrorBoundary>
  );
}
