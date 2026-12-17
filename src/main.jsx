/**
 * App entry point: mounts React and wraps the app in the router, theme, auth and toast providers.
 */

import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { ThemeProvider } from "./context/ThemeContext.jsx";
import "./index.css";
import AppErrorBoundary from "./components/AppErrorBoundary.jsx";
import { installAppHealth } from "./utils/appHealth.js";

installAppHealth();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AppErrorBoundary>
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <App />
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                fontFamily: "Inter, sans-serif",
                fontSize: "13.5px",
                borderRadius: "10px",
                boxShadow: "0 8px 24px rgba(16,26,43,0.12)",
              },
            }}
          />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
    </AppErrorBoundary>
  </React.StrictMode>
);
