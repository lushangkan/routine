<script setup lang="ts">
const props = withDefaults(
  defineProps<{ dateLabel?: string }>(),
  { dateLabel: '04/09 星期四' }
)
</script>

<template>
  <header class="px-[33px] py-4 fixed top-0 z-10 flex w-full items-center justify-start gap-[12px] backdrop-blur-sm">
    <h1 class="text-[16px] font-medium leading-[1.326]">{{ props.dateLabel }}</h1>
  </header>
</template>

<style scoped></style>

