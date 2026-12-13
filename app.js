import {words,translate} from './i18n.js';
import {regions,parseFeed,kyiv,clock} from './sources.js';
import {pets,petId,petName,petAsset,petPose,themeId,sceneMode,resolveTheme,applyTheme,themeCarousel} from './themes.js';

const $=id=>document.getElementById(id);
const namespace='svitlo:'+new URL('.',import.meta.url).pathname+':';
function read(key) {
  try {return JSON.parse(localStorage.getItem(namespace+key));} catch {return null;}
}
function write(key,value) {
  try {localStorage.setItem(namespace+key,JSON.stringify(value));} catch {$('disk').hidden=false;}
}
const settings=read('settings') || {};
const languageKeys={en:'English',uk:'Ukrainian',ru:'Russian'};
settings.unlocked=settings.unlocked===true;
if(!['en','uk',...(settings.unlocked?['ru']:[])].includes(settings.lang))
  settings.lang=/^uk(?:-|$)/i.test(navigator.language)?'uk':'en';
settings.scene=sceneMode(settings.scene || ({Light:'day',Dark:'night',Auto:'auto'})[settings.theme]);
settings.theme=themeId(settings.theme);settings.pet=petId(settings.pet);
if(!regions.some(r=>r.id===settings.region)) settings.region=regions[0].id;
settings.groups=Object.assign(Object.create(null),settings.groups);
const save=()=>write('settings',settings);
save();
const t=(key,...values)=>translate(settings.lang,key,...values);
const region=()=>regions.find(r=>r.id===settings.region);
const emptySlots=Array(48).fill(0);
const slotKeys=['Unknown','On','Off','Possible'];
const emergency=/(?:діють|застосовано|запроваджено|введено|тривають)\s+(?:екстрені|аварійні)|графіки\s+(?:наразі\s+)?не\s+(?:діють|застосовуються)/i;
const media=matchMedia('(prefers-color-scheme: dark)');
let feed, error='', savedAt=0, cached=false, notice='', page=0, pages=[], openNotice=false;
let request=null, nextFetch=0, tomorrow=false, selected=null, lastDate='', taps=[];
function loadCache() {
  const record=read('data:'+region().id);
  feed=null; savedAt=0; cached=false; error=''; notice='';
  if(record && Number.isFinite(record.time)) {
    try {feed=parseFeed(region(),record.raw);savedAt=record.time;cached=true;notice=feed.notice;error=feed.issue;}
    catch {error='InvalidFeed';}
  }
}
function chooseGroup() {
  const groups=feed?.groups || [];
  return groups.includes(settings.groups[settings.region])?settings.groups[settings.region]:groups[0] || '';
}
function setNotice(value) {
  if(notice!==value) {page=0;openNotice=false;}
  notice=value;
}
async function refresh() {
  if(request) return;
  const active=region(), ctrl=new AbortController();
  request=ctrl;
  const timeout=setTimeout(()=>ctrl.abort(),12000);
  render();
  try {
    const response=await fetch(active.url,{signal:ctrl.signal,cache:'no-store',credentials:'omit',redirect:'error'});
    if(!response.ok) throw new Error('NoSource');
    const text=await response.text();
    let raw, incoming;
    try {
      if(text.length>4000000) throw new Error();
      raw=JSON.parse(text); incoming=parseFeed(active,raw);
    } catch {throw new Error('InvalidFeed');}
    if(request!==ctrl) return;
    const hasSlots=Array.from(incoming.days.values()).some(rows=>Array.from(rows.values()).some(row=>row.some(Boolean)));
    error=incoming.issue || (hasSlots?'':'NoPublished');
    const fallback=['Unconfirmed','NoSource','NoPublished','InvalidFeed'].includes(error);
    if(!fallback || !feed) {
      feed=incoming;
      if(!fallback || hasSlots) {
        savedAt=Date.now(); write('data:'+active.id,{time:savedAt,raw});
      }
    }
    setNotice(incoming.notice || (fallback?feed.notice:''));
    cached=fallback && !!savedAt;
  } catch(e) {
    if(request!==ctrl) return;
    error=e.message==='InvalidFeed'?'InvalidFeed':'NoSource';cached=!!savedAt;
  } finally {
    clearTimeout(timeout);
    if(request===ctrl) {
      request=null;nextFetch=Date.now()+(error?60000:300000);
      render();
    }
  }
}
function dayAfter(date) {
  const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10);
}
function isNight(now) {
  const year=now.getUTCFullYear(), first=Date.UTC(year,0,1), end=Date.UTC(year+1,0,1);
  const y=2*Math.PI*Math.floor((now-first)/86400000)/((end-first)/86400000);
  const {sin,cos,acos,PI}=Math,rad=PI/180,lat=50.4501*rad;
  const eq=229.18*(0.000075+0.001868*cos(y)-0.032077*sin(y)-0.014615*cos(2*y)-0.040849*sin(2*y));
  const dec=0.006918-0.399912*cos(y)+0.070257*sin(y)-0.006758*cos(2*y)+0.000907*sin(2*y)-0.002697*cos(3*y)+0.00148*sin(3*y);
  const half=4*acos((cos(90.833*rad)-sin(lat)*sin(dec))/(cos(lat)*cos(dec)))/rad;
  const noon=720-4*30.5234-eq,minute=now.getUTCHours()*60+now.getUTCMinutes()+now.getUTCSeconds()/60;
  return minute<noon-half || minute>=noon+half;
}
function current(a,b,minutes) {
  const position=Math.floor(minutes/30), all=a.concat(b);
  const warning=error || (emergency.test(notice)?'Regime':'');
  const state=warning?0:a[position];
  const title=t(warning || [(!feed && request)?'Loading':'NoCurrent','OnNow','OffNow','Possible'][state]);
  const event={state,title,tip:title,upcoming:'',timer:''};
  if(!state) return event;
  let i=position+1;
  while(i<96 && all[i]===state) i++;
  if(i===96 || !all[i] || (state!==1 && all[i]!==1)) return event;
  const next=all[i],time=clock((i%48)*30),at=t(i>=48?'AtTomorrow':'AtToday',time);
  event.upcoming=t(next===1?'Restored':next===2?'NextOff':'NextPossible',at);
  event.tip=state===1?(next===3?event.upcoming:t('TipUntil',t(i>=48?'TimeTomorrow':'TimeToday',time))):t(state===2?'TipReturns':'TipPossibleReturns',at);
  const left=i*30-minutes;
  event.timer=left>=60?t('CountdownHM',Math.floor(left/60),left%60):t('CountdownM',left);
  return event;
}
function options(select,items,value) {
  const signature=JSON.stringify(items);
  if(select.dataset.options!==signature) {
    select.replaceChildren(...items.map(([v,name])=>new Option(name,v)));
    select.dataset.options=signature;
  }
  select.value=value;
}
function renderSettings() {
  const q=$('query').value.toLowerCase().trim();
  const matches=regions.filter(r=>[r.id,...words[r.key]].some(v=>v.toLowerCase().includes(q)));
  const items=matches.map(r=>[r.id,t(r.key)]);
  const hasCurrent=matches.some(r=>r.id===settings.region);
  if(!hasCurrent && matches.length) items.unshift(['',t('Region')]);
  options($('region'),items,hasCurrent?settings.region:'');
  if(items.length && items[0][0]==='') $('region').options[0].disabled=true;
  $('region').disabled=!matches.length;$('empty').hidden=!!matches.length;
  const groups=feed?.groups || [];
  $('groupRow').hidden=!groups.length;
  options($('group'),groups.map(g=>[g,g]),chooseGroup());
  options($('scene'),[['auto',t('ThemeAuto')],['day',t('ThemeDay')],['night',t('ThemeNight')]],settings.scene);
  options($('pet'),pets.map(p=>[p,t(petName(p))]),settings.pet);
  themeCarousel($('themeCarousel'),settings.theme,resolveTheme('auto',settings.scene,isNight(new Date())),t,id=>{settings.theme=id;save();render();});
  const langs=settings.unlocked?['en','uk','ru']:['en','uk'];
  options($('language'),langs.map(k=>[k,t(languageKeys[k])]),settings.lang);
}
function labels() {
  document.documentElement.lang=settings.lang;document.title=t('Title');
  document.querySelectorAll('[data-t]').forEach(el=>el.textContent=t(el.dataset.t));
  document.querySelectorAll('[data-label]').forEach(el=>{el.title=t(el.dataset.label);el.setAttribute('aria-label',el.title);});
}
function renderNotice() {
  $('noticeCard').hidden=!notice.trim();
  $('noticeBody').hidden=!openNotice;
  $('disclose').setAttribute('aria-expanded',String(openNotice));
  $('chevron').textContent=openNotice?'⌃':'⌄';
  if(!openNotice) return;
  pages=[];
  for(let start=0;start<notice.length;) {
    let end=Math.min(start+480,notice.length);
    if(end<notice.length) {
      const split=notice.lastIndexOf(' ',end);
      if(split>start) end=split+1;
      else if(/[\uD800-\uDBFF]/.test(notice[end-1])) end--;
    }
    pages.push(notice.slice(start,end)); start=end;
  }
  page=Math.min(page,Math.max(0,pages.length-1));
  $('notice').textContent=pages[page] || '';
  $('pager').hidden=pages.length<=1;$('page').textContent=t('PageN',page+1,pages.length);
  $('prev').disabled=page===0;$('more').disabled=page+1>=pages.length;
}
function summary(slots) {
  const box=$('intervals');box.replaceChildren();
  if(slots.every(n=>n===0) || slots.every(n=>n===1)) {
    const p=document.createElement('p');p.textContent=t(slots[0]?'NoOutages':'NoPublished');box.append(p);return;
  }
  for(let i=0;i<48;) {
    let end=i+1;while(end<48 && slots[end]===slots[i]) end++;
    if(slots[i]!==1) {
      const line=document.createElement('div');line.className='interval';
      const dot=document.createElement('i');dot.className='dot';dot.dataset.slot=slots[i];
      const label=document.createElement('span');label.textContent=t(slotKeys[slots[i]]);
      line.append(dot,clock(i*30)+'–'+clock(end*30),label);box.append(line);
    }
    i=end;
  }
}
const bars=Array.from({length:48},()=>document.createElement('b'));
$('cells').append(...bars);
function render() {
  const time=new Date(), now=kyiv(time), group=chooseGroup();
  applyTheme(resolveTheme(settings.theme,settings.scene,isNight(time)));
  $('location').textContent=t(region().key)+(group?' · '+t('Group')+' '+group:'');
  renderSettings();
  const slots=date=>feed?.days.get(date)?.get(group) || emptySlots;
  const nextDate=dayAfter(now.date), event=current(slots(now.date),slots(nextDate),now.minutes);
  const previousDate=new Date(now.date+'T12:00:00Z');previousDate.setUTCDate(previousDate.getUTCDate()-1);
  const pose=petPose({state:event.state,emergency:error==='Regime'||!error&&emergency.test(notice),previous:slots(previousDate.toISOString().slice(0,10)),today:slots(now.date),tomorrow:slots(nextDate),minute:now.minutes});
  const art=$('petArt');const asset=petAsset(settings.pet,pose);
  if(asset&&art.getAttribute('src')!==asset)art.src=asset;
  art.hidden=!asset;$('petCaption').textContent=pose?t('Pet'+pose[0].toUpperCase()+pose.slice(1),t(petName(settings.pet))):'';
  $('wallTime').textContent=clock(now.minutes);
  $('bolt').style.color=['#b6b6bc','#34c759','#ff3b30','#ff9f0a'][event.state];
  $('status').textContent=event.title;$('status').title=event.tip;
  $('status').setAttribute('aria-label',event.tip);$('next').textContent=event.upcoming;$('timer').textContent=event.timer;
  $('cached').textContent=cached && savedAt?t('Cache',kyiv(savedAt).stamp):'';
  $('published').textContent=feed?.stamp?t('Published',feed.stamp):'';
  $('refresh').disabled=!!request;
  let date=tomorrow?nextDate:now.date;
  const archived=cached && error && !tomorrow && feed?.days.size && !feed.days.has(date);
  if(archived) date=[...feed.days.keys()].sort().at(-1);
  if(date!==lastDate) {selected=null;lastDate=date;}
  const row=slots(date), position=Math.floor(now.minutes/30);
  $('date').textContent=archived?t('Archive',date):date;
  $('marker').hidden=date!==now.date;$('marker').style.left=(now.minutes/1440*100)+'%';
  bars.forEach((bar,i)=>{bar.dataset.slot=row[i];bar.classList.toggle('selected',i===selected);});
  const idx=selected??(date===now.date?position:0);
  const description=clock(idx*30)+'–'+clock((idx+1)*30)+' · '+t(slotKeys[row[idx]]);
  $('selection').textContent=selected===null?'':description;
  $('scale').setAttribute('aria-valuenow',String(idx));$('scale').setAttribute('aria-valuetext',description);
  $('today').setAttribute('aria-pressed',String(!tomorrow));$('tomorrow').setAttribute('aria-pressed',String(tomorrow));
  summary(row);renderNotice();
}
function panel(open) {
  $('settings').hidden=!open;$('dashboard').hidden=open;
  $('settingsButton').setAttribute('aria-expanded',String(open));$('query').value='';
  taps=[];render();(open?$('unlock'):$('settingsButton')).focus();
}
$('settingsButton').onclick=()=>panel($('settings').hidden);
$('done').onclick=()=>panel(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape' && !$('settings').hidden) panel(false);});
$('unlock').onclick=()=>{
  const now=performance.now();taps=taps.filter(t=>now-t<=3000);taps.push(now);
  if(taps.length===7) {settings.unlocked=true;save();taps=[];renderSettings();}
};
document.addEventListener('click',e=>{if(e.target!==$('unlock')) taps=[];},true);
$('query').oninput=renderSettings;
$('region').onchange=e=>{
  if(!e.target.value) return;
  request?.abort();request=null;settings.region=e.target.value;save();$('query').value='';
  page=0;openNotice=false;selected=null;loadCache();refresh();
};
$('group').onchange=e=>{settings.groups[settings.region]=e.target.value;selected=null;save();render();};
$('scene').onchange=e=>{settings.scene=sceneMode(e.target.value);save();render();};
$('pet').onchange=e=>{settings.pet=petId(e.target.value);save();render();};
$('language').onchange=e=>{settings.lang=e.target.value;save();labels();render();};
$('refresh').onclick=refresh;
for(const [key,value] of [['today',false],['tomorrow',true]]) $(key).onclick=()=>{tomorrow=value;selected=null;render();};
$('scale').onclick=e=>{
  const rect=$('scale').getBoundingClientRect();
  selected=Math.max(0,Math.min(47,Math.floor((e.clientX-rect.left)/rect.width*48)));render();
};
$('scale').onkeydown=e=>{
  const from=Number($('scale').getAttribute('aria-valuenow'));
  const targets={ArrowLeft:from-1,ArrowRight:from+1,ArrowDown:from-1,ArrowUp:from+1,Home:0,End:47};
  if(Object.hasOwn(targets,e.key)) {e.preventDefault();selected=Math.min(47,Math.max(0,targets[e.key]));render();}
};
$('disclose').onclick=()=>{openNotice=!openNotice;renderNotice();};
$('prev').onclick=()=>{page--;renderNotice();};$('more').onclick=()=>{page++;renderNotice();};
function tick() {if(!document.hidden) {if(Date.now()>=nextFetch && !request) refresh();else render();}}
media.addEventListener('change',render);
document.addEventListener('visibilitychange',tick);
window.addEventListener('online',refresh);
labels();loadCache();render();refresh();setInterval(tick,15000);
if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{$('disk').hidden=false;});
