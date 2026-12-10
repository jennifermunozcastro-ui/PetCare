import {defineConfig} from 'vitest/config';
export default defineConfig({base:'./',test:{environment:'jsdom',setupFiles:['./pruebas/setup.js'],include:['pruebas/**/*.test.{js,jsx}'],coverage:{provider:'v8',include:['src/**/*.{js,jsx}'],reporter:['text','html','json-summary'],thresholds:{lines:85,functions:85,branches:85,statements:85}}}});
