export type Assumptions = {
  participants: number
  paidParticipantRate: number
  ticketPrice: number
  sponsorIncome: number
  otherIncome: number
  fixedCost: number
  variableCostPerParticipant: number
  otherCost: number
}
export function calculateScenario(a: Assumptions) {
  const paidParticipants = a.participants * (a.paidParticipantRate / 100)
  const ticketRevenue = paidParticipants * a.ticketPrice
  const revenue = ticketRevenue + a.sponsorIncome + a.otherIncome
  const cost = a.fixedCost + a.participants * a.variableCostPerParticipant + a.otherCost
  const contribution = (a.paidParticipantRate / 100) * a.ticketPrice - a.variableCostPerParticipant
  const fixedAfterSponsor = a.fixedCost + a.otherCost - a.sponsorIncome - a.otherIncome
  const bep = contribution > 0 ? Math.max(0, Math.ceil(fixedAfterSponsor / contribution)) : null
  return { paidParticipants, ticketRevenue, revenue, cost, balance: revenue - cost, bep, contribution }
}