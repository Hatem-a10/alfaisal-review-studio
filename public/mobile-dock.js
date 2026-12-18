'use strict';
// Touch laptops and tablets can share an input device, so classify the layout by
// available width and touch capability. Narrow Split View uses the phone dock.
const tabletNavigation=matchMedia('(min-width:761px) and (max-width:1400px) and (any-pointer:coarse)');
function applyTabletNavigation(){document.body.classList.toggle('tablet-navigation',tabletNavigation.matches)}
tabletNavigation.addEventListener('change',applyTabletNavigation);
applyTabletNavigation();
window.reviewTabletNavigation=tabletNavigation;

function installMobileDock(){
 const nav=document.querySelector('.ui-mobile-nav');if(!nav||nav.closest('.mobile-dock-shell'))return;
 const shell=document.createElement('div');shell.className='mobile-dock-shell';shell.setAttribute('role','group');shell.setAttribute('aria-label','Mobile navigation controls');
 function limit(){const buttons=[...nav.querySelectorAll(':scope > button')].filter(b=>!b.hidden&&b.getClientRects().length),last=buttons.at(-1);if(!last)return 0;const n=nav.getBoundingClientRect(),r=last.getBoundingClientRect();const max=Math.min(nav.scrollWidth-nav.clientWidth,r.right-n.left+nav.scrollLeft+4-nav.clientWidth);return Number.isFinite(max)?Math.max(0,max):0}
 const control=(direction,label)=>{const b=document.createElement('button');b.type='button';b.className='dock-scroll dock-scroll-'+direction;b.setAttribute('aria-label',label);b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="'+(direction==='left'?'m15 5-7 7 7 7':'m9 5 7 7-7 7')+'"/></svg>';b.onclick=()=>{b.focus({preventScroll:true});nav.scrollTo({left:Math.max(0,Math.min(limit(),nav.scrollLeft+(direction==='left'?-1:1)*Math.max(150,nav.clientWidth*.7))),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement?.dataset?.readingMotion==='reduce'?'instant':'smooth'})};return b};
 const left=control('left','Show earlier navigation tools'),right=control('right','Show more navigation tools');nav.before(shell);shell.append(left,nav,right);
 function update(){if(nav.clientWidth<=0){left.disabled=right.disabled=true;return}const max=limit(),position=Math.max(0,Math.min(max,Number.isFinite(nav.scrollLeft)?nav.scrollLeft:0));if(nav.scrollLeft>max+1||nav.scrollLeft<0||!Number.isFinite(nav.scrollLeft))nav.scrollTo({left:position,behavior:'instant'});left.disabled=position<=2;right.disabled=position>=max-2}
 let queued=false;function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;update()})}
 nav.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);if(typeof MutationObserver!=='undefined')new MutationObserver(schedule).observe(nav,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','aria-expanded','class','aria-current']});if(typeof ResizeObserver!=='undefined')new ResizeObserver(schedule).observe(nav);schedule();
}

window.installMobileDock=installMobileDock;installMobileDock();
