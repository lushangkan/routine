export interface DayRecord {
  // UTC natural day as YYYY-MM-DD
  id: string
  // Single attribute for PoC stage
  day_energy: number
  // Timestamps
  createdAt: string // ISO
  updatedAt: string // ISO
}

