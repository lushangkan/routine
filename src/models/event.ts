export enum Importance {
  Low = 0,
  Normal = 1,
  Medium = 2,
  High = 3,
}

export interface Subtask {
  id: string // nanoid()
  title: string
  done: boolean
}

// 任务：
// - 固定任务：有 start（ISO），结束时间 = start + durationMin
// - 灵活任务：无 start，仅通过 dayKey（YYYY-MM-DD，本地）归属到某天
export interface CalendarEvent {
  id: string // nanoid()
  title: string // 必填
  description?: string
  // 固定任务：存在 start；灵活任务：undefined
  start?: string // ISO，如 "2025-09-15T07:30:00Z"（统一存 UTC）
  // 统一使用时长（分钟）
  durationMin: number // 必填，>= 1
  // 展示/查询的所属日期（本地 YYYY-MM-DD），固定/灵活皆必填
  dayKey: string
  // 当天内的排序序号（升序）
  order: number
  importance: Importance
  isDone: boolean // ✅ 是否完成（列表可勾选）
  subtasks?: Subtask[] // 逗号分隔输入后保存为数组（V1 仅显示/勾选）
  createdAt: string // ISO
  updatedAt: string // ISO
  timezone?: string // 记录创建时的时区，便于后续扩展
}
