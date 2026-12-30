import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';
import { initNative } from './platform/native';

// Chặn pinch / double-tap zoom trên iOS (viewport meta bị Safari bỏ qua).
for (const type of ['gesturestart', 'gesturechange', 'dblclick']) {
  document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
}
document.addEventListener('touchmove', (e) => e.touches.length > 1 && e.preventDefault(), { passive: false });

createRoot(document.getElementById('root')!).render(<App />);
initNative();
