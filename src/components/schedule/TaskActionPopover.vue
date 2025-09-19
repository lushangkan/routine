<script setup lang="ts">
import { autoUpdate, flip, offset, shift, useFloating } from '@floating-ui/vue'
import { nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'

const props = defineProps<{
  open: boolean
  anchor: HTMLElement | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'edit'): void
  (e: 'delete'): void
}>()

const referenceRef = shallowRef<HTMLElement | null>(null)
const floatingRef = ref<HTMLElement | null>(null)

const { floatingStyles, update } = useFloating(referenceRef, floatingRef, {
  placement: 'top-end',
  middleware: [offset(12), flip(), shift({ padding: 8 })],
  whileElementsMounted: autoUpdate,
})

watch(
  () => props.anchor,
  (value) => {
    referenceRef.value = value
    if (props.open && value) {
      nextTick(() => {
        update()
      })
    }
  },
)

watch(
  () => props.open,
  (value) => {
    if (value) {
      nextTick(() => {
        update()
      })
      document.addEventListener('pointerdown', handlePointerDown, true)
      document.addEventListener('keydown', handleKeydown)
    } else {
      document.removeEventListener('pointerdown', handlePointerDown, true)
      document.removeEventListener('keydown', handleKeydown)
    }
  },
  { immediate: false },
)

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handlePointerDown, true)
  document.removeEventListener('keydown', handleKeydown)
})

function handlePointerDown(event: PointerEvent) {
  const path = event.composedPath()
  if (floatingRef.value && path.includes(floatingRef.value)) return
  if (props.anchor && path.includes(props.anchor)) return
  emit('close')
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    emit('close')
  }
}

function onEdit() {
  emit('edit')
  emit('close')
}

function onDelete() {
  emit('delete')
  emit('close')
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-40">
      <div class="absolute inset-0" @click="emit('close')" />
      <div
        ref="floatingRef"
        :style="floatingStyles"
        class="z-50 min-w-[140px] rounded-2xl border border-neutral-200 bg-white p-2 text-neutral-900 shadow-[0px_8px_20px_rgba(0,0,0,0.12)]"
        role="menu"
        aria-label="任务操作"
      >
        <button
          type="button"
          class="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[14px] text-neutral-800 transition hover:bg-neutral-100"
          role="menuitem"
          @click="onEdit"
        >
          编辑
        </button>
        <button
          type="button"
          class="mt-1 flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[14px] text-neutral-800 transition hover:bg-neutral-100"
          role="menuitem"
          @click="onDelete"
        >
          删除
        </button>
      </div>
    </div>
  </Teleport>
</template>
