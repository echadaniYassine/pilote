/** Same rule as the API: required hours done and the file complete. */
export function isEligible(s) {
  const h = s.hours
  return !!h && s.file_complete && h.theory_done >= h.theory_required && h.practice_done >= h.practice_required
}
