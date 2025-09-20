<script setup lang="ts">
import { useRoute } from 'vue-router'
import { Calendar, Settings } from 'lucide-vue-next'
import AppToaster from '@/components/common/AppToaster.vue'

const route = useRoute()

const tabs = [
  { path: '/schedule', label: '日程', icon: Calendar },
  { path: '/settings', label: '设置', icon: Settings },
]
</script>

<template>
  <div class="h-dvh w-full bg-white text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
    <AppToaster />
    <main class="pb-16 h-full overflow-hidden">
      <router-view />
    </main>

    <nav
      class="fixed bottom-0 left-0 right-0 z-10 border-t border-neutral-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/75 dark:border-neutral-800 dark:bg-neutral-900/90"
      style="padding-bottom: env(safe-area-inset-bottom)"
      aria-label="底部导航"
    >
      <ul class="mx-auto flex max-w-md items-stretch justify-around px-2 py-2">
        <li v-for="tab in tabs" :key="tab.path" class="flex-1">
          <router-link
            :to="tab.path"
            :aria-label="tab.label"
            class="flex h-12 flex-col items-center justify-center rounded-md text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
            :class="{
              'text-neutral-900 dark:text-white': route.path.startsWith(tab.path),
            }"
          >
            <component :is="tab.icon" class="h-6 w-6" />
          </router-link>
        </li>
      </ul>
    </nav>
  </div>
</template>

<style scoped></style>
