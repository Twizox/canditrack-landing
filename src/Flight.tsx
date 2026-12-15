export default function Flight() {
  return <svg className="flight" aria-hidden="true" viewBox="0 0 760 640" fill="none">
    <SkyDefs/>
    <g clipPath="url(#frame)">
      <path fill="url(#sky)" d="M0 0h760v640H0z"/>
      <circle cx="495" cy="370" r="205" fill="url(#sun)"/>
      <circle cx="495" cy="370" r="74" fill="#fffbef"/>
      <g fill="#fff" opacity=".65">
        <use href="#cloud" transform="translate(48 261) scale(1.37)"/>
        <use href="#cloud" transform="translate(565 285) scale(1.2)"/>
        <use href="#cloud" transform="translate(165 155) scale(.8)"/>
        <use href="#cloud" transform="translate(315 345) scale(.6)"/>
      </g>
      <path d="M70 407L141 370 176 381 222 369 324 411 364 399 396 405 520 376 538 381 633 337 723 374V630H70Z" fill="#d5bffa"/>
      <path d="M69 362L176 399 207 392 347 442 392 425 432 430 552 397 592 402 694 366 742 380V634H69Z" fill="#bc9ef4"/>
      <path d="M51 372C167 362 250 481 438 457L621 540 536 631H30Z" fill="url(#land)"/>
      <path d="M730 362C649 369 584 447 485 448C357 450 297 495 216 550L314 648H730Z" fill="url(#land2)"/>
      <path d="M489 448C408 464 420 476 471 481S596 492 481 524S434 572 535 608H311C227 503 617 504 450 485C376 477 420 458 489 448Z" fill="#e1d3ff"/>
      <path d="M45 419C249 420 182 531 425 558L492 640H45Z" fill="#7851d7"/>
      <path d="M710 433C619 448 656 524 451 559L377 629H710Z" fill="#5630b5"/>
      {Array.from({ length: 68 }, (_,i) => {
        const x=128+i*8, y=x<405 ? 435+(x-128)*.49 : 579-(x-405)*.45
        return <path key={i} d="M0 0l-6 13h3l-6 12h4l-6 13h22L5 25h4L3 13h3Z"
          transform={'translate('+x+' '+(y-12-Math.sin(i*9)*9)+') scale('+(.33+Math.cos(i*13)*.15+Math.abs(x-403)/480)+')'} fill={x<405?'#7851d7':'#5630b5'}/>
      })}
    </g>
    <path d="M36 466C125 519 322 457 268 369C217 286 111 420 240 423C300 424 357 360 392 299" stroke="#5731bd" strokeWidth="3.3" strokeDasharray="9 12" strokeLinecap="round"/>
    <Plane/>
    <g fill="white"><use href="#star" x="309" y="126"/><use href="#star" x="595" y="251"/><use href="#star" x="173" y="315"/><use href="#star" x="342" y="337"/></g>
    <g fill="#8155ed"><use href="#star" transform="translate(110 208) scale(1.35)"/><use href="#star" transform="translate(141 182) scale(.6)"/><use href="#star" transform="translate(680 148) scale(.88)"/></g>
    <circle cx="36" cy="466" r="6" fill="#6842d3"/>
  </svg>
}

function SkyDefs(){
  return (
    <defs>
      <linearGradient id="sky" x2="0.3" y2="1">
        <stop stopColor="#b4a0fc"/><stop offset=".54" stopColor="#decdff"/><stop offset=".86" stopColor="#fff2ed"/>
      </linearGradient>
      <linearGradient id="land" x2="0.25" y2="1"><stop stopColor="#9372e0"/><stop offset="1" stopColor="#d0bbff"/></linearGradient>
      <linearGradient id="land2" x2=".8" y2=".6"><stop stopColor="#aa8af4"/><stop offset="1" stopColor="#6940cc"/></linearGradient>
      <linearGradient id="paper" x2="1" y2=".6"><stop stopColor="#fdfcff"/><stop offset=".6" stopColor="#efe9ff"/><stop offset="1" stopColor="#fff"/></linearGradient>
      <linearGradient id="wing" x1=".2" y1="1" x2=".84" y2=".18"><stop stopColor="#6431de"/><stop offset=".46" stopColor="#9069ff"/><stop offset="1" stopColor="#d9cbff"/></linearGradient>
      <linearGradient id="fold" x2="1" y2=".3"><stop stopColor="#351783"/><stop offset=".68" stopColor="#6d42da"/><stop offset="1" stopColor="#ae98ff"/></linearGradient>
      <radialGradient id="sun"><stop stopColor="#fff"/><stop offset="1" stopColor="#fff5ec" stopOpacity="0"/></radialGradient>
      <clipPath id="frame"><path d="M92 342C94 166 232 48 416 59C573 68 701 190 702 360C704 513 572 594 404 594C201 594 90 499 92 342Z"/></clipPath>
      <filter id="shadow" x="-60%" y="-70%" width="220%" height="260%"><feDropShadow dx="3" dy="23" stdDeviation="17" floodColor="#341196" floodOpacity=".27"/></filter>
      <path id="star" d="M0 -16Q1 -1 13 0Q1 1 0 16Q-1 1 -13 0Q-1 -1 0 -16" />
      <path id="cloud" d="M0 22C12 12 22 12 35 13C46 -8 75 -5 83 11C99 8 111 13 116 19L160 23Z" />
    </defs>
  )
}
function Plane(){
  return (
    <g className="plane" filter="url(#shadow)" strokeLinejoin="round">
      <path d="M213 217L641 94 374 267Z" fill="url(#paper)" stroke="#fff" strokeWidth="3"/>
      <path d="M374 267L641 94 393 359Z" fill="url(#fold)"/>
      <path d="M393 359L418 283 641 94Z" fill="#4722ac"/>
      <path d="M393 359L475 311 418 282Z" fill="#8861eb"/>
      <path d="M418 282L641 94 532 353Z" fill="url(#wing)" stroke="#efe9ff" strokeWidth="2"/>
      <path d="M418 282L641 94 431 280 532 353Z" fill="#fff" fillOpacity=".42"/>
      <path d="M213 217L641 94 328 215Z" fill="#fff" fillOpacity=".85"/>
    </g>
  )
}

export function Panorama(){
  return <svg className="horizon" aria-hidden="true" viewBox="0 0 640 200" preserveAspectRatio="xMaxYMid slice" fill="none">
    <SkyDefs/>
    <rect width="640" height="200" fill="url(#sky)"/>
    <circle cx="488" cy="151" r="151" fill="url(#sun)"/>
    <circle cx="488" cy="151" r="39" fill="#fff9e6"/>
    <g fill="#fff" opacity=".7">
      <use href="#cloud" transform="translate(128 37) scale(.67)"/>
      <use href="#cloud" transform="translate(528 76) scale(.85)"/>
      <use href="#cloud" transform="translate(250 103) scale(.47)"/>
    </g>
    <path d="M0 123L90 97L181 132L249 117L323 148L405 129L453 147L562 103L640 130V200H0Z" fill="#c6aff8"/>
    <path d="M0 123L102 142L187 126L258 160L329 140L427 167L517 144L640 113V200H0Z" fill="#a589ed"/>
    <path d="M0 138Q128 113 239 168T468 172Q565 152 640 122V200H0Z" fill="url(#land2)"/>
    <path d="M450 169Q392 180 450 182Q540 183 438 200H364Q498 185 430 185T450 169" fill="#ece0ff"/>
    <path d="M0 134Q275 160 351 200H0ZM465 200Q545 177 640 142V200Z" fill="#5b35b9"/>
    {Array.from({length:42},(_,i)=>{
      const x=491+i*3.7, y=198-(x-491)*.36
      return <path key={i} d="M0 0l-5 12h2l-5 10h4l-7 12h22l-7-12h4L3 12h2Z"
        transform={'translate('+x+' '+y+') scale('+(.21+.012*i+.2*Math.sin(i*12.98))+') translate(0 -29)'} fill="#5b35b9"/>
    })}
    <path d="M50 106C96 175 277 160 230 96C194 45 131 131 226 135Q300 138 381 96" stroke="#7550db" strokeWidth="2" strokeDasharray="5 7" strokeLinecap="round"/>
    <g transform="translate(225 -16) scale(.405)"><Plane/></g>
    <g fill="#fff">
      <use href="#star" transform="translate(307 68) scale(.64)"/>
      <use href="#star" transform="translate(501 44) scale(.75)"/>
      <use href="#star" transform="translate(281 36) scale(.4)"/>
      <use href="#star" transform="translate(526 24) scale(.32)"/>
    </g>
  </svg>
}
