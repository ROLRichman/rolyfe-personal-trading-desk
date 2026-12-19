/* Official TradingView advanced chart embed, independent of RL/paper data. */
const NASDAQ = new Set("AAPL NVDA TSLA AMD MSFT AMZN GOOGL GOOG META NFLX AVGO QQQ PLTR SOFI RIOT RKLB OPEN".split(" "));
const NYSE = new Set("ORCL CRM TSM ACHR".split(" "));
const ARCA = new Set("SPY IWM DIA VTI VOO GLD SLV".split(" "));
const COINBASE = new Set("BTC ETH SOL XRP LINK AVAX ADA DOGE LTC BCH".split(" "));
const intervalMap={"1m":"1","5m":"5","15m":"15","30m":"30","1h":"60","2h":"120","4h":"240","1d":"D","1w":"W","1mo":"M"};
export function tradingViewSymbol(item){
  if(!item||item.type==="Futures"||item.assetClass==="futures")return null;
  const symbol=String(item.symbol||"").toUpperCase();
  if(item.type==="Crypto"){const base=symbol.replace(/-USD$/,"");return COINBASE.has(base)?"COINBASE:"+base+"USD":null;}
  if(NASDAQ.has(symbol))return "NASDAQ:"+symbol;
  if(NYSE.has(symbol))return "NYSE:"+symbol;
  if(ARCA.has(symbol))return "AMEX:"+symbol;
  return null;
}
export function clearTradingView(host){if(!host)return;host.replaceChildren();delete host.dataset.chartKey;}
export function mountTradingView(host,status,link,item,interval){
  if(!host||!status||!link)return;
  const symbol=tradingViewSymbol(item);
  if(!symbol){
    clearTradingView(host);
    status.textContent=!item?"Choose an instrument first.":item.type==="Futures"||item.assetClass==="futures"?"Use the native RL chart for this exact futures expiry. No continuous contract is substituted.":"No verified TradingView exchange mapping for "+item.symbol+". Open TradingView separately and select the correct listing, or use the native chart.";
    link.href="https://www.tradingview.com/chart/";
    return;
  }
  const key=symbol+":"+ (intervalMap[interval]||"D");
  if(host.dataset.chartKey===key)return;
  clearTradingView(host);host.dataset.chartKey=key;
  link.href="https://www.tradingview.com/chart/?symbol="+encodeURIComponent(symbol);
  status.textContent=symbol+" · TradingView data may differ from the native provider. If blocked, open the chart separately.";
  const frame=document.createElement("div");frame.className="tradingview-widget-container desk-tv-widget";
  const widget=document.createElement("div");widget.className="tradingview-widget-container__widget";
  const attribution=document.createElement("div");attribution.className="tradingview-widget-copyright";
  const anchor=document.createElement("a");anchor.href=link.href;anchor.target="_blank";anchor.rel="noopener noreferrer nofollow";anchor.textContent=symbol+" chart by TradingView";attribution.append(anchor);
  const script=document.createElement("script");script.type="text/javascript";script.src="https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";script.async=true;
  script.textContent=JSON.stringify({autosize:true,symbol,interval:intervalMap[interval]||"D",timezone:"America/New_York",theme:"dark",style:"1",locale:"en",allow_symbol_change:false,hide_side_toolbar:false,hide_top_toolbar:false,hide_legend:false,hide_volume:false,save_image:true});
  script.onerror=()=>{if(host.dataset.chartKey===key)status.textContent="TradingView embed could not load. Open the separate chart link or choose Native/RL.";};
  frame.append(widget,attribution,script);host.append(frame);
}
