import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/inter';
import './index.css';
import App from './App';

// The app always uses the dark fantasy "Forge" theme.
document.documentElement.classList.add('dark', 'fx');

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
