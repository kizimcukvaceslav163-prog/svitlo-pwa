export const regions = [
  {"id": "kyiv-region", "url": "https://raw.githubusercontent.com/uapowerguardkit/outage-data-ua/main/data/kyiv-region.json", "key": "Region0", "format": "Dtek"},
  {"id": "kyiv", "url": "https://raw.githubusercontent.com/uapowerguardkit/outage-data-ua/main/data/kyiv.json", "key": "Region1", "format": "Dtek"},
  {"id": "vinnytsia", "url": "https://vkardin.github.io/koly/v1/regions/vinnytsia.json", "key": "region.vinnytsia", "format": "KolyV1"},
  {"id": "volyn", "url": "https://vkardin.github.io/koly/v1/regions/volyn.json", "key": "region.volyn", "format": "KolyV1"},
  {"id": "dnipropetrovsk", "url": "https://vkardin.github.io/koly/v1/regions/dnipropetrovsk.json", "key": "region.dnipropetrovsk", "format": "KolyV1"},
  {"id": "dnipropetrovsk-cek", "url": "https://vkardin.github.io/koly/v1/regions/dnipropetrovsk-cek.json", "key": "region.dnipropetrovsk-cek", "format": "KolyV1"},
  {"id": "zhytomyr", "url": "https://vkardin.github.io/koly/v1/regions/zhytomyr.json", "key": "region.zhytomyr", "format": "KolyV1"},
  {"id": "zakarpattia", "url": "https://vkardin.github.io/koly/v1/regions/zakarpattia.json", "key": "region.zakarpattia", "format": "KolyV1"},
  {"id": "zaporizhzhia", "url": "https://vkardin.github.io/koly/v1/regions/zaporizhzhia.json", "key": "region.zaporizhzhia", "format": "KolyV1"},
  {"id": "ivano-frankivsk", "url": "https://vkardin.github.io/koly/v1/regions/ivano-frankivsk.json", "key": "region.ivano-frankivsk", "format": "KolyV1"},
  {"id": "kirovohrad", "url": "https://vkardin.github.io/koly/v1/regions/kirovohrad.json", "key": "region.kirovohrad", "format": "KolyV1"},
  {"id": "lviv", "url": "https://vkardin.github.io/koly/v1/regions/lviv.json", "key": "region.lviv", "format": "KolyV1"},
  {"id": "mykolaiv", "url": "https://vkardin.github.io/koly/v1/regions/mykolaiv.json", "key": "region.mykolaiv", "format": "KolyV1"},
  {"id": "odesa", "url": "https://vkardin.github.io/koly/v1/regions/odesa.json", "key": "region.odesa", "format": "KolyV1"},
  {"id": "poltava", "url": "https://vkardin.github.io/koly/v1/regions/poltava.json", "key": "region.poltava", "format": "KolyV1"},
  {"id": "rivne", "url": "https://vkardin.github.io/koly/v1/regions/rivne.json", "key": "region.rivne", "format": "KolyV1"},
  {"id": "sumy", "url": "https://vkardin.github.io/koly/v1/regions/sumy.json", "key": "region.sumy", "format": "KolyV1"},
  {"id": "ternopil", "url": "https://vkardin.github.io/koly/v1/regions/ternopil.json", "key": "region.ternopil", "format": "KolyV1"},
  {"id": "kharkiv", "url": "https://vkardin.github.io/koly/v1/regions/kharkiv.json", "key": "region.kharkiv", "format": "KolyV1"},
  {"id": "khmelnytskyi", "url": "https://vkardin.github.io/koly/v1/regions/khmelnytskyi.json", "key": "region.khmelnytskyi", "format": "KolyV1"},
  {"id": "cherkasy", "url": "https://vkardin.github.io/koly/v1/regions/cherkasy.json", "key": "region.cherkasy", "format": "KolyV1"},
  {"id": "chernivtsi", "url": "https://raw.githubusercontent.com/ABovsh/svitlyachok-data/HEAD/data/chernivtsi.json", "key": "region.chernivtsi", "format": "HalfHourString"},
  {"id": "chernihiv", "url": "https://vkardin.github.io/koly/v1/regions/chernihiv.json", "key": "region.chernihiv", "format": "KolyV1"},
];

const formatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: (() => {
    try { new Intl.DateTimeFormat('en', {timeZone:'Europe/Kyiv'}); return 'Europe/Kyiv'; }
    catch { return 'Europe/Kiev'; }
  })(), year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hourCycle:'h23'
});
export function kyiv(time) {
  const p = Object.fromEntries(formatter.formatToParts(time).map(x => [x.type, x.value]));
  return {date: p.year+'-'+p.month+'-'+p.day, minutes: Number(p.hour)*60+Number(p.minute),
    stamp: p.day+'.'+p.month+'.'+p.year+' '+p.hour+':'+p.minute};
}
function check(ok) { if (!ok) throw new Error('InvalidFeed'); }
function object(v) { check(v !== null && typeof v === 'object' && !Array.isArray(v)); return v; }
function list(v) { check(Array.isArray(v)); return v; }
function dayKey(s) {
  check(/^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s);
  return s;
}
export function clock(minutes) {
  return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
}
function minute(s) {
  if (s==='24:00') return 1440;
  check(/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s));
  return Number(s.slice(0,2))*60+Number(s.slice(3));
}
function intervals(rows) {
  const off=Array(48).fill(0), maybe=Array(48).fill(false);
  let previous=0;
  for (const row of list(rows)) {
    const a=minute(row.from), b=minute(row.to);
    check(a>=previous && a<b && ['off','maybe'].includes(row.type));
    previous=b;
    for(let i=Math.floor(a/30);i<Math.ceil(b/30);i++) {
      if(row.type==='maybe') maybe[i]=true;
      else off[i]+=Math.min(b,30*(i+1))-Math.max(a,30*i);
    }
  }
  return off.map((n,i)=>n===30?2:n || maybe[i]?3:1);
}
export function parseFeed(region, raw) {
  const root=object(raw), days=new Map(), groups=new Set();
  let notice='', stamp='', issue='';
  function add(date, rows) {
    check(!days.has(date)); days.set(date,rows);
    for(const group of rows.keys()) if(group) groups.add(group);
  }
  function sourceStamp(s) {
    // Offset-less source timestamps are Kyiv wall time, never handset time.
    const local=/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/.exec(s);
    if(local) return local[3]+'.'+local[2]+'.'+local[1]+' '+local[4]+':'+local[5];
    const t=Date.parse(s);
    return Number.isFinite(t)?kyiv(t).stamp:'';
  }
  if(region.format==='Dtek') {
    check(root.regionId===region.id);
    const fact=object(root.fact);
    stamp=String(fact.updateFact??''); notice=String(root.attention?.text??'');
    if(root.lastUpdateStatus?.ok!==true) issue='Unconfirmed';
    const isGroup=k=>k.startsWith('GPV') && k.length>3;
    Object.keys(root.preset?.sch_names??{}).filter(isGroup).forEach(k=>groups.add(k.slice(3)));
    const pairs=new Map(Object.entries({yes:[1,1],no:[2,2],maybe:[3,3],first:[2,1],second:[1,2],mfirst:[3,1],msecond:[1,3]}));
    if(!(Array.isArray(fact.data) && !fact.data.length)) {
      for(const [sec,entry] of Object.entries(object(fact.data))) {
        check(/^\d+$/.test(sec) && Number(sec)<=4102444800);
        const rows=new Map();
        for(const [key,hours] of Object.entries(object(entry))) if(isGroup(key)) {
          object(hours);
          rows.set(key.slice(3),Array.from({length:24},(_,h)=>pairs.get(hours[h+1])??[0,0]).flat());
        }
        add(kyiv(Number(sec)*1000).date,rows);
      }
    }
  } else if(region.format==='KolyV1') {
    check(root.id===region.id && ['ok','error','stale','no_schedules'].includes(root.status));
    issue=({ok:'',error:'NoSource',stale:'Unconfirmed',no_schedules:'NoPublished'})[root.status];
    notice=String(root.notice??''); stamp=sourceStamp(root.updatedAt);
    if(root.emergency?.active===true) {issue='Regime'; notice ||= String(root.emergency.note??'');}
    for(const day of list(root.days)) {
      const rows=new Map();
      for(const [group,values] of Object.entries(object(day.groups))) {
        check(group.trim()); rows.set(group,root.status==='no_schedules'?Array(48).fill(0):intervals(values));
      }
      check(rows.size); add(dayKey(day.date),rows);
    }
    check(root.status!=='ok' || days.size);
  } else {
    check(region.format==='HalfHourString' && root.region===region.id);
    stamp=sourceStamp(root.updated);
    for(const [date,day] of Object.entries(object(root.days))) {
      const rows=new Map();
      for(const [group,line] of Object.entries(object(day))) {
        check(typeof line==='string' && line.length===48 && !/[^013]/.test(line));
        rows.set(group,Array.from(line,c=>c==='0'?2:Number(c)));
      }
      add(dayKey(date),rows);
    }
  }
  const sortKey=s=>s.replace(/\d+/g,n=>n.padStart(12,'0'));
  return {days,groups:[...groups].sort((a,b)=>sortKey(a)<sortKey(b)?-1:sortKey(a)>sortKey(b)?1:0),notice,stamp,issue};
}
