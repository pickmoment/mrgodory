// The wooden mask uses the same curves on both sides, with different headdresses.
export function mask(stage){
  if(stage===13) return '<svg class="dg-mask" viewBox="0 0 140 140" aria-hidden="true"><circle cx="70" cy="70" r="67" fill="#ffdf9d"/><image href="./assets/magpie.svg" x="2" y="18" width="136" height="102"/></svg>'
  const color=['#b7c9df','#df6752','#ffead8','#d89677','#74bfbd','#e1a553','#b64a39','#e4dbe7','#62b6a5','#be714e','#f49258','#d6beae'][stage-1]
  const ears=stage===3||stage===8?'<path fill="'+color+'" d="M29 64Q11 45 16 8Q48 20 55 49"/><path fill="#af3b49" d="M32 51L22 20L43 46"/>':
    stage===6?'<circle fill="'+color+'" cx="28" cy="43" r="18"/><circle fill="#2d1d31" cx="28" cy="43" r="10"/>':
    '<path fill="#ffe8b3" d="M28 57Q9 41 16 13Q27 37 49 35L50 53Z"/>'
  const cheek=stage===3||stage===8?'<path d="M21 63L9 59L27 88L15 85L59 116M29 85L57 103L47 106Z" fill="'+color+'"/>':''
  const face='<path fill="'+color+'" d="M70 30Q19 26 21 71L28 95L43 103Q54 128 70 126"/>'+cheek+
    '<path fill="#261932" d="M27 52L35 66Q46 64 64 75L53 58L42 58Z"/>'+
    '<path fill="#ffe688" d="M35 69Q55 68 59 79Q39 84 35 69Z"/><ellipse cx="49" cy="75" fill="#29192f" rx="2" ry="4"/>'+
    '<path fill="#a83237" d="M26 78L51 86L31 86ZM36 90L53 90L42 95ZM49 39L68 55V45Z"/>'+
    '<path fill="#fff4da" d="M46 98L52 115L56 104Z"/>'
  const hat=stage===12?'<path d="M40 38L47 4H93L100 38L137 51Q70 58 3 51Z" fill="#1e1226" stroke="#d5ac76"/><path d="M41 35H99" stroke="#b2483f" stroke-width="6"/>':''
  const pair=art=>art+'<g transform="translate(140 0) scale(-1 1)">'+art+'</g>'
  const flame='<path fill="#de4a34" d="M70 40Q36 30 51 9L64 22Q69 4 91 2Q74 14 84 28L89 22L89 40Z"/><path fill="#ffdc80" d="M64 36Q72 31 71 21L78 32L78 37Z"/>'
  const antler='<path fill="#d9a85b" d="M26 55L7 26L10 12L18 29L31 32L25 7L35 18L41 32L48 24L44 43Z"/>'
  const crest={
    1:'<path d="M71 9V38M59 16L83 31M59 31L83 16M64 12L71 18L78 12" fill="none" stroke="#cef4ff" stroke-width="4"/>',
    2:flame,
    3:pair('<path d="M19 82L4 85L25 90L1 103L30 96L9 118L37 101" fill="#fff3e7"/>'),
    4:'<path d="M56 91L70 83L85 91L70 119Z" fill="#f2ae53"/>',
    5:pair('<path d="M27 39Q4 59 10 116Q18 96 27 92L25 123L42 106Q12 75 39 37Z" fill="#201a2a"/>'),
    6:pair('<path d="M27 65L41 81L30 76L42 93L20 82M49 31L57 53L46 43M57 34L59 45L53 35" fill="#201421"/>'),
    7:'<ellipse cx="70" cy="92" rx="18" ry="12" fill="#cf7c71"/>'+pair('<ellipse cx="63" cy="92" rx="3" ry="5" fill="#281929"/><path fill="#f7e2b4" d="M53 112Q34 108 38 86L49 98Z"/>'),
    8:'<path d="M74 19Q55 33 78 48Q48 46 56 28Q60 20 74 19" fill="#ffe799"/>',
    9:pair('<path fill="none" stroke="#f4c881" stroke-width="3" d="M67 92Q34 86 29 114Q26 137 5 115M62 88Q12 99 4 64"/>')+'<circle cx="70" cy="113" r="10" fill="#fff1a8"/>',
    10:pair('<path fill="none" stroke="#f9e0a6" stroke-width="3" d="M39 52L40 48M47 56L48 53M41 60L43 61"/>'),
    11:flame+pair('<path fill="#e54736" d="M41 42L24 25L20 36L2 19L16 52L1 46L21 70Z"/>')+'<path fill="#ffca7d" d="M56 90L70 79L84 90L70 110Z"/>',
    12:hat
  }
  const ornaments=[9,10].includes(stage)?antler:stage===12?'':ears
  return '<svg class="dg-mask" viewBox="0 0 140 140" aria-hidden="true"><circle cx="70" cy="70" r="65" fill="#e4a556" opacity=".17"/><circle cx="70" cy="70" r="58" stroke="#e7c380" fill="none" stroke-dasharray="2 4"/><g stroke="#211429" stroke-width="2.6" stroke-linejoin="round">'+pair(ornaments)+pair(face)+'<path fill="#231629" d="M57 86L70 83L83 86L70 96Z M55 103Q70 108 85 103Q70 122 55 103"/><path d="M70 35L62 49L70 61L78 49Z" fill="#a23938"/>'+crest[stage]+'</g></svg>'
}
