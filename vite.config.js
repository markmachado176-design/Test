import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite is our build tool. This file tells Vite to use the React plugin
// so .jsx files compile correctly. That's all it does.
export default defineConfig({
  plugins: [react()],
});
