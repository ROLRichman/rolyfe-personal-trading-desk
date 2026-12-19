/* Desk-scoped placement for existing shared controls and Academy launcher. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  function dockSharedTools() {
    const tools = $("rol-global-tools"), slot = $("deskSharedTools");
    if (tools && slot && tools.parentElement !== slot) slot.append(tools);
  }
  function dockAcademy() {
    const host = $("rolMisterLLauncher"), slot = $("deskAcademySlot");
    const launch = host?.shadowRoot?.getElementById("launch");
    if (!host || !slot || !launch) return; // Keep the ordinary Academy link if external script fails.
    const style = document.createElement("style");
    style.textContent = ":host{display:flex!important;flex:1;min-width:0;width:100%}#launch{position:static!important;z-index:auto!important;inset:auto!important;transform:none!important;white-space:normal!important;box-sizing:border-box;min-height:44px;width:100%;font:700 13px/1.2 system-ui;padding:8px 10px;border-radius:10px;box-shadow:0 0 9px #14b8a626}";
    host.shadowRoot.append(style);
    host.classList.add("desk-academy-mounted");
    launch.textContent = "Stock Academy";
    slot.append(host);
    $("deskAcademyFallback").hidden = true;
  }
  const sidebar=$("sidebar"),menu=$("menuToggle"),backdrop=$("deskNavBackdrop"),close=$("deskNavClose"),main=document.querySelector(".main"),mobile=window.matchMedia("(max-width:760px)");
  function syncDrawer(){
    const open=sidebar.classList.contains("open");
    backdrop.hidden=!open;menu.setAttribute("aria-expanded",String(open));document.body.classList.toggle("desk-nav-open",open);
    if(main)main.inert=open||document.body.classList.contains("instrument-picker-open");
    if(open)close.focus({preventScroll:true});
  }
  function closeDrawer(){sidebar.classList.remove("open");syncDrawer();menu.focus({preventScroll:true});}
  new MutationObserver(syncDrawer).observe(sidebar,{attributes:true,attributeFilter:["class"]});
  backdrop.addEventListener("click",closeDrawer);close.addEventListener("click",closeDrawer);
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&sidebar.classList.contains("open"))closeDrawer();});
  mobile.addEventListener("change",()=>{sidebar.classList.remove("open");syncDrawer();});
  syncDrawer();
  dockSharedTools();
  dockAcademy();
  // Shared tools are inserted on window load. The provider's original handlers are retained.
  window.addEventListener("load", dockSharedTools, { once: true });
  new MutationObserver(dockSharedTools).observe(document.body,{childList:true,subtree:true});
  function bindPreset(inputId, presetId) {
    const input = $(inputId), preset = $(presetId);
    if (!input || !preset) return;
    const values = new Set(Array.from(preset.options, option => option.value).filter(value => value !== "custom").map(Number));
    const sync = () => {
      const value = input.value.trim();
      preset.value = value !== "" && values.has(Number(value)) ? String(Number(value)) : "custom";
    };
    preset.addEventListener("change", () => {
      if (preset.value === "custom") { input.focus(); try { input.select(); } catch {} return; }
      input.value = preset.value;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    input.addEventListener("input", sync);
    input.addEventListener("change", sync);
    // The original planner and RL fields synchronize with one another.
    const linkedPlannerRisk = inputId === "rlAccountRisk" ? $("riskPct") : null;
    linkedPlannerRisk?.addEventListener("input", () => queueMicrotask(sync));
    sync();
    window.addEventListener("load", sync, { once:true });
  }
  bindPreset("rlStopPct", "rlStopPreset");
  bindPreset("rlAccountRisk", "rlRiskPreset");
})();
