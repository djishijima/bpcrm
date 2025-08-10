// index.tsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// #root 要素を取得
const container = document.getElementById('root');
if (!container) {
  throw new Error('Could not find #root element');
}

// createRoot でマウントしてレンダー
const root = createRoot(container);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);