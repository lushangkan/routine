import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'

import './assets/styles/main.css'
import { toast } from '@/composables/useToast'
import { getErrorMessage } from '@/utils/error'
import { seedDemoEvents, clearTodayEvents } from './seed'

declare global {
  interface Window {
    seedDemoEvents?: typeof seedDemoEvents
    clearTodayEvents?: typeof clearTodayEvents
    __routineUnhandledRejectionHandler?: boolean
  }
}

const app = createApp(App)

app.config.errorHandler = (err, instance, info) => {
  console.error('[app] 捕获到错误', info, err)
  toast.error('出现错误', { description: getErrorMessage(err) })
}

if (typeof window !== 'undefined' && !window.__routineUnhandledRejectionHandler) {
  window.addEventListener('unhandledrejection', (event) => {
    console.error('[app] 未处理的 Promise 拒绝', event.reason)
    toast.error('出现错误', { description: getErrorMessage(event.reason) })
  })
  window.__routineUnhandledRejectionHandler = true
}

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
