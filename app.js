import icons from './icons.js'
const $=s=>document.querySelector(s), icon=k=>'<i aria-hidden="true">'+icons[k]+'</i>'
for(const el of document.querySelectorAll('[data-icon]')){el.innerHTML=icons[el.dataset.icon];el.setAttribute('aria-hidden','true')}
const read=(key,def)=>{try{return JSON.parse(localStorage.getItem('tc-'+key))??def}catch{return def}}
function save(key,v){try{localStorage.setItem('tc-'+key,JSON.stringify(v))}catch{toast('เบราว์เซอร์นี้ไม่อนุญาตให้บันทึก')}}
const categories=['ทั้งหมด','คำศัพท์','ปาร์ตี้','วางแผน','ครอบครัว']
const games=[
 ['ครอสเวิร์ดคาเฟ่','Crossword Café',1,'2–4','เรียงคำศัพท์ภาษาอังกฤษบนกระดานไม้ ทำคะแนนจากช่องโบนัส แล้วชวนเพื่อนมาดวลคำกัน'],
 ['คืนหมาป่า','Moonlit Village',2,'5–10','ฟังคำให้การของชาวบ้าน จับพิรุธ แล้วโหวตหาหมาป่าที่ซ่อนตัวอยู่ก่อนพระจันทร์ตก'],
 ['ติ่มซำป่วนครัว','Dim Sum Rush',2,'2–6','จำรายการอาหารแล้วจัดเข่งติ่มซำให้ทัน ใครเสิร์ฟได้ถูกต้องที่สุดชนะ'],
 ['เกาะขุมทรัพย์','Treasure Island',3,'2–4','วางเส้นทางเดินเรือ อ่านทิศลม แล้วพาลูกเรือไปถึงหีบสมบัติก่อนใคร'],
 ['ป่าเห็ดหรรษา','Mushroom Forest',4,'2–4','พาครอบครัวเม่นเดินป่า จับคู่เห็ดสีสวยและรวบรวมลูกโอ๊กกลับบ้าน'],
 ['หมากรุกสากล','Chess',3,'2','ผลัดกันเดินหมากบนกระดาน 8 × 8 ปกป้องขุนของคุณแล้วรุกจนคู่แข่งจนมุม'],
 ['นักบินตัวจิ๋ว','Sky Race',4,'2–5','เลือกการ์ดทิศทาง พาเครื่องบินหลบเมฆ เก็บดาว แล้วบินเข้าเส้นชัย']
].map(([name,en,cat,n,desc],id)=>({name,en,cat,n,desc,id}))
const fav=new Set(read('favorites',[])), slides=[0,1,3]
let view='home',category=0,slide=0,username=read('name','ผู้เล่น'),timer
const dialog=$('dialog')
function toast(s){clearTimeout(timer);$('#notice').textContent=s;timer=setTimeout(()=>$('#notice').textContent='',2200)}
function profile(){$('#username').textContent=username;$('.account').title=username}
function heart(id){return '<button class="heart" aria-label="เกมโปรด '+games[id].name+'" aria-pressed="'+fav.has(id)+'" data-fav="'+id+'">'+icon('heart')+'</button>'}
function stat(g){return '<span class="stat">'+icon('users')+g.n+' คน</span>'}
function banner(){
 const g=games[slides[slide]]
 $('#hero').innerHTML='<div class="heroart art a'+g.id+'"></div><div class="shade"></div><div class="intro"><div class="tag">'+icon('sparkles')+(g.id?'เร็ว ๆ นี้':'เกมเด่น')+'</div><h2>'+g.name+'</h2><div class="meta">'+stat(g)+'<b></b>'+categories[g.cat]+'<b></b>'+g.en+'</div><div class="actions"><button class="gold" data-game="'+g.id+'">'+icon(g.id?'arrow-right':'play')+(g.id?'ดูรายละเอียด':'เปิดเกม')+'</button>'+heart(g.id)+'</div></div><div class="dots">'+slides.map((id,i)=>'<button aria-label="แสดง '+games[id].name+'" data-slide="'+i+'" aria-pressed="'+(i===slide)+'"></button>').join('')+'</div><div class="arrows"><button aria-label="เกมเด่นก่อนหน้า" data-scroll="-1">'+icon('chevron-left')+'</button><button aria-label="เกมเด่นถัดไป" data-scroll="1">'+icon('chevron-right')+'</button></div>'
}
function filter(){
 const q=$('#search').value.trim().toLowerCase(),home=view==='home'&&!q
 $('#hero').hidden=!home;$('#see').hidden=!home
 $('#chips').classList.toggle('browse',!home)
 $('h1').textContent=q?'ผลการค้นหา':home?'เกมแนะนำ':view==='fav'?'เกมโปรด':category?categories[category]:'สำรวจเกม'
 $('#count').textContent=fav.size||''
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.view===view&&!q?'page':'false'))
 document.querySelectorAll('.categories').forEach(group=>{group.innerHTML=categories.map((c,i)=>'<button data-cat="'+i+'" aria-pressed="'+(category===i)+'"><span class="dot c'+i+'"></span>'+c+'</button>').join('')})
 const list=(home?[...games.slice(1),games[0]]:games).filter(g=>(view!=='fav'||fav.has(g.id))&&(!category||g.cat===category)&&(g.name+' '+g.en+' '+categories[g.cat]).toLowerCase().includes(q))
 $('#games').innerHTML=list.map(g=>'<article><button class="game" data-game="'+g.id+'"><span class="cover art a'+g.id+'">'+(g.id?'<span class="soon">เร็ว ๆ นี้</span>':'')+'</span><strong>'+g.name+'</strong><span class="sub">'+stat(g)+'<b></b>'+categories[g.cat]+'</span></button>'+heart(g.id)+'</article>').join('')||'<div class="empty">'+icon('gamepad')+'<h2>'+(q?'ไม่พบเกมที่ค้นหา':view==='fav'?'ยังไม่มีเกมโปรดในรายการนี้':'ไม่พบเกม')+'</h2><button class="green" data-view="all">ดูเกมทั้งหมด</button></div>'
}
function modal(html){$('#details').innerHTML=html;if(!dialog.open)dialog.showModal()}
function game(id){
 const g=games[id]
 modal('<div class="detailart art a'+id+'"></div><div class="inside"><div class="detailtitle"><h2 id="heading">'+g.name+'</h2>'+heart(id)+'</div><div class="sub">'+stat(g)+'<b></b>'+categories[g.cat]+'</div><p>'+g.desc+'</p>'+(id?'<div class="message">เกมตัวอย่าง · ยังไม่เปิดให้เล่น</div>':'<button class="green" data-do="launch">'+icon('play')+'เล่นครอสเวิร์ดคาเฟ่ ↗</button><button class="outline" data-do="join">เข้าห้องเพื่อน</button><button class="plain" data-do="guide">วิธีเล่น</button>')+'</div>')
}
function form(action){
 const url='https://crossword-webgame.onrender.com/'
 if(action==='launch')return window.open(url,'_blank','noopener')
 if(action==='join'){
  modal('<form class="inside" action="'+url+'" target="_blank" rel="noopener" method="get"><h2 id="heading">เข้าห้องเพื่อน</h2><label>รหัสห้องครอสเวิร์ด<input id="code" name="room" pattern="[a-zA-Z0-9]{5}" required maxlength="5" placeholder="รหัสห้อง 5 ตัว" autocomplete="off"></label><p>เลือกชื่อและยืนยันเข้าห้องในแท็บเกมที่เปิดขึ้น</p><button class="green">ไปที่ห้องครอสเวิร์ด ↗</button></form>')
  return
 }
 modal('<form class="inside" id="setup"><h2 id="heading">โปรไฟล์ของฉัน</h2><label>ชื่อบนหน้าเว็บนี้<input id="name" required maxlength="16" placeholder="ใส่ชื่อเล่น" autocomplete="nickname"></label><button class="green">บันทึกชื่อ</button></form>')
 $('#name').value=username==='ผู้เล่น'?'':username
 $('#name').oninput=e=>e.target.setCustomValidity('')
 $('#setup').onsubmit=e=>{
  e.preventDefault();const n=$('#name').value.trim()
  if(!n){$('#name').setCustomValidity('ใส่ชื่อเล่นก่อน');return $('#name').reportValidity()}
  username=n;save('name',n);profile();dialog.close();toast('บันทึกชื่อแล้ว')
 }
}
document.addEventListener('click',e=>{
 const el=e.target.closest('button');if(!el)return
 const d=el.dataset
 if(d.view||d.cat!==undefined){
  view=d.view||(view==='fav'?'fav':'all');category=Number(d.cat||0);$('#search').value='';filter();window.scrollTo(0,0)
 }else if(d.slide!==undefined||d.scroll){
  slide=d.scroll?(slide+Number(d.scroll)+slides.length)%slides.length:Number(d.slide);banner()
 }else if(d.fav!==undefined){
  const id=Number(d.fav);fav.has(id)?fav.delete(id):fav.add(id);save('favorites',[...fav])
  document.querySelectorAll('[data-fav="'+id+'"]').forEach(b=>b.setAttribute('aria-pressed',fav.has(id)))
  $('#count').textContent=fav.size||'';if(view==='fav')filter()
  if(!dialog.open)toast(fav.has(id)?'เพิ่มในเกมโปรดแล้ว':'นำออกจากเกมโปรดแล้ว')
 }else if(d.game!==undefined)game(Number(d.game))
 else if(d.do==='close')dialog.close()
 else if(d.do==='guide')modal('<div class="inside"><h2 id="heading">วิธีเล่นครอสเวิร์ด</h2><ol><li>แต่ละคนจั่วเบี้ย 7 ตัว</li><li>เรียงคำแนวนอนหรือแนวตั้ง คำแรกผ่านดาวกลางกระดาน</li><li>ต่อคำใหม่ให้เชื่อมคำเก่า ทุกคำต้องสะกดถูก</li><li>ใช้ช่องโบนัสเพื่อเพิ่มคะแนน หรือแลกเบี้ยและผ่านตาได้</li></ol><button class="green" data-game="0">กลับไปที่เกม</button></div>')
 else if(d.do==='about')modal('<div class="inside"><h2 id="heading">โต๊ะเพื่อน</h2><p>พื้นที่รวมบอร์ดเกมสำหรับเพื่อนและครอบครัว</p><p>รุ่นตัวอย่างหน้าแรก เกมอื่น ๆ เป็นแนวคิดสำหรับอนาคต ชื่อและเกมโปรดเก็บในเบราว์เซอร์นี้</p><p>Icons by IconSaga · <a href="https://iconsaga.com" target="_blank" rel="noopener">iconsaga.com</a></p></div>')
 else if(d.do)form(d.do)
})
$('#search').oninput=()=>{view='all';category=0;filter()}
document.addEventListener('keydown',e=>{if(e.key==='/'&&!dialog.open&&document.activeElement!==$('#search')){e.preventDefault();$('#search').focus()}})
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
profile();banner();filter()
