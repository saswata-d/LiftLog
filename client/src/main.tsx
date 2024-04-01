import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Fix for mobile viewport height (100vh issue)
function setViewportHeight() {
  const vh = window.innerHeight * 0.01;
  document.documentElement.style.setProperty('--vh', `${vh}px`);
}
setViewportHeight();
window.addEventListener('resize', setViewportHeight);
window.addEventListener('orientationchange', setViewportHeight);

createRoot(document.getElementById("root")!).render(<App />);
