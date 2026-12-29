import React from 'react'; import { createRoot } from 'react-dom/client';
import { GlyphLoader } from '../src/react.ts';
function App() {
  const [loading, set] = React.useState(true);
  React.useEffect(() => { setTimeout(() => set(false), 200); }, []);
  return React.createElement(GlyphLoader, { text: 'Hola', mode: 'track', loading, onComplete: () => { window.completado = true; } });
}
createRoot(document.getElementById('r')).render(React.createElement(React.StrictMode, null, React.createElement(App)));
