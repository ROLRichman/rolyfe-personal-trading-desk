// Public presentation helpers. Routing identifiers and source metadata stay untouched.
const vendorPattern=/\b(?:ticker\s*bot|alpha\s*vantage|finnhub|massive(?:\s+futures)?|polygon(?:\.io)?|coin\s*gecko|coinbase(?:\s+exchange)?|supabase|schwab|openai(?:_api_key)?)\b/gi;
export function publicDataText(value) {
  return String(value??"").replace(vendorPattern,"market data service").replace(/\bhttps?:\/\/[^\s<>"']+/gi,"[service address hidden]");
}
export function publicDataError(error, fallback="Market data unavailable") {
  const raw=String(error?.message||error||"");
  const status=raw.match(/\b(?:HTTP\s*)?(401|403|404|410|429|500|502|503|504)\b/i)?.[1];
  if(status==="410")return fallback+" · live route unavailable (HTTP 410)";
  if(status==="429")return fallback+" · request limit reached";
  if(status==="401"||status==="403")return fallback+" · access restricted";
  if(status)return fallback+" · HTTP "+status;
  if(/sign in|session expired/i.test(raw))return "Sign in again to continue.";
  if(/no valid|insufficient|not enough/i.test(raw))return fallback+" · insufficient valid history";
  return fallback;
}
export function positiveOrNull(value) {
  return value!==null&&value!==undefined&&String(value).trim()!==""&&Number.isFinite(Number(value))&&Number(value)>0?Number(value):null;
}
export function draftBracketRead({entry,stop,target,side}) {
  const e=positiveOrNull(entry),s=positiveOrNull(stop),t=positiveOrNull(target),direction=side==="Short"?-1:1;
  if(e===null)return {state:"missing",risk:null,reward:null,ratio:null};
  if((s!==null&&(e-s)*direction<=0)||(t!==null&&(t-e)*direction<=0))return {state:"invalid",risk:null,reward:null,ratio:null};
  const risk=s===null?null:Math.abs(e-s),reward=t===null?null:Math.abs(t-e);
  return {state:risk!==null&&reward!==null?"complete":t===null?"observation":"partial",risk,reward,ratio:risk!==null&&reward!==null?reward/risk:null};
}
