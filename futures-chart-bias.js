const FRAMES = ["1d","4h","1h","15m","5m"];
const BIASES = new Set(["BULLISH","BEARISH","NEUTRAL","MIXED"]);
export function futuresChartBiasView({contract, state, replay=false}) {
  const id=String(contract||"").toUpperCase();
  const waiting=(label,reason,tone="muted")=>({label,reason,tone,score:null,asOf:null,frames:FRAMES.map(timeframe=>({timeframe,label:"—",tone:"muted"}))});
  if(replay)return waiting("REPLAY · BIAS HIDDEN","Latest multi-timeframe bias is withheld during historical replay to prevent look-ahead.");
  if(!id||!state||state.contract!==id)return waiting("BIAS UNAVAILABLE","Load verified history for this exact contract.");
  if(state.loading)return waiting("CALCULATING…","Checking all five futures timeframes.");
  if(state.error||!state.result)return waiting("BIAS UNAVAILABLE","Futures history could not be verified. Refresh the contract.");
  const result=state.result;
  const frames=FRAMES.map(timeframe=>{
    const frame=result.frames?.find(x=>x.timeframe===timeframe);
    if(!frame?.valid||!BIASES.has(frame.direction))return {timeframe,label:"WAIT",tone:"muted"};
    return {timeframe,label:frame.direction+(frame.stale?" · STALE":""),tone:frame.stale?"warning":frame.direction.toLowerCase()};
  });
  if(result.status!=="FRESH"&&result.status!=="STALE")return {...waiting("INCOMPLETE BIAS","All five timeframes need at least 200 valid candles. Partial frame readings are shown below.","warning"),frames};
  if(!BIASES.has(result.bias))return waiting("BIAS UNAVAILABLE","No valid aggregate direction returned.");
  const stale=result.status==="STALE";
  return {label:(stale?"STALE · ":"")+result.bias,tone:stale?"warning":result.bias.toLowerCase(),
    reason:stale?"Historical directional context, not a current signal.":result.tradable?"Multi-timeframe rules aligned at the analysis timestamp.":"Directional reading; full alignment not confirmed.",
    score:Number.isFinite(result.score)?result.score:null,asOf:result.asOf||null,frames};
}
