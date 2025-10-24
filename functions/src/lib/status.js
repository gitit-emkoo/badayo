export function updateStatus(deadlineISO, now=new Date()){
  const deadline = new Date(deadlineISO);
  const d = Math.floor((deadline - now) / (1000*60*60*24));
  if (d < 0) return 'closed';
  if (d <= 1) return 'd-1';
  if (d <= 3) return 'd-3';
  if (d <= 7) return 'd-7';
  return 'open';
}