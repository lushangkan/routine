import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'

import './assets/styles/main.css'
import { seedDemoEvents, clearTodayEvents } from './seed'

declare global {
  interface Window {
    seedDemoEvents?: typeof seedDemoEvents
    clearTodayEvents?: typeof clearTodayEvents
  }
}

const app = createApp(App)
const pinia = createPinia()

pinia.use(piniaPluginPersistedstate)

app.use(pinia)
app.use(router)

app.mount('#app')

// Expose seed function for console usage
if (import.meta.env.DEV) {
  window.seedDemoEvents = seedDemoEvents
  window.clearTodayEvents = clearTodayEvents
}

// PWA: register service worker (auto-updates enabled via VitePWA)
if ('serviceWorker' in navigator) {
  import('virtual:pwa-register')
    .then(({ registerSW }) => {
      registerSW({ immediate: true })
    })
    .catch(() => {
      // ignore if virtual module isn't available during tests
    })
}
