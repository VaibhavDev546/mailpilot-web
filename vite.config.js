import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

const p = (f) => fileURLToPath(new URL(f, import.meta.url));
const shim = (f) => p(`./src/shims/${f}`);

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    plugins: [react(), tailwindcss()],
    define: {
      'process.env.EXPO_PUBLIC_DATA_SOURCE': JSON.stringify(env.VITE_DATA_SOURCE ?? 'mock'),
      'process.env.EXPO_PUBLIC_API_URL': JSON.stringify(env.VITE_API_URL ?? ''),
    },
    resolve: {
      extensions: ['.web.js', '.tsx', '.ts', '.js', '.jsx', '.json'],
      alias: {
        '@': p('./src'),
        'react-native-safe-area-context': shim('safe-area.tsx'),
        'react-native': shim('react-native.ts'),
        'lucide-react-native': 'lucide-react',
        'expo-router': shim('router.tsx'),
        'expo-secure-store': shim('secure-store.ts'),
        'expo-document-picker': shim('document-picker.ts'),
        'expo-file-system/legacy': shim('files.ts'),
        'expo-sharing': shim('files.ts'),
      },
    },
  };
});
