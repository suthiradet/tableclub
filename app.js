import {friends} from './friends.js'
import * as cloud from './members.js'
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
const faces=['🐱','🐶','🦊','🐼','🐸','🐰','🐯','🐻']
let portrait=read('avatar',0),handle='',googleReady=false
let photo=read('photo',null),recent=read('recent',[])
function drawPhoto(el,url,number){
  el.textContent=faces[number]||faces[0]
  if(url?.startsWith('data:image/jpeg;base64,')){
    const image=document.createElement('img')
    image.alt='';image.src=url;el.replaceChildren(image)
  }
}
function dashboard(){
  const personal=view==='profile'&&!$('#search').value.trim()
  $('#player').hidden=!personal
  $('#catalog').hidden=personal
  $('#rail').hidden=!personal&&$('#hero').hidden
  $('#rail').classList.toggle('personal',personal)
  $('#myName').textContent=username
  $('#myTag').textContent=member?(handle?'@'+handle:'สมาชิก TableClub'):'ผู้เยี่ยมชม'
  $('#nLikes').textContent=fav.size
  $('#nOpens').textContent=recent.reduce((n,r)=>n+r.launches,0)
  $('#access').innerHTML=member?'<button class="plain" data-do="logout">ออกจากระบบ</button>':
    (googleReady?'<button class="green" data-do="google">เข้าสู่ระบบด้วย Google</button>':'')+'<button class="plain" data-do="login">เข้าสู่ระบบทีมทดสอบ</button>'
  $('#recent').innerHTML='<div class="railTitle"><h2>'+(recent.length?'เล่นล่าสุด':'เริ่มเล่น')+'</h2></div><div class="recentList">'+
    (recent.length?recent:[{game_id:0}]).filter(r=>r.game_id===0).map(r=>{
      const date=r.opened_at?new Date(r.opened_at):null
      const hint=date&&Number.isFinite(+date)?'เปิดล่าสุด '+date.toLocaleString('th-TH',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'เกมคำศัพท์ · 2–4 คน'
      return '<button class="resume" data-do="launch"><span class="art a0"></span><span>ครอสเวิร์ดคาเฟ่<small>'+hint+'</small></span>'+icon('play')+'</button>'
    }).join('')+'</div>'
}
function launchGame(url){
  const version=generation
  const child=window.open(url+'#tableclub','_blank')
  if(!child)return toast('โปรดอนุญาตให้เปิดแท็บเกม')
  dialog.close()
  const origin=new URL(url).origin
  function receive(event){
    if(event.source!==child||event.origin!==origin||event.data?.type!=='crossword:ready')return
    cleanup()
    if(version===generation)child.postMessage({type:'tableclub:profile',name:username,portrait:photo??portrait},origin)
  }
  const expiry=setTimeout(cleanup,180000)
  function cleanup(){window.removeEventListener('message',receive);clearTimeout(expiry)}
  window.addEventListener('message',receive)
  function update(record){
    if(version!==generation)return
    recent=[record,...recent.filter(r=>r.game_id!==0)]
    if(!member)save('recent',recent)
    dashboard()
  }
  if(member)cloud.launch(0).then(update).catch(()=>toast('บันทึกประวัติการเปิดเกมไม่ได้'))
  else update({game_id:0,opened_at:new Date().toISOString(),launches:(recent.find(r=>r.game_id===0)?.launches||0)+1})
}
async function thumbnail(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024)throw Error()
  const image=await createImageBitmap(file)
  try{
    const size=Math.min(image.width,image.height)
    const canvas=document.createElement('canvas')
    for(const width of [96,72,56,40]){
      canvas.width=canvas.height=width
      const ctx=canvas.getContext('2d')
      ctx.fillStyle='#fff3dd';ctx.fillRect(0,0,width,width)
      ctx.drawImage(image,(image.width-size)/2,(image.height-size)/2,size,size,0,0,width,width)
      for(const quality of [.84,.68,.48]){
        const data=canvas.toDataURL('image/jpeg',quality)
        if(data.length<=3200)return data
      }
    }
    throw Error()
  }finally{image.close()}
}
function profile(){
  const face=$('.avatar')
  face.className='avatar portrait'
  for(const item of [face,$('#bigPic'),$('.navPic')])drawPhoto(item,photo,portrait)
  dashboard()
  $('#username').textContent=username;$('.account').title=username}
function heart(id){return '<button class="heart" aria-label="เกมโปรด '+games[id].name+'" aria-pressed="'+fav.has(id)+'" data-fav="'+id+'">'+icon('heart')+'</button>'}
function stat(g){return '<span class="stat">'+icon('users')+g.n+' คน</span>'}
function banner(){
 const g=games[slides[slide]]
 $('#hero').innerHTML='<div class="heroart art a'+g.id+'"></div><div class="shade"></div><div class="intro"><div class="tag">'+icon('sparkles')+(g.id?'เร็ว ๆ นี้':'เกมเด่น')+'</div><h2>'+g.name+'</h2><div class="meta">'+stat(g)+'<b></b>'+categories[g.cat]+'<b></b>'+g.en+'</div><div class="actions"><button class="gold" data-game="'+g.id+'">'+icon(g.id?'arrow-right':'play')+(g.id?'ดูรายละเอียด':'เปิดเกม')+'</button>'+heart(g.id)+'</div></div><div class="dots">'+slides.map((id,i)=>'<button aria-label="แสดง '+games[id].name+'" data-slide="'+i+'" aria-pressed="'+(i===slide)+'"></button>').join('')+'</div><div class="arrows"><button aria-label="เกมเด่นก่อนหน้า" data-scroll="-1">'+icon('chevron-left')+'</button><button aria-label="เกมเด่นถัดไป" data-scroll="1">'+icon('chevron-right')+'</button></div>'
}
function filter(){
 const q=$('#search').value.trim().toLowerCase(),home=view==='home'&&!q
 $('#hero').hidden=!home;$('#see').hidden=!home
 dashboard();network.render()
 $('#chips').classList.toggle('browse',!home)
 $('h1').textContent=q?'ผลการค้นหา':home?'เกมแนะนำ':view==='fav'?'เกมโปรด':category?categories[category]:'สำรวจเกม'
 $('#count').textContent=fav.size||''
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.view===view&&!q?'page':'false'))
 document.querySelectorAll('.categories').forEach(group=>{group.innerHTML=categories.map((c,i)=>'<button data-cat="'+i+'" aria-pressed="'+(category===i)+'"><span class="dot c'+i+'"></span>'+c+'</button>').join('')})
 const list=(home?[games[0],...games.slice(1).sort((a,b)=>Number(fav.has(b.id))-Number(fav.has(a.id)))]:games).filter(g=>(view!=='fav'||fav.has(g.id))&&(!category||g.cat===category)&&(g.name+' '+g.en+' '+categories[g.cat]).toLowerCase().includes(q))
 $('#games').innerHTML=list.map(g=>'<article><button class="game" data-game="'+g.id+'"><span class="cover art a'+g.id+'">'+(g.id?'<span class="soon">เร็ว ๆ นี้</span>':'')+'</span><strong>'+g.name+'</strong><span class="sub">'+stat(g)+'<b></b>'+categories[g.cat]+'</span></button>'+heart(g.id)+'</article>').join('')||'<div class="empty">'+icon('gamepad')+'<h2>'+(q?'ไม่พบเกมที่ค้นหา':view==='fav'?'ยังไม่มีเกมโปรดในรายการนี้':'ไม่พบเกม')+'</h2><button class="green" data-view="all">ดูเกมทั้งหมด</button></div>'
}
function modal(html){$('#details').innerHTML=html;if(!dialog.open)dialog.showModal()}
function game(id){
 const g=games[id]
 modal('<div class="detailart art a'+id+'"></div><div class="inside"><div class="detailtitle"><h2 id="heading">'+g.name+'</h2>'+heart(id)+'</div><div class="sub">'+stat(g)+'<b></b>'+categories[g.cat]+'</div><p>'+g.desc+'</p>'+(id?'<div class="message">เกมตัวอย่าง · ยังไม่เปิดให้เล่น</div>':'<button class="green" data-do="launch">'+icon('play')+'เล่นครอสเวิร์ดคาเฟ่ ↗</button><button class="plain" data-do="guide">วิธีเล่น</button>')+'</div>')
}
let member=null, loading=false, failed=false, generation=0
const pending=new Set()
function displayAccount(name,ids,picture=0,tag=''){
  portrait=picture;handle=tag||''
  username=name
  fav.clear()
  for(const id of ids) fav.add(id)
  profile();banner();filter()
}
async function switchAccount(user,force=false){
  if(!force && member?.id===user?.id)return
  const version=++generation
  network.reset(null)
  photo=user?null:read('photo',null);recent=user?[]:read('recent',[])
  member=user;failed=false;loading=!!user
  dialog.close()
  if(!user)return displayAccount(read('name','ผู้เล่น'),read('favorites',[]),read('avatar',0))
  displayAccount('กำลังโหลด…',[])
  try{
    const data=await cloud.load(user.id)
    if(version===generation){photo=data.photo??null;recent=data.recent||[];displayAccount(data.name,data.ids,data.avatar,data.handle);network.reset(user.id,handle)}
  }catch{
    if(version===generation){failed=true;displayAccount('ลองอีกครั้ง',[])}
  }finally{if(version===generation)loading=false}
}
function showLogin(){
  modal('<form class="inside" id="signin"><h2 id="heading">เข้าสู่ระบบทีมทดสอบ</h2><p>ช่วงทดสอบ รับลิงก์ได้เฉพาะอีเมลทีมงาน ผู้เล่นทั่วไปยังเล่นและเก็บเกมโปรดในเครื่องได้</p><label>อีเมล<input type="email" autocomplete="email" required></label><button class="green">ส่งลิงก์เข้าใช้</button><p role="status"></p></form>')
  const form=$('#signin'), button=form.querySelector('button')
  form.onsubmit=async e=>{
    e.preventDefault();button.disabled=true
    try{
      await cloud.login(form.querySelector('input').value.trim())
      if(form.isConnected)modal('<div class="inside"><h2 id="heading">เช็กอีเมลของคุณ</h2><p>เปิดลิงก์ในเบราว์เซอร์นี้เพื่อเข้าสู่ระบบ หากไม่เห็นอีเมล ลองดูในจดหมายขยะ</p><button class="green" data-do="close">กลับหน้าหลัก</button></div>')
    }catch{
      form.querySelector('[role=status]').textContent='ส่งลิงก์ไม่ได้ โปรดตรวจอีเมลแล้วลองใหม่ภายหลัง'
      button.disabled=false
    }
  }
}
function problem(message){
  if(!dialog.open)return toast(message)
  let p=$('#problem')
  if(!p){p=document.createElement('p');p.id='problem';p.className='message';p.role='alert';$('#details .inside').append(p)}
  p.textContent=message
}
function form(action){
 const url='https://crossword-webgame.onrender.com/'
 if(action==='launch')return launchGame(url)
 if(action==='google')return cloud.google().catch(()=>problem('เชื่อมต่อ Google ไม่สำเร็จ'))
 if(action==='login')return showLogin()
 if(action==='logout')return Promise.resolve(network.offline()).then(()=>cloud.logout()).catch(()=>problem('ออกจากระบบไม่ได้ กรุณาลองอีกครั้ง'))
 if(action==='retry')return switchAccount(member,true)
 if(loading)return toast('กำลังโหลดบัญชี')
 const exit='<button type="button" class="plain" data-do="logout">ออกจากระบบ</button>'
 if(failed)return modal('<div class="inside"><h2 id="heading">โหลดข้อมูลไม่ได้</h2><button class="green" data-do="retry">ลองอีกครั้ง</button>'+exit+'</div>')
 const picker='<fieldset class="faces"><legend>รูปโปรไฟล์</legend>'+faces.map((face,i)=>'<label><input type="radio" name="portrait" aria-label="'+face+'" value="'+i+'" '+(i===portrait?'checked':'')+'><span>'+face+'</span></label>').join('')+'</fieldset>'
 const tag=member?'<label>ชื่อผู้ใช้ (ไม่บังคับ)<input id="handle" pattern="[a-zA-Z0-9_]{3,20}" maxlength="20" autocapitalize="none" placeholder="อังกฤษ ตัวเลข หรือ _ จำนวน 3–20 ตัว"></label><small>คนที่ค้นหาชื่อผู้ใช้ตรงกันจะเห็นชื่อและรูปของคุณ เพื่อนจะเห็นสถานะออนไลน์</small>':''
 const google=cloud.enabled?'<div id="oauth" '+(googleReady?'':'hidden')+'><button type="button" class="outline" data-do="google">เข้าสู่ระบบด้วย Google</button><a href="privacy.html" target="_blank" rel="noopener">ความเป็นส่วนตัว</a></div>':''
 modal('<form class="inside" id="setup"  ><h2 id="heading">แก้ไขโปรไฟล์</h2><div class="upload"><span id="previewPic"></span><label>เลือกรูปจากเครื่อง<input type="file" id="upload" accept="image/png,image/jpeg,image/webp"></label></div><small>JPG, PNG หรือ WebP ไม่เกิน 8 MB · เลือกอีโมจิเพื่อเปลี่ยนรูป</small>'+picker+'<label>ชื่อที่แสดง<input id="name" required maxlength="16" placeholder="ใส่ชื่อเล่น" autocomplete="nickname"></label>'+tag+'<button class="green">บันทึกโปรไฟล์</button>'+(member?'<p id="email"></p>'+exit:'<p>ผู้เยี่ยมชม · เก็บชื่อและเกมโปรดในเครื่องนี้</p>'+google+(cloud.enabled?'<button class="outline" type="button" data-do="login">เข้าสู่ระบบทีมทดสอบ</button>':''))+'</form>')
 let draft=photo,revision=0
 const preview=$('#previewPic'),submit=$('#setup .green')
 drawPhoto(preview,draft,portrait)
 $('#upload').onchange=async e=>{
   const file=e.target.files[0];if(!file)return
   const id=++revision;submit.disabled=true
   try{
     const next=await thumbnail(file)
     if(id!==revision||!preview.isConnected)return
     draft=next;drawPhoto(preview,draft,portrait)
     $('#problem')?.remove()
   }catch{if(preview.isConnected)problem('อ่านรูปไม่ได้ กรุณาเลือกรูป JPG, PNG หรือ WebP ไม่เกิน 8 MB')}
   finally{if(id===revision)submit.disabled=false;e.target.value=''}
 }
 for(const input of document.querySelectorAll('.faces input'))input.onclick=()=>{
   revision++;submit.disabled=false;draft=null;drawPhoto(preview,null,Number(input.value))
 }
 if(member)$('#handle').value=handle
 if(member)$('#email').textContent=member.email
 $('#name').value=username==='ผู้เล่น'?'':username
 $('#name').oninput=e=>e.target.setCustomValidity('')
 $('#setup').onsubmit=async e=>{
  e.preventDefault();const n=$('#name').value.trim()
  if(!n){$('#name').setCustomValidity('ใส่ชื่อเล่นก่อน');return $('#name').reportValidity()}
  const version=generation,button=e.target.querySelector('.green')
  button.disabled=true
  try{
    const pic=Number(e.target.elements.portrait.value)
    const nextHandle=member?$('#handle').value.toLowerCase():''
    if(member)await cloud.rename(member.id,n,pic,nextHandle||null,draft)
    else {save('name',n);save('avatar',pic);save('photo',draft)}
    if(version!==generation)return
    photo=draft;portrait=pic;handle=nextHandle;if(member)network.reset(member.id,handle);username=n;profile();if(button.isConnected)dialog.close();toast('บันทึกโปรไฟล์แล้ว')
  }catch(err){problem(err.code==='23505'?'ชื่อผู้ใช้นี้มีคนใช้แล้ว':'บันทึกโปรไฟล์ไม่ได้ ลองอีกครั้ง')}
  finally{button.disabled=false}
 }
}
document.addEventListener('click',async e=>{
 const el=e.target.closest('button');if(!el)return
 const d=el.dataset
 if(d.view||d.cat!==undefined){
  view=d.view||(view==='fav'?'fav':'all');category=Number(d.cat||0);$('#search').value='';filter();window.scrollTo(0,0)
 }else if(d.slide!==undefined||d.scroll){
  slide=d.scroll?(slide+Number(d.scroll)+slides.length)%slides.length:Number(d.slide);banner()
 }else if(d.fav!==undefined){
  if(loading||failed)return problem('เปิดโปรไฟล์เพื่อตรวจสอบการเชื่อมต่อ')
  const id=Number(d.fav),add=!fav.has(id),version=generation
  if(pending.has(id))return
  if(member){
    pending.add(id)
    try{await cloud.favorite(member.id,id,add)}
    catch{return problem('บันทึกเกมโปรดไม่ได้ ลองอีกครั้ง')}
    finally{pending.delete(id)}
    if(version!==generation)return
  }
  add?fav.add(id):fav.delete(id)
  if(!member)save('favorites',[...fav])
  document.querySelectorAll('[data-fav="'+id+'"]').forEach(b=>b.setAttribute('aria-pressed',fav.has(id)))
  $('#count').textContent=fav.size||'';if(view==='fav')filter()
  if(!dialog.open)toast(fav.has(id)?'เพิ่มในเกมโปรดแล้ว':'นำออกจากเกมโปรดแล้ว')
 }else if(d.game!==undefined)game(Number(d.game))
 else if(d.do==='close')dialog.close()
 else if(d.do==='guide')modal('<div class="inside"><h2 id="heading">วิธีเล่นครอสเวิร์ด</h2><ol><li>แต่ละคนจั่วเบี้ย 7 ตัว</li><li>เรียงคำแนวนอนหรือแนวตั้ง คำแรกผ่านดาวกลางกระดาน</li><li>ต่อคำใหม่ให้เชื่อมคำเก่า ทุกคำต้องสะกดถูก</li><li>ใช้ช่องโบนัสเพื่อเพิ่มคะแนน หรือแลกเบี้ยและผ่านตาได้</li></ol><button class="green" data-game="0">กลับไปที่เกม</button></div>')
 else if(d.do==='about')modal('<div class="inside"><h2 id="heading">โต๊ะเพื่อน</h2><p>พื้นที่รวมบอร์ดเกมสำหรับเพื่อนและครอบครัว</p><p>รุ่นตัวอย่างหน้าแรก เกมอื่น ๆ เป็นแนวคิดสำหรับอนาคต ข้อมูลผู้เยี่ยมชมเก็บในเบราว์เซอร์นี้</p><p>Icons by IconSaga · <a href="https://iconsaga.com" target="_blank" rel="noopener">iconsaga.com</a></p></div>')
 else if(d.do)form(d.do)
})
$('#search').oninput=()=>{view='all';category=0;filter()}
document.addEventListener('keydown',e=>{if(e.key==='/'&&!dialog.open&&document.activeElement!==$('#search')){e.preventDefault();$('#search').focus()}})
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
const network=friends({modal,faces,profile:()=>form('profile'),toast})
profile();banner();filter()
if(cloud.enabled)cloud.start(switchAccount).catch(()=>toast('เชื่อมระบบสมาชิกไม่ได้ ใช้โหมดผู้เยี่ยมชม'))
if(cloud.enabled)cloud.googleEnabled().then(ok=>{googleReady=ok;dashboard();if($('#oauth'))$('#oauth').hidden=!ok}).catch(()=>{})
