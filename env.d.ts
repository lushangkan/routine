/// <reference types="vite/client" />

// PWA virtual module type stubs
declare module 'virtual:pwa-register' {
	export type RegisterSWOptions = {
		immediate?: boolean
		onNeedRefresh?: () => void
		onOfflineReady?: () => void
		onRegistered?: (registration: ServiceWorkerRegistration | undefined) => void
		onRegisterError?: (error: unknown) => void
	}
	export function registerSW(options?: RegisterSWOptions): (reloadPage?: boolean) => Promise<void>
}
