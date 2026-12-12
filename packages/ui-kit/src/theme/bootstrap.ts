import { STORAGE_KEYS } from './storage'

/**
 * Runs before first paint (inlined in <head> by the Vite plugin) so the tenant's colours, the colour mode
 * and the density are right on the first frame. It reads only what the theme composables cached.
 */
export const themeBootstrapScript = `(function(){try{var d=document.documentElement,s=localStorage;var t=JSON.parse(s.getItem('${STORAGE_KEYS.theme}')||'null');if(t&&t.cssVars){for(var k in t.cssVars){d.style.setProperty(k,t.cssVars[k])}}var m=s.getItem('${STORAGE_KEYS.mode}');var dark=m==='dark'||((!m||m==='auto')&&window.matchMedia('(prefers-color-scheme: dark)').matches);d.classList.toggle('dark',dark);var n=s.getItem('${STORAGE_KEYS.density}');if(n){d.dataset.density=n}}catch(e){}})();`
