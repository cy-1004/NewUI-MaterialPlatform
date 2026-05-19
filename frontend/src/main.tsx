// import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router-dom"
import { TooltipProvider } from "@/components/ui/tooltip"
import { NarationPlaybackProvider } from "@/contexts/NarationPlaybackContext"
import { AuthProvider } from "@/contexts/AuthContext"
import { ThemeProvider } from "@/contexts/ThemeContext"
import App from "@/App"
import "./index.css"
import "./i18n/index"

createRoot(document.getElementById("root")!).render(
  // <StrictMode>
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <NarationPlaybackProvider>
            <TooltipProvider>
              <App />
            </TooltipProvider>
          </NarationPlaybackProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  // </StrictMode>
)
