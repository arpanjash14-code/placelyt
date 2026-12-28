export interface User {
  id: number
  name: string
  email: string
  role: string
  companyId?: number | null
  companyName?: string | null
}
