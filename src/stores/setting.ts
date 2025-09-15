import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useSettingStore = defineStore('setting', () => {
  const timezone = ref('Asia/Shanghai')

  return { timezone }
},{
    persist: true,
  }
)
