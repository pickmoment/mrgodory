import {month} from '../cards/model.js'

export function bindGestures(table,{rules,card,captionLabel,play,onOrder,redraw}){
  const loupe=document.getElementById('loupe')
  let drag,suppressTap=false
  const previewCards='#hand .card,#field .card'
  function previewCard(el){
    const id=+el.dataset.id
    loupe.innerHTML=card(id)+'<b>'+captionLabel(id)+'</b>'
    loupe.classList.toggle('below',el.getBoundingClientRect().top<innerHeight*.48)
    loupe.hidden=false
    suppressTap=true
    drag.preview=el
  }
  table.oncontextmenu=e=>{
    if(e.target.closest(previewCards)) e.preventDefault()
  }
  table.onpointerdown=e=>{
    if(drag || e.button!==0) return
    suppressTap=false
    const el=e.target.closest(previewCards)
    if(!el) return
    el.setPointerCapture(e.pointerId)
    const id=+el.dataset.id
    const floor=!!el.closest('#field')
    const sweep=el.matches('.manualCollect .taking')
    drag={x:e.clientX,y:e.clientY,el,id,floor,sweep,pointer:e.pointerId}
    drag.hold=setTimeout(()=>previewCard(el),350)
    if((!floor || el.hasAttribute('data-field')) && rules().hint!==2){
      for(const node of table.querySelectorAll(floor?'#hand .card':'#field .card')){
        if(month(+node.dataset.id)===month(id)){
          el.classList.add('pressed')
          node.classList.add('pressed')
        }
      }
    }
  }
  table.onpointermove=e=>{
    if(!drag || drag.pointer!==e.pointerId) return
    if(drag.preview){
      const el=document.elementFromPoint(e.clientX,e.clientY)?.closest(previewCards)
      if(el && el!==drag.preview) previewCard(el)
      return
    }
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(Math.hypot(dx,dy)<8) return
    clearTimeout(drag.hold)
    if(drag.sweep){
      for(const card of table.querySelectorAll('.taking')) card.style.translate='0 '+Math.max(0,dy)+'px'
    }else if(!drag.floor && (rules().sort||drag.el.dataset.play)){
      drag.el.style.transform=`translate(${dx}px,${dy}px) rotate(${dx/15}deg)`
      drag.el.style.zIndex=10
    }
  }
  function clearDrag(){
    if(drag){
      clearTimeout(drag.hold)
      loupe.hidden=true
      drag.el.style.transform=''
      drag.el.style.zIndex=''
    }
    table.querySelectorAll('.pressed,.taking').forEach(el=>{el.classList.remove('pressed');el.style.translate=''})
    drag=null
  }
  table.onpointercancel=clearDrag
  window.addEventListener('blur',clearDrag)
  table.onpointerup=e=>{
    if(!drag || drag.pointer!==e.pointerId) return
    const {el,x,y,id,sweep,floor,preview}=drag
    clearDrag()
    if(preview || !el.isConnected) return
    const dx=e.clientX-x,dy=e.clientY-y
    if(sweep){
      if(dy>24) play('collect')
    }else if(floor){
      suppressTap=Math.hypot(dx,dy)>15
    }else if(rules().sort && Math.abs(dx)>18 && Math.abs(dx)>Math.abs(dy)){
      const cards=[...table.querySelectorAll('#hand .card')]
      const current=cards.map(c=>+c.dataset.id)
      const target=cards.reduce((nearest,c)=>{
        const box=c.getBoundingClientRect()
        const dist=Math.hypot(box.left+box.width/2-e.clientX,box.top+box.height/2-e.clientY)
        return dist<nearest.dist?{dist,id:+c.dataset.id}:nearest
      },{dist:Infinity})
      const index=current.indexOf(target.id)
      current.splice(current.indexOf(id),1)
      current.splice(index,0,id)
      onOrder(current)
      redraw()
    }else if(-dy>36 && el.dataset.play) play(id)
    else if(Math.hypot(dx,dy)>15) redraw()
  }
  return {
    cancel(){if(drag) clearDrag()},
    suppressClick:event=>suppressTap && event.detail
  }
}
