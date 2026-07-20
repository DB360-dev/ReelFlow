import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import { logStartup } from "./utils/logger";
import { isSupabaseConfigured } from "./lib/supabaseClient";
import { isN8nConfigured } from "./lib/n8nClient";

logStartup({
  supabase: isSupabaseConfigured,
  n8n: isN8nConfigured,
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
