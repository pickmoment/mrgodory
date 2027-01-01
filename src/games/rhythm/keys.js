export const laneKeys={2:['F','J'],4:['D','F','J','K']}
export function keyboardInput(lanes,code){
  if(code==='Space'||code==='ArrowDown') return 'swipe'
  if(code==='Escape') return 'pause'
  if(lanes===2&&code==='ArrowLeft') return 0
  if(lanes===2&&code==='ArrowRight') return 1
  const lane=laneKeys[lanes].findIndex(key=>code==='Key'+key)
  return lane<0?null:lane
}
