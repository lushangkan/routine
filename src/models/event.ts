export enum Importance {
  Low = 0,
  Normal = 1,
  Medium = 2,
  High = 3,
}

export enum Difficulty {
  Easy = 0,
  Normal = 1,
  Hard = 2,
  Extreme = 3,
}

export interface Subtask {
  id: string // nanoid()
  title: string
  done: boolean
}

export interface CalendarEvent {
  id: string // nanoid()
  title: string // 必填
  description?: string
  start: string // ISO，如 "2025-09-15T07:30:00Z"（统一存 UTC）
  end: string // ISO
  importance: Importance
  difficulty: Difficulty
  isDone: boolean // ✅ 是否完成（列表可勾选）
  subtasks?: Subtask[] // 逗号分隔输入后保存为数组（V1 仅显示/勾选）
  createdAt: string // ISO
  updatedAt: string // ISO
  timezone?: string // 记录创建时的时区，便于后续扩展
}
