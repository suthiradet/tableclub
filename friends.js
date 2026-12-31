import {social} from './members.js'

export function friends({modal,faces,profile,toast}) {
  const $=s=>document.querySelector(s)
  const esc=value=>String(value??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
  const btn=(op,label,id='')=>'<button type="button" data-social="'+op+'" data-id="'+esc(id)+'">'+label+'</button>'
  const badge=$('#socialBadge'),strip=$('#onlineFriends')
  let user=null,tag='',people=[],epoch=0,thread='',timer,chatTimer,playing=false,serial=0,chatSerial=0
  const find=id=>people.find(p=>p.id===id)
  const status=p=>p.playing?'กำลังเล่นครอสเวิร์ด':p.online?'ออนไลน์':'ออฟไลน์'
  const face=p=>'<span class="friendFace '+(p.online?'online':'')+'">'+faces[p.avatar]+'</span>'
  const identity=p=>face(p)+'<span class="identity"><b>'+esc(p.name)+'</b><small>'+esc(p.handle?'@'+p.handle:'ไม่มีชื่อผู้ใช้')+'</small></span>'
  function notify(s){
    const msg=$('#socialNote')
    if(msg)msg.textContent=s
    else toast(s)
  }
  function error(e){
    notify(e.message==='too_many'?'ส่งถึงขีดจำกัดแล้ว ลองใหม่ภายหลัง':e.message==='handle_required'?'ตั้งชื่อผู้ใช้ก่อนส่งคำขอ':'ทำรายการไม่ได้ กรุณาลองอีกครั้ง')
  }
  function row(p){
    const id=p.id
    let actions=''
    if(p.state==='in')actions=btn('accept','รับ',id)+btn('remove','ปฏิเสธ',id)
    else if(p.state==='out')actions=btn('remove','ยกเลิกคำขอ',id)
    else if(p.state==='friend')actions=btn('chat','แชต'+(p.unread?' ('+p.unread+')':''),id)
    else actions=btn('request','เพิ่มเพื่อน',id)
    return '<div class="friendRow">'+identity(p)+(p.state==='friend'?'<small>'+status(p)+'</small>':'')+actions+'</div>'
  }
  function render(){
    const count=people.reduce((n,p)=>n+(p.state==='in'?1:p.unread),0)
    badge.textContent=count||''
    const online=people.filter(p=>p.state==='friend'&&p.online)
    strip.hidden=!online.length||!$('#see')||$('#see').hidden
    strip.innerHTML=online.length?'<strong>เพื่อนออนไลน์ · '+online.length+'</strong><div>'+online.map(p=>btn('chat',face(p)+esc(p.name)+(p.playing?' · ครอสเวิร์ด':''),p.id)).join('')+'</div>':''
    if(!$('#people'))return
    $('#people').innerHTML=[['in','คำขอที่ได้รับ'],['friend','เพื่อนของฉัน'],['out','ส่งคำขอแล้ว']].map(([key,label])=>{
      const list=people.filter(p=>p.state===key)
      return list.length?'<h3>'+label+' · '+list.length+'</h3>'+list.map(row).join(''):''
    }).join('')||'<p>ยังไม่มีเพื่อน ลองค้นหาด้วยชื่อผู้ใช้ของเพื่อน</p>'
  }
  async function refresh(){
    if(!user)return
    const n=++serial
    const rows=await social('list','',playing?'game':'')
    if(n!==serial)return
    people=rows
    if(thread&&$('#talkLog')&&find(thread)?.state!=='friend')open()
    render()
  }
  function stopChat(){
    clearInterval(chatTimer);thread='';chatSerial++
  }
  function reset(uid,handle){
    epoch++;serial++;stopChat();clearInterval(timer)
    if(user!==uid){people=[];playing=false}
    user=uid;tag=handle;render()
    if(!user)return
    refresh().catch(()=>{})
    timer=setInterval(()=>refresh().catch(()=>{}),30000)
  }
  function open(){
    stopChat()
    if(!user){
      modal('<div class="inside social"><h2 id="heading">เพื่อน</h2><p>เข้าสู่ระบบเพื่อเพิ่มเพื่อน แชต และส่งคำเชิญเข้าห้องครอสเวิร์ด</p>'+btn('profile','เปิดโปรไฟล์เพื่อเข้าสู่ระบบ')+'</div>')
      return
    }
    modal('<div class="inside social"><h2 id="heading">เพื่อน</h2>'+
      (tag?'<p>ชื่อของคุณ <b>@'+esc(tag)+'</b></p>':btn('profile','ตั้งชื่อผู้ใช้เพื่อให้เพื่อนค้นหา'))+
      '<form id="friendSearch"><input aria-label="ชื่อผู้ใช้ของเพื่อน" maxlength="21" required placeholder="ค้นหา @ชื่อผู้ใช้ แบบเต็ม"><button>ค้นหา</button></form><div id="found"></div><div id="socialNote" role="status"></div>'+
      '<label class="playing"><input type="checkbox" id="playing" '+(playing?'checked':'')+'> แสดงว่ากำลังเล่นครอสเวิร์ด</label><div id="people"></div></div>')
    render();refresh().catch(error)
    $('#playing').onchange=async e=>{
      playing=e.target.checked
      try{await refresh()}catch(err){playing=!playing;e.target.checked=playing;error(err)}
    }
    $('#friendSearch').onsubmit=async e=>{
      e.preventDefault()
      const form=e.target, name=form.querySelector('input').value.trim().replace(/^@/,'').toLowerCase()
      $('#socialNote').textContent='';$('#found').replaceChildren()
      if(name===tag)return notify('นี่คือชื่อของคุณ')
      if(!/^[a-z0-9_]{3,20}$/.test(name))return notify('ใช้ตัวอักษรอังกฤษ ตัวเลข หรือ _ จำนวน 3–20 ตัว')
      const button=form.querySelector('button');button.disabled=true
      try{
        const p=await social('find',name)
        if(form.isConnected)$('#found').innerHTML=p?row(find(p.id)||p):'<p>ไม่พบผู้ใช้ชื่อนี้</p>'
      }catch(err){error(err)}finally{button.disabled=false}
    }
  }
  async function history(force=false){
    const log=$('#talkLog'),id=thread
    if(!log||!id||document.hidden||!$('dialog').open)return
    const n=++chatSerial
    const messages=await social('chat',id)
    if(n!==chatSerial||!log.isConnected)return
    const last=String(messages.at(-1)?.id||0)
    if(last===log.dataset.last)return
    const scroll=force||!log.dataset.last||log.scrollHeight-log.clientHeight-log.scrollTop<48
    log.dataset.last=last
    log.innerHTML=messages.map(m=>{
      const text=m.invite?'<a target="_blank" rel="noopener" href="https://crossword-webgame.onrender.com/?room='+encodeURIComponent(m.body)+'">เข้าห้อง '+esc(m.body)+' ↗</a>':esc(m.body)
      return '<div class="'+(m.mine?'mine':'theirs')+'">'+text+'<time>'+new Date(m.sent).toLocaleString('th-TH',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+'</time></div>'
    }).join('')||'<p>เริ่มคุยหรือส่งรหัสห้องให้เพื่อน</p>'
    if(scroll)log.scrollTop=log.scrollHeight
    if(find(id)){find(id).unread=0;render()}
  }
  function chat(id){
    const p=find(id)
    if(p?.state!=='friend')return open()
    stopChat();thread=id
    modal('<div class="inside social">'+btn('open','‹ เพื่อน')+'<h2 id="heading">'+esc(p.name)+'</h2><div class="friendRow">'+face(p)+'<small>'+status(p)+'</small>'+btn('forget','เลิกเป็นเพื่อน',id)+'</div><div id="talkLog" role="log"></div><div id="socialNote" role="status"></div>'+
      '<form id="send"><input aria-label="ข้อความ" placeholder="พิมพ์ข้อความ…" required maxlength="500"><button>ส่ง</button></form>'+
      '<details><summary>ชวนเข้าห้องครอสเวิร์ด</summary><p>สร้างห้องในเกม แล้วกรอกรหัสที่ได้รับ</p><form id="invite"><input aria-label="รหัสห้อง" required maxlength="5" pattern="[A-Za-z0-9]{5}" placeholder="รหัส 5 ตัว"><button>ส่งคำเชิญ</button></form></details></div>')
    for(const form of [$('#send'),$('#invite')])form.onsubmit=async e=>{
      e.preventDefault()
      const field=form.querySelector('input'),button=form.querySelector('button'),text=field.value.trim()
      if(!text||button.disabled)return
      button.disabled=true;$('#socialNote').textContent=''
      try{
        await social(form.id,id,form.id==='invite'?text.toUpperCase():text)
        if(!form.isConnected)return
        if(field.value.trim()===text)field.value=''
        await history(true)
      }catch(err){error(err)}finally{button.disabled=false}
    }
    history().catch(error)
    chatTimer=setInterval(()=>history().catch(()=>{}),5000)
  }
  document.addEventListener('click',async e=>{
    const b=e.target.closest('[data-social]')
    if(!b)return
    const {social:op,id}=b.dataset,version=epoch
    if(op==='profile')return profile()
    if(op==='open')return open()
    if(op==='chat')return chat(id)
    if(op==='request'&&!tag)return notify('ตั้งชื่อผู้ใช้ในโปรไฟล์ก่อน')
    if(op==='forget'&&!confirm('เลิกเป็นเพื่อนและลบประวัติแชตของทั้งสองคนหรือไม่?'))return
    b.disabled=true
    try{
      await social(op==='forget'?'remove':op,id)
      if(epoch!==version)return
      if($('#found'))$('#found').replaceChildren()
      if(op==='forget')open()
      await refresh()
      notify(({request:'ส่งคำขอแล้ว',accept:'เพิ่มเพื่อนแล้ว',remove:'ลบคำขอแล้ว',forget:'เลิกเป็นเพื่อนแล้ว'})[op])
    }catch(err){if(epoch===version)error(err)}finally{b.disabled=false}
  })
  $('dialog').addEventListener('close',()=>{if(!$('dialog').open)stopChat()})
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){refresh().catch(()=>{});history().catch(()=>{})}})
  return {reset,render,offline:()=>user?social('offline').catch(()=>{}):null}
}
