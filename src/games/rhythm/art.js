const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')

// A festival drum and two beaters, drawn with the same vermilion and indigo as the pads.
export const drum=`<svg class="rhDrum" aria-hidden="true" viewBox="0 0 320 248">
  <defs>
    <linearGradient id="rhWood" x2="0" y2="1">
      <stop stop-color="#ec7244"/><stop offset=".44" stop-color="#b93226"/><stop offset="1" stop-color="#611e32"/>
    </linearGradient>
    <linearGradient id="rhRim" x2=".4" y2="1">
      <stop stop-color="#fff7b8"/><stop offset=".5" stop-color="#f1ae55"/><stop offset="1" stop-color="#bf652d"/>
    </linearGradient>
  </defs>
  <g stroke-linecap="round">
    <path fill="none" stroke="#ffc56f" stroke-width="3" d="M31 77l-8-8m12 24-20-6m23-23-2-9m216 44 20-13m-15 27 30-6m-39-21 4-14"/>
    <g fill="#fff2a6"><path d="m276 30 3 11 11 3-11 3-3 11-3-11-11-3 11-3Z"/><circle cx="26" cy="124" r="3"/><circle cx="243" cy="22" r="3"/></g>
    <g transform="translate(146 123) rotate(-14)">
      <path fill="url(#rhWood)" stroke="#55182b" stroke-width="5" d="M-99 0V38a99 79 0 0 0 198 0V0"/>
      <path fill="none" stroke="#fab561" stroke-width="4" d="M-99 36a99 74 0 0 0 198 0M-98 5l7 50 13-14 13 48 17-24 20 40L-9 74l23 35 20-39 21 26 13-45 14 16 10-48"/>
      <path fill="none" stroke="#44202a" stroke-width="6" d="M-99 45a99 76 0 0 0 198 0"/>
      <g transform="scale(1 .82)">
        <circle r="102" fill="url(#rhRim)" stroke="#571c23" stroke-width="5"/>
        <circle r="91" fill="#ffeab0" stroke="#bb4b2b" stroke-width="2"/>
        ${repeat(40,i=>`<circle transform="rotate(${i*9})" cx="96" r="2.9" fill="#773623"/>`)}
        <circle r="79" fill="#1c446e" stroke="#81352a" stroke-width="3"/>
        <path d="M-79 0a79 79 0 0 1 158 0a39.5 39.5 0 0 1-79 0a39.5 39.5 0 0 0-79 0" fill="#dd4034"/>
        <path d="M-72-16Q-49-81 17-71M74 12Q58 72-8 73" fill="none" stroke="#fff7bb" opacity=".45" stroke-width="3"/>
      </g>
    </g>
    <g stroke="#482135" stroke-width="4">
      <path d="M63 13l44 93-8 4L51 20q-3-14 12-7M241 14l-65 116 8 4 71-112q2-13-14-8" fill="#ffc777"/>
      <circle cx="105" cy="107" r="14" fill="#ffe6a0"/><circle cx="181" cy="130" r="14" fill="#ffe6a0"/>
      <path d="M53 15l12 24m182-19-16 26" stroke="#db3529" stroke-width="11"/>
      <path d="M67 42l3 6m159 0-4 7" stroke="#2c797d" stroke-width="9"/>
    </g>
  </g>
</svg>`
