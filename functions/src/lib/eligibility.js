export function evalRule(rule, profile){
  const v = profile[rule.field];
  const val = rule.value;
  switch (rule.op) {
    case '<': return v < val;
    case '<=': return v <= val;
    case '==': return v === val;
    case '>=': return v >= val;
    case '>': return v > val;
    case 'in': return Array.isArray(val) ? val.includes(v) : false;
    case 'not_in': return Array.isArray(val) ? !val.includes(v) : false;
    default: return false;
  }
}
export function judgeEligibility(rules, profile){
  const must = rules.must || [];
  const should = rules.should || [];
  const exclude = rules.exclude || [];
  const mustOk = must.every(r=>evalRule(r, profile));
  const excluded = exclude.some(r=>evalRule(r, profile));
  if (excluded) return { grade: 'C' };
  if (mustOk){
    const score = should.reduce((a,r)=> a + (evalRule(r,profile) ? (r.weight||1) : 0), 0);
    return { grade: score>0 ? 'A': 'B' };
  }
  return { grade: 'B' };
}