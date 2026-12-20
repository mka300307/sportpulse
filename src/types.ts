export type EventStatus = 'draft' | 'published' | 'ongoing' | 'completed' | 'cancelled'
export type Profile = { id: string; full_name: string | null; role: 'visitor' | 'committee' | 'admin' }
export interface SportEvent {
  id: string
  name: string
  description: string | null
  event_date: string | null
  location: string | null
  organizer: string | null
  target_participants: number
  estimated_participants: number
  capacity: number | null
  ticket_price: number
  image_url?: string | null
  status: string
  created_at: string
}
export type BudgetCategory = { id: string; event_id: string; name: string; type: 'income' | 'expense'; is_default: boolean }
export type BudgetTransaction = {
  id: string; event_id: string; category_id: string | null; name: string; type: 'income' | 'expense'
  amount: number; description: string | null; transaction_date: string
}
export type Scenario = {
  id: string; event_id: string; name: string; kind: 'pessimistic' | 'realistic' | 'optimistic' | 'custom'
  participants: number; paid_participant_rate: number; ticket_price: number; sponsor_income: number
  other_income: number; fixed_cost: number; variable_cost_per_participant: number; other_cost: number
}

export type DecisionNoteStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'

export interface DecisionNote {
  id: string
  event_id: string
  title: string
  decision: string
  reason: string | null
  assumptions: string | null
  consequences: string | null
  status: DecisionNoteStatus
  created_at: string
  updated_at?: string
}