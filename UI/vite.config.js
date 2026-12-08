import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Frontend runs on localhost:5173 (the origin allowed by CORS in API/main_apis.py)
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
});
