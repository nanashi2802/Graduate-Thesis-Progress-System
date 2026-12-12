// Some browser extensions put a <div> first in <body> before React loads. React takes it for the hidden metadata
// <div> that Next.js writes there, fails to hydrate and rebuilds the whole page: the theme class and the running
// landing page animations are lost. Until React has loaded, this moves such an element behind that <div>.
// There, React skips it, because the app has a root tag of another type (`app-root` in src/app/layout.tsx).
// Plain ES5, no imports: it runs as an inline <script> before React loads.
export const HYDRATION_GUARD_SCRIPT = `(function(){
var o=new MutationObserver(function(){
var b=document.body,m=b&&b.querySelector(":scope > div[hidden]"),f;
if(!m)return;
while((f=b.firstElementChild)&&f!==m)m.after(f);
});
o.observe(document.documentElement,{childList:true,subtree:true});
setTimeout(function(){o.disconnect()},15000);
})()`;
