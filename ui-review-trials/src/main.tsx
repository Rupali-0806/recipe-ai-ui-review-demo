import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { UiThemeProvider } from "@/theme/UiTheme";
import App from "./App";
import "./index.css";
import "./theme/junior.css";
import "./theme/middle.css";
import "./theme/senior.css";
import "./theme/studio.css";
import "./theme/staff.css";
import "./theme/mathlab.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <UiThemeProvider>
          <App />
        </UiThemeProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
