const theme=document.querySelector('#theme');
const root=document.documentElement;
function updateTheme(){
  const dark=root.dataset.theme==='dark';
  theme.setAttribute('aria-label',dark?'Use light theme':'Use dark theme');
  theme.querySelector('use').setAttribute('href',dark?'#sun':'#moon');
}
theme.onclick=()=>{
  root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';
  try {localStorage.setItem('ag-theme',root.dataset.theme)} catch {}
  updateTheme();
};
updateTheme();

document.querySelector('.filters').hidden=false;
const filters=document.querySelectorAll('[data-filter]');
const rows=[...document.querySelectorAll('#works details')];
const more=document.querySelector('.more');
let filter='all',expanded=false;
function listWork(){
  const items=rows.filter(row=>filter==='all'||row.dataset.kind===filter);
  const limit=4;
  rows.forEach(row=>row.hidden=!items.includes(row)||(!expanded&&items.indexOf(row)>=limit));
  more.hidden=items.length<=limit;
  more.setAttribute('aria-expanded',expanded);
  more.textContent=expanded?'Show fewer':filter==='all'?'All projects and papers ('+items.length+')':'All research ('+items.length+')';
  document.querySelector('#status').textContent=rows.filter(row=>!row.hidden).length+' of '+items.length+' works shown';
}
filters.forEach(button=>button.onclick=()=>{
  filter=button.dataset.filter;
  filters.forEach(other=>other.setAttribute('aria-pressed',other===button));
  expanded=false;
  listWork();
});
more.onclick=()=>{
  expanded=!expanded;
  const firstHidden=rows.find(row=>row.hidden&&(filter==='all'||row.dataset.kind===filter));
  listWork();
  if(expanded)firstHidden.querySelector('summary').focus({preventScroll:true});
  else document.querySelector('#work').scrollIntoView();
};
listWork();
function updateLocation(){
  const target=location.hash||'#home';
  document.querySelectorAll('nav a').forEach(link=>{
    if(link.hash===target)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('hashchange',updateLocation);
updateLocation();

document.querySelectorAll('[data-opens]').forEach(trigger=>{
  const dialog=document.getElementById(trigger.dataset.opens);
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.onclick=()=>dialog.showModal();
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
  });
});
