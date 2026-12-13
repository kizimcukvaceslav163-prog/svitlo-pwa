export const themes = [
  {
    "id": "night",
    "name": "ThemeNight",
    "background": [
      "#0e0e14",
      "#19182b",
      "#352a40"
    ],
    "card": "#211c2a",
    "ink": "#faf2e9",
    "muted": "#c8bbcb",
    "accent": "#ffd58a",
    "accentSoft": "#433343",
    "isDark": true
  },
  {
    "id": "dawn",
    "name": "ThemeDawn",
    "background": [
      "#2a2740",
      "#7a4f6b",
      "#f2b48c"
    ],
    "card": "#3a2f44",
    "ink": "#faf2e9",
    "muted": "#d9c7d7",
    "accent": "#ffd58a",
    "accentSoft": "#594058",
    "isDark": true
  },
  {
    "id": "day",
    "name": "ThemeDay",
    "background": [
      "#8ec5f0",
      "#cfe9fb",
      "#f6f2e6"
    ],
    "card": "#ffffff",
    "ink": "#171719",
    "muted": "#4a5361",
    "accent": "#3576d0",
    "accentSoft": "#dbeafa",
    "isDark": false
  },
  {
    "id": "sunset",
    "name": "ThemeSunset",
    "background": [
      "#2b1d3d",
      "#9a4a6e",
      "#f5a46a"
    ],
    "card": "#3a2a4a",
    "ink": "#faf2e9",
    "muted": "#dac6d9",
    "accent": "#ffb27a",
    "accentSoft": "#59405f",
    "isDark": true
  },
  {
    "id": "meadow",
    "name": "ThemeMeadow",
    "background": [
      "#d9f2c4",
      "#a8d88e",
      "#6fae6a"
    ],
    "card": "#ffffff",
    "ink": "#1d2b1a",
    "muted": "#46583e",
    "accent": "#388632",
    "accentSoft": "#dcefd4",
    "isDark": false
  },
  {
    "id": "snow",
    "name": "ThemeSnow",
    "background": [
      "#e6f1fb",
      "#b9d7f2",
      "#8fb8e0"
    ],
    "card": "#ffffff",
    "ink": "#17263a",
    "muted": "#43566d",
    "accent": "#2f6fb3",
    "accentSoft": "#dceafa",
    "isDark": false
  }
];
export const pets = ["cat","dog","bear","mouse","penguin","fox","owl","jerboa"];
export const poses = ['sleep','wake','happy','sad','cry'];
export const petId = value => pets.includes(value)?value:'cat';
export const petName = value => 'Pet'+petId(value)[0].toUpperCase()+petId(value).slice(1);
export const themeId = value => themes.some(t=>t.id===value)?value:'auto';
export const sceneMode = value => ['auto','day','night'].includes(value)?value:'auto';
export const petAsset = (pet,pose) => poses.includes(pose)?'assets/pets/'+petId(pet)+'/'+pose+'.png':null;
export function resolveTheme(selected,mode,night) {
  return themes.find(t=>t.id===selected) || themes.find(t=>t.id===(mode==='night'||mode!=='day'&&night?'night':'day'));
}
export function isNight(now) {
  const year=now.getUTCFullYear(),first=Date.UTC(year,0,1),end=Date.UTC(year+1,0,1);
  const y=2*Math.PI*Math.floor((now-first)/86400000)/((end-first)/86400000);
  const {sin,cos,acos,PI}=Math,rad=PI/180,lat=50.4501*rad;
  const eq=229.18*(0.000075+0.001868*cos(y)-0.032077*sin(y)-0.014615*cos(2*y)-0.040849*sin(2*y));
  const dec=0.006918-0.399912*cos(y)+0.070257*sin(y)-0.006758*cos(2*y)+0.000907*sin(2*y)-0.002697*cos(3*y)+0.00148*sin(3*y);
  const half=4*acos((cos(90.833*rad)-sin(lat)*sin(dec))/(cos(lat)*cos(dec)))/rad;
  const noon=720-4*30.5234-eq,minute=now.getUTCHours()*60+now.getUTCMinutes()+now.getUTCSeconds()/60;
  return minute<noon-half || minute>=noon+half;
}
export function applyTheme(theme,root=document.documentElement) {
  root.dataset.palette=theme.id;root.style.colorScheme=theme.isDark?'dark':'light';
  for(const [name,value] of Object.entries({'bg':theme.background[0],'gradient':'linear-gradient('+theme.background.join(',')+')','card':theme.card,'ink':theme.ink,'muted':theme.muted,'accent':theme.accent,'accent-soft':theme.accentSoft,'glow':theme.accent,'field':theme.accentSoft,'link':theme.accent,'heroink':theme.ink,'sub':theme.muted,'ridge':theme.background.at(-1)}))root.style.setProperty('--'+name,value);
  const meta=root.ownerDocument.querySelector('meta[name="theme-color"]');if(meta)meta.content=theme.card;
}
export function themeCarousel(container,selected,auto,t,onSelect) {
  const options=[{...auto,id:'auto',name:'ThemeAuto'},...themes];
  const signature=JSON.stringify([selected,auto.id,options.map(o=>t(o.name))]);
  if(container.dataset.signature===signature)return;
  const oldScroll=container.scrollLeft;container.dataset.signature=signature;
  container.replaceChildren(...options.map(theme=>{
    const b=document.createElement('button');b.type='button';b.className='theme-preview';b.setAttribute('aria-pressed',String(theme.id===selected));
    b.style.setProperty('--preview-ink',theme.ink);b.style.setProperty('--preview-muted',theme.muted);b.style.setProperty('--preview-card',theme.card);b.style.setProperty('--preview-accent',theme.accent);b.style.setProperty('--preview-soft',theme.accentSoft);
    b.style.background='linear-gradient('+theme.background.join(',')+')';
    const card=document.createElement('span');card.className='preview-card';card.append(document.createElement('i'),document.createElement('i'),document.createElement('b'));
    const name=document.createElement('span');name.className='preview-name';name.textContent=t(theme.name);
    b.append(card,name);b.onclick=()=>onSelect(theme.id);return b;
  }));container.scrollLeft=oldScroll;
}
export function contrast(a,b) {
  const luminance=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
  const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
// Presentation-only: read the already calculated schedule state and slots, never mutate them.
export function petPose({state,emergency=false,previous=[],today=[],tomorrow=[],minute}) {
  if(emergency)return 'cry';if(state===1)return 'happy';if(state!==2)return null;
  const pos=Math.floor(minute/30),all=today.concat(tomorrow);
  let next=pos+1;while(next<all.length&&all[next]===2)next++;
  if(all[next]===1&&next*30-minute<=30)return 'wake';
  const history=previous.concat(today);let start=previous.length+pos;
  while(start>0&&history[start-1]===2)start--;
  return (previous.length+pos-start)*30+minute%30>=180?'sad':'sleep';
}
