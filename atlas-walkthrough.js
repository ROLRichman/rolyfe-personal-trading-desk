// The workflow uses only explicit local input and verified chart values. No orders or remote AI.
const number=v=>v===null||v===undefined||String(v).trim()===""?null:Number.isFinite(Number(v))&&Number(v)>0?Number(v):null;
export const WALK_STEPS=[
 {id:"symbol",title:"Choose an instrument",instruction:"Choose a stock, ETF, crypto or contract in the instrument drawer.",action:"Open instrument drawer"},
 {id:"chart",title:"Choose the chart & timeframe",instruction:"Verify the RL chart, selected symbol, interval and loaded candle count.",action:"Go to RL chart"},
 {id:"replay",title:"Choose a historical candle",instruction:"Move the replay slider to a past candle. Choose the candle you want to study.",action:"Open replay"},
 {id:"direction",title:"Set direction and scenario",instruction:"Choose Buy / Long or Sell / Short and the setup scenario you are studying.",action:"Open Future Bars"},
 {id:"entry",title:"Review the entry price",instruction:"Enter your study price, or use the selected historical candle close.",action:"Show entry field"},
 {id:"stop",title:"Set your invalidation level",instruction:"Enter a stop on the correct side of the entry. This is a hypothetical practice level.",action:"Show stop field"},
 {id:"target",title:"Set the first target",instruction:"Choose T1 on the correct side of the entry. Additional targets are optional.",action:"Show target field"},
 {id:"appearance",title:"Customize the future bars",instruction:"Choose how many illustrative bars to draw and their appearance.",action:"Show bar controls"},
 {id:"review",title:"Check the study numbers",instruction:"Review entry, stop, target and reward/risk. Confirm before drawing the bracket.",action:"Review calculation"},
 {id:"draw",title:"Show the bracket on the chart",instruction:"Draw your practice plan. Schematic future bars are not predictions or market data.",action:"Review bracket inputs",nextLabel:"Show on chart"},
 {id:"inspect",title:"Inspect the chart",instruction:"Check the labeled entry, stop, first target and illustrative future bars.",action:"Show chart"},
 {id:"outcome",title:"Compare historical results",instruction:"Move replay forward one candle at a time, then review the saved study. No real order is sent.",action:"Review replay",nextLabel:"Finish walkthrough"}
];
export function walkRead(stepId,input={}){
 const e=number(input.entry),s=number(input.stop),t=number(input.target),short=input.side==="Short";
 const risk=e!==null&&s!==null?Math.abs(e-s):null,reward=e!==null&&t!==null?Math.abs(t-e):null;
 const stopOk=e!==null&&s!==null&&(short?s>e:s<e),targetOk=e!==null&&t!==null&&(short?t<e:t>e);
 const fmt=x=>x===null?"Not set":new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:x<1?6:2}).format(x);
 const data=(text,ready)=>({text,ready});
 switch(stepId){
 case "symbol":return data(input.symbol?"Selected: "+input.symbol:"No instrument selected.",Boolean(input.symbol));
 case "chart":return data(input.symbol+" · "+(input.interval||"—")+" · "+(input.bars||0)+" verified candles"+(input.bars>0&&input.bars<200?" · RL confirmation unavailable (200 required). Practice is still possible.":""),Boolean(input.symbol&&input.bars>0));
 case "replay":return data(input.anchor?"Selected candle: "+input.anchor+" · Close "+fmt(number(input.close))+(input.latest?" · Latest loaded candle; no later history yet.":"" ):"No loaded candle.",Boolean(input.anchor&&number(input.close)));
 case "direction":return data(input.side?input.side+" · "+(input.scenario||"Choose a scenario"):"Choose a direction and scenario.",Boolean(["Long","Short"].includes(input.side)&&input.scenario));
 case "entry":return data(e===null?"No valid entry yet.":"Entry: "+fmt(e)+(input.defaultEntry?" · selected candle close":""),e!==null);
 case "stop":return data(s===null?"Stop not set.":stopOk?"Stop "+fmt(s)+" · risk / unit "+fmt(risk):"Stop must be "+(short?"above":"below")+" the entry.",stopOk);
 case "target":return data(t===null?"Target 1 not set.":targetOk?"T1 "+fmt(t)+" · reward / unit "+fmt(reward):"Target 1 must be "+(short?"below":"above")+" the entry.",targetOk);
 case "appearance":return data((input.count||"—")+" illustrative bars · "+(input.style||"Choose appearance"),[3,5,8,12].includes(Number(input.count))&&["hollow","solid"].includes(input.style));
 case "review":case "draw":return data(input.validationError?input.validationError:stopOk&&targetOk?"Entry "+fmt(e)+" · Stop "+fmt(s)+" · T1 "+fmt(t)+" · "+(reward/risk).toFixed(2)+"R":"Complete a valid entry, stop and first target before drawing.",stopOk&&targetOk&&!input.validationError);
 case "inspect":return data(input.saved?"Practice bracket saved · "+input.saved.summary:"Draw the valid bracket before reviewing.",Boolean(input.saved));
 case "outcome":return data(input.saved?(input.outcome||"Open the saved study to review its replay outcome."):"No saved study selected.",Boolean(input.saved));
 default:return data("",false);
 }
}
export const ATLAS_QUESTIONS=[
 ["Navigation","Where am I right now?","I can identify the active section, instrument and timeframe from the desk."],
 ["Navigation","What should I do next?","Follow Along shows the current task and validates the entered values before moving forward."],
 ["Navigation","How do I choose an instrument?","Open the right-hand instrument drawer. Search by symbol or name, then select the instrument."],
 ["Navigation","How do I open the RL chart?","Use the RL chart shortcut or open the chart from the instrument drawer."],
 ["Navigation","How do I resize the chart?","Use the height slider or drag the resize handle. Full screen enlarges the chart without changing its price data."],
 ["Market & scan","How do I scan this symbol?","Open the instrument drawer, choose the symbol, and press Scan selected."],
 ["Market & scan","How do I scan this sector?","Use Scan sector directly below its group. Historical batches check up to five symbols at a time."],
 ["Market & scan","Why are some scan results unavailable?","Required price history may be missing or the data service may be unavailable. A missing result is not a bearish or bullish signal."],
 ["Market & scan","Why does RL need 200 candles?","EMA 200 needs at least 200 valid candles. Fewer candles can support some shorter indicators but cannot confirm the full RL rule set."],
 ["Market & scan","What is the Futures Bias?","It combines five verified future-contract timeframes. The score is a rule-confluence reading, not a probability or prediction."],
 ["Chart","What does the EMA 20 mean?","EMA 20 weights recent closes more strongly than older closes and provides a short-term trend reference."],
 ["Chart","What is EMA 50 used for?","EMA 50 provides a medium-term trend reference. Compare its alignment with EMA 20 and EMA 200."],
 ["Chart","What does EMA 200 show?","EMA 200 is a longer-period reference. Its availability depends on valid historical coverage."],
 ["Chart","What does RSI 14 mean?","RSI summarizes recent price momentum on a 0–100 scale. It is not a price forecast."],
 ["Chart","What does MACD show?","MACD compares moving averages; its histogram describes the difference between MACD and its signal line."],
 ["Chart","What is VWAP?","VWAP weights price by volume. It is unavailable if the required volume data is missing."],
 ["Chart","What is HMA 32?","HMA 32 is a weighted moving-average smoothing method; check its slope alongside other evidence."],
 ["Replay & practice","How do I choose a historical candle?","Open Historical replay and move its slider to a candle. Use the visible history only."],
 ["Replay & practice","How do I use Future Bars?","Open Future Bars, choose direction and scenario, enter the practice levels and show the bracket on the chart."],
 ["Replay & practice","Are future bars predictions?","No. They are illustrative candles between the chosen entry and first target. Later actual replay candles replace the schematic marks."],
 ["Replay & practice","How do I compare the replay outcome?","Advance historical replay and review the saved study. If stop and target occur within the same candle, their order is unknown."],
 ["Replay & practice","Why is the Futures Bias hidden in replay?","Current multi-timeframe bias may use later candles, so it is withheld during historical replay."],
 ["Risk & paper","What is my selected entry?","The walkthrough displays the entered practice entry, or the selected candle close if entry is left blank."],
 ["Risk & paper","Where should I place the practice stop?","For a Long example the stop must be below entry; for a Short example it must be above entry. Choose the level yourself."],
 ["Risk & paper","What is Target 1?","Target 1 is the first hypothetical exit level. It must be above a Long entry or below a Short entry."],
 ["Risk & paper","What does 1R mean?","One R is the distance from the planned entry to its stop. Divide the target distance by that risk distance to obtain reward/risk."],
 ["Risk & paper","How is position size calculated?","Paper position size uses the allowed dollar risk divided by per-unit risk, with valid contract specifications and rounding where necessary."],
 ["Risk & paper","How do I save this practice plan?","Use Show on chart to save and draw a valid bracket, then open Saved replay studies to review it."],
 ["Risk & paper","Can Atlas place a real order?","No. The desk is paper-mode research and planning. Atlas cannot send brokerage orders."],
 ["Atlas","How can I hear Atlas speak?","Tap Test voice. Ensure media volume is up and an English device text-to-speech voice is installed; speech support varies by browser."]
];
