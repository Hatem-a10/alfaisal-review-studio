export const renalTbl2Id = 'REN-TBL2';
// Renal Schedule.pdf, p. 3: December 6, 08:00–09:50, all groups.
export const renalTbl2EndsAt = Date.parse('2026-12-06T09:50:00+03:00');
export const renalTbl2Open = (now = Date.now()) => now < renalTbl2EndsAt;
