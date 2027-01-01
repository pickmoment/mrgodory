import * as connect from './connect.js'
import * as memory from './memory.js'
import * as magpie from './magpie.js'
import * as spell from './spell.js'
import * as math from './math.js'
import * as sudoku from './sudoku.js'
import * as tactics from './tactics.js'
import {games,gameIds,localDate,schedule,seeded,saveRound,streakAt,total,rank,ranks,thresholds,scoresFor,compareScore} from './progress.js'
import {icon,landscape} from './art.js'

const modules={connect,memory,magpie,spell,math,sudoku,tactics}
const key='godory.dojo.v1'
const levels=['초급','중급','고급']
function read(){
  try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}
}
const button=(action,label,gold=false)=>`<button data-dojo="${action}" class="${gold?'gold':''}">${label}</button>`
function growth(state){
  const step=rank(state),target=thresholds[step+1]
  return `<p class="djRank"><strong>${ranks[step]}</strong> 누적 ${state.points||0}점 · ${target?ranks[step+1]+'까지 '+(target-(state.points||0))+'점':'최고 등급'}</p>`
}

export function mountDojo(root,{card,sound,exit,finish,invite}){
  let level=1,active,state=read(),date=localDate(),warning=''
  const controller=new AbortController()
  function stop(){
    active?.abort()
    active=null
    root.querySelector('dialog')?.close()
  }
  function page(title,content,back='menu',extra=''){
    stop()
    root.innerHTML=`<div class="djShell">
      <div class="djBar">${button(back,back==='exit'?'‹ 시작 화면':'‹ 도장')}<h2 tabindex="-1">${title}</h2>${extra}</div>
      ${warning?`<p role="alert">${warning}</p>`:''}${content}
      <dialog class="djDialog" aria-labelledby="djTitle"></dialog></div>`
    root.scrollTop=0
    root.querySelector('h2').focus({preventScroll:true})
  }
  function modal(title,content){
    const box=root.querySelector('dialog')
    box.innerHTML=`<h2 id="djTitle">${title}${button('close','닫기')}</h2>${content}`
    box.showModal()
  }
  function challenge(scores){
    const other=compareScore(invite,date)
    if(other===null) return invite?'<p>지난 도전은 마감됐어요. 오늘의 문제로 시작하세요.</p>':''
    const diff=total(scores)-other
    return `<p>친구 기록 ${other}점${scores.length===5?' · '+(diff===0?'동점!':Math.abs(diff)+'점 '+(diff>0?'앞섰어요':'뒤졌어요')):''}</p>`
  }
  function menu(){
    date=localDate()
    if(!warning) state=read()
    const scores=scoresFor(state,date),count=scores.length
    const list=schedule(date)
    page('두뇌 도장',`
      <section class="djHero">
        ${landscape}
        <div class="djLead">${+date.slice(5,7)}월 ${+date.slice(-2)}일 · ${streakAt(state,date)}일 연속 완주</div>
        <h2>오늘의 도전 <small>${count} / 5</small></h2>
        <p>${count===5?'완주 · '+total(scores)+'점 / 500점':'다음 놀이 · '+games[list[count]][0]}</p>
        ${challenge(scores)}
        ${button('daily',count===5?'결과 보기':count?'이어서 도전':'도전 시작',true)}
      </section>
      <div class="djPick"><h3>자유 놀이</h3><div role="group" aria-label="난이도">
        ${levels.map((name,i)=>`<button data-level="${i+1}" aria-pressed="${level===i+1}">${name}</button>`).join('')}
      </div></div>
      <div class="djGames">${[...gameIds,'stats'].map(id=>{
        const [name,skill,description]=games[id]||['성장 기록',ranks[rank(state)],'전적과 보상 보기']
        return `<button data-dojo="${id}">${icon(id)}<small>${skill}</small><strong>${name}</strong><span>${description}</span></button>`
      }).join('')}</div>`,'exit',button('about','이용 안내'))
  }
  function records(){
    page('성장 기록',`<section class="djPanel">${growth(state)}
      <h3>최근 7판 점수</h3>
      <div class="djRows">${gameIds.map(id=>{
        const s=state.stats?.[id]
        return `<div><div><b>${games[id][0]}</b><small>${games[id][1]}</small></div>
          <div class="djBars">${(s?.recent||[]).map(n=>`<span style="--score:${n}%">${n}</span>`).join('')}</div>
          <div>${s?s.count+'판 '+s.wins+'승':'기록 없음'}<small>${s?'최고 '+s.best+'점':''}</small></div></div>`
      }).join('')}</div>
      <p>오른쪽이 최근 점수입니다. 도전과 자유 놀이의 모든 난이도를 합산합니다.</p>
      <h3>오늘의 도전 보상</h3>
      <p>최장 연속 완주 ${state.bestStreak||0}일</p>
      <p>${state.bestStreak?'✓ ':'첫 완주 · '}도장 문하생 칭호와 까치 프로필<br>${state.bestStreak>=3?'✓ ':'3일 연속 · '}비취 테마<br>${state.bestStreak>=7?'✓ ':'7일 연속 · '}꾸준한 수련가 칭호</p>
      <p>시작 화면의 내 기록 · 도감에서 선택하세요.</p></section>`)
  }
  function summary(unlocked=''){
    const scores=scoresFor(state,date)
    page('도전 완주',`<section class="djPanel djResult">${icon('stats')}
      <p>${date} · ${state.streak}일 연속 완주</p>
      <h2>${total(scores)}점 <small>/ 500점</small></h2>${challenge(scores)}
      <div class="djSummary">${schedule(date).map((id,i)=>`<div>${games[id][0]} <b>${scores[i]}점</b></div>`).join('')}</div>
      ${growth(state)}
      ${unlocked?`<p>보상 획득 · ${unlocked}</p>`:''}
      ${button('copy','친구에게 보낼 기록 링크 복사',true)}
      <div class="djCopied" role="status"></div>
      <p>오늘까지 같은 문제로 겨룰 수 있어요. 링크에는 날짜와 총점만 담겨요.</p>
      ${button('stats','성장 기록과 보상')}${button('menu','자유 놀이')}</section>`)
  }
  function start(id,daily=false){
    const index=scoresFor(state,date).length
    const title=games[id][0],difficulty=daily?1:level
    page(title,`<div class="djSub">${daily?'오늘의 도전 · '+(index+1)+' / 5':'자유 놀이 · '+levels[level-1]}</div>
      <div class="djPlay"></div>`,'leave',button('help','게임 방법'))
    active=new AbortController()
    const {signal}=active
    const end=({score,win,detail})=>{
      if(signal.aborted) return
      if(!warning) state=read()
      if(daily&&(date!==localDate()||scoresFor(state,date).length!==index)){
        menu()
        return modal('도전 갱신','<p>날짜가 바뀌거나 다른 창에서 도전을 마쳐 진행 상황을 다시 불러왔습니다.</p>')
      }
      const best=state.bestStreak||0
      const complete=saveRound(state,{id,date,daily,score,win})
      try{
        localStorage.setItem(key,JSON.stringify(state))
        finish({win,points:score,badge:complete,streak:state.streak})
      }catch{warning='기기에 저장할 수 없어 도장을 나가면 기록이 사라질 수 있습니다.'}
      if(complete){
        const rewards={1:'도장 문하생 칭호와 까치 프로필',3:'비취 테마',7:'꾸준한 수련가 칭호'}
        return summary(state.streak>best?rewards[state.streak]:'')
      }
      const next=schedule(date)[index+1]
      page(title,`<section class="djPanel djResult">${icon(id)}
        <p>${daily?'오늘의 도전 '+(index+1)+' / 5':levels[difficulty-1]} · ${win?'성공':'아쉬워요'}</p>
        <h2>${score}점 <small>/ 100점</small></h2><p class="djDetail"></p>
        ${growth(state)}
        ${daily?button('daily','다음 · '+games[next][0],true):button(id,'한 판 더',true)}
        ${button('menu','도장으로')}</section>`)
      root.querySelector('.djDetail').textContent=detail
    }
    const cleanup=modules[id].mount({root:root.querySelector('.djPlay'),card,sound,finish:end,
      rng:daily?seeded(date+':'+id):Math.random,daily,level:difficulty,signal})
    if(cleanup) signal.addEventListener('abort',cleanup,{once:true})
    root.querySelector('[data-dojo="help"]').onclick=()=>modal(title,modules[id].help)
  }
  root.addEventListener('click',async e=>{
    const b=e.target.closest('button')
    if(!b) return
    if(b.dataset.level){
      level=+b.dataset.level
      for(const option of root.querySelectorAll('[data-level]')) option.setAttribute('aria-pressed',option===b)
      return
    }
    const action=b.dataset.dojo
    if(gameIds.includes(action)) return start(action)
    switch(action){
      case 'exit':return exit()
      case 'menu':return menu()
      case 'close':return root.querySelector('dialog').close()
      case 'stats':return records()
      case 'leave':return modal('도장으로 돌아갈까요?',`<p>지금 풀고 있는 판은 처음부터 다시 시작합니다. 이미 마친 판은 유지됩니다.</p>${button('menu','도장으로 돌아가기',true)}`)
      case 'daily':{
        if(date!==localDate()) return menu()
        const index=scoresFor(state,date).length
        return index===5?summary():start(schedule(date)[index],true)
      }
      case 'about':return modal('이용 안내',`<p>오늘의 도전은 매일 바뀌는 초급 놀이 다섯 판입니다. 승패와 관계없이 각 판을 마치면 점수가 저장돼요. 기기 시각 자정에 새 도전이 열립니다.</p>
        <p>완주 후 기록 링크를 복사해 친구와 비교해 보세요. 링크의 점수는 별도로 인증하지 않습니다.</p>
        <p>자유 놀이는 난이도를 고른 뒤 원하는 만큼 즐기세요. 누적 점수에 따라 ${ranks.join(' → ')} 순서로 올라갑니다.</p>
        <p>기록은 이 브라우저에만 저장되며 사이트 데이터를 지우면 사라집니다.</p>`)
      case 'copy':{
        const box=root.querySelector('.djCopied')
        const link=location.origin+location.pathname+'#dojo='+date+'&score='+total(scoresFor(state,date))
        try{await navigator.clipboard.writeText(link);box.textContent='링크를 복사했어요.'}
        catch{
          box.innerHTML='<input aria-label="기록 링크" readonly>'
          box.firstChild.value=link
          box.firstChild.select()
        }
      }
    }
  },{signal:controller.signal})
  menu()
  return ()=>{stop();controller.abort()}
}
