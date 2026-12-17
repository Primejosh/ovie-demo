/*! Ovie website widget. Add to any site:
 *  <script src="https://ovie-ai.netlify.app/widget.js" data-color="#0f766e" defer></script>
 */
(function () {
  if (window.__ovieWidget) return;
  window.__ovieWidget = true;
  var s = document.currentScript || document.querySelector('script[src*="widget.js"]');
  var base = new URL(s.src).origin;
  var color = (s.getAttribute("data-color") || "#0f766e").replace(/[^#0-9a-fA-F]/g, "");
  var label = s.getAttribute("data-label") || "Chat with us";
  var side = s.getAttribute("data-position") === "left" ? "left" : "right";

  var css = document.createElement("style");
  css.textContent =
    ".ovie-btn{position:fixed;bottom:20px;" + side + ":20px;z-index:2147483646;display:flex;align-items:center;gap:10px;height:56px;padding:0 20px 0 16px;border:0;border-radius:999px;background:" + color + ";color:#fff;font:600 15px/1 system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.25);cursor:pointer}" +
    ".ovie-btn svg{width:24px;height:24px}" +
    ".ovie-frame{position:fixed;bottom:88px;" + side + ":20px;z-index:2147483647;width:380px;height:600px;max-height:calc(100vh - 110px);border:0;border-radius:18px;box-shadow:0 24px 60px rgba(0,0,0,.3);background:#fff;opacity:0;transform:translateY(12px);pointer-events:none;transition:opacity .2s,transform .2s}" +
    ".ovie-frame.open{opacity:1;transform:none;pointer-events:auto}" +
    "@media(max-width:480px){.ovie-frame{width:auto;left:10px;right:10px;bottom:80px;height:calc(100vh - 100px)}.ovie-btn span{display:none}.ovie-btn{padding:0 16px}}" +
    "@media(prefers-reduced-motion:reduce){.ovie-frame{transition:none}}";
  document.head.appendChild(css);

  var btn = document.createElement("button");
  btn.className = "ovie-btn";
  btn.type = "button";
  btn.setAttribute("aria-label", label);
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 12a8 8 0 1 1 3.5 6.6L4 20l1.2-3.6A8 8 0 0 1 4 12z"/></svg><span></span>';
  btn.querySelector("span").textContent = label;

  var frame = null, open = false;
  btn.addEventListener("click", function () {
    if (!frame) {
      frame = document.createElement("iframe");
      frame.className = "ovie-frame";
      frame.title = label;
      frame.src = base + "/?embed=1#chat";
      document.body.appendChild(frame);
      frame.getBoundingClientRect();
    }
    open = !open;
    frame.classList.toggle("open", open);
    btn.querySelector("span").textContent = open ? "Close" : label;
  });
  if (document.body) document.body.appendChild(btn);
  else document.addEventListener("DOMContentLoaded", function () { document.body.appendChild(btn); });
})();
