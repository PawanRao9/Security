import React from 'react';
import ReactDOM from 'react-dom/client';
import { initSafetrueI18n } from '@safetrue/localization';
import AppRoot from './App.jsx';
import './index.css';

initSafetrueI18n();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppRoot />
  </React.StrictMode>
);
