// 为 Vitest 注入 IndexedDB polyfill（Node/JSDOM 环境默认没有）
// fake-indexeddb 会在全局注入 indexedDB 和 IDBKeyRange
import 'fake-indexeddb/auto'

// 这里也可以进行其他全局测试配置（如时区、定时器等）
