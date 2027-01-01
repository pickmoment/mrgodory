function shuffleWith(deck,index){
  for(let i=deck.length-1;i>0;i--){
    const j=index(i)
    ;[deck[i],deck[j]]=[deck[j],deck[i]]
  }
  return deck
}

export function shuffle(deck){
  const random=crypto.getRandomValues(new Uint32Array(deck.length))
  return shuffleWith(deck,i=>random[i]%(i+1))
}

export const randomShuffle=(deck,rng=Math.random)=>shuffleWith(deck,i=>Math.floor(rng()*(i+1)))
