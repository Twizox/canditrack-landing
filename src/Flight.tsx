export default function Flight() {
  return (
    <svg className="flight" aria-hidden="true" viewBox="0 0 760 640" fill="none">
      <EditorialDefs />
      {/* Halo architectural discret autour du médaillon */}
      <circle cx="404" cy="332" r="276" stroke="#D5D0C2" strokeWidth="1.25" strokeDasharray="4 7" />
      <g clipPath="url(#ct-frame)">
        <rect width="760" height="640" fill="url(#ct-sky)" />
        {/* Soleil levant ivoire/sable */}
        <circle cx="514" cy="356" r="190" fill="url(#ct-sun-glow)" />
        <circle cx="514" cy="356" r="68" fill="#FCF7EC" />
        {/* Nuages doux */}
        <g className="flight-clouds" fill="#FCFBF8" opacity=".78">
          <use href="#ct-cloud" transform="translate(64 236) scale(1.24)" />
          <use href="#ct-cloud" transform="translate(556 268) scale(1.08)" />
          <use href="#ct-cloud" transform="translate(184 146) scale(.76)" />
          <use href="#ct-cloud" transform="translate(332 324) scale(.54)" />
        </g>
        {/* Crêtes montagneuses en plans éditoriaux sauge → forêt → encre */}
        <path
          d="M72 414 L154 366 L204 382 L264 360 L352 406 L416 388 L472 398 L560 356 L646 334 L728 372 V630 H72 Z"
          fill="#C5D8CC"
        />
        <path
          d="M66 376 L176 410 L224 398 L350 444 L408 424 L468 432 L572 392 L624 402 L706 362 L746 380 V634 H66 Z"
          fill="#98BBA9"
        />
        <path
          d="M52 384 C172 372 256 486 444 462 L628 544 L540 632 H30 Z"
          fill="url(#ct-ridge-left)"
        />
        <path
          d="M730 374 C648 380 584 452 486 454 C358 456 298 498 216 552 L316 648 H730 Z"
          fill="url(#ct-ridge-right)"
        />
        {/* Chemin clair vers l'horizon */}
        <path
          d="M490 454 C412 470 422 482 472 486 S592 498 480 530 S436 576 534 610 H314 C232 508 614 510 450 490 C378 482 422 464 490 454 Z"
          fill="#EFECE2"
        />
        {/* Premier plan pins & forêt profonde */}
        <path d="M46 430 C250 432 186 538 426 564 L492 640 H46 Z" fill="#145C4E" />
        <path d="M710 442 C618 456 654 530 452 564 L378 632 H710 Z" fill="#132623" />
        {/* Silhouettes de sapins éditoriales (optimisées : 34 arbres équilibrés) */}
        {Array.from({ length: 34 }, (_, i) => {
          const x = 132 + i * 16
          const y = x < 406 ? 444 + (x - 132) * 0.48 : 582 - (x - 406) * 0.44
          const s = 0.42 + Math.cos(i * 7) * 0.14 + Math.abs(x - 404) / 520
          return (
            <path
              key={i}
              d="M0 0l-6 13h3l-6 12h4l-6 13h22L5 25h4L3 13h3Z"
              transform={`translate(${x.toFixed(1)} ${(y - 14 - Math.sin(i * 5) * 7).toFixed(1)}) scale(${s.toFixed(2)})`}
              fill={x < 406 ? '#145C4E' : '#132623'}
            />
          )
        })}
      </g>
      {/* Filet fin du médaillon */}
      <path
        d="M110 336 C112 166 244 58 416 66 C568 74 686 190 688 352 C690 498 564 580 404 580 C212 580 108 488 110 336 Z"
        stroke="#D2CCBE"
        strokeWidth="1.5"
      />
      {/* Trajectoire pointillée terracotta */}
      <path
        className="flight-trail"
        d="M42 462 C132 514 322 454 270 368 C220 288 118 418 244 422 C304 424 360 360 396 300"
        stroke="#B34B2A"
        strokeWidth="3.2"
        strokeDasharray="8 11"
        strokeLinecap="round"
      />
      {/* Repère de départ */}
      <circle cx="42" cy="462" r="7" fill="#FCFBF8" stroke="#B34B2A" strokeWidth="3" />
      {/* Avion en papier origami — zéro filtre blur animé pour 60 FPS mobile */}
      <Plane />
      {/* Étincelles géométriques discrètes */}
      <g fill="#FCFBF8">
        <use className="flight-spark" href="#ct-star" x="312" y="132" />
        <use className="flight-spark" href="#ct-star" x="594" y="246" />
        <use className="flight-spark" href="#ct-star" x="182" y="312" />
      </g>
      <g fill="#B34B2A" opacity=".82">
        <use className="flight-spark" href="#ct-star" transform="translate(154 176) scale(.95)" />
        <use className="flight-spark" href="#ct-star" transform="translate(656 146) scale(.8)" />
      </g>
    </svg>
  )
}

function EditorialDefs() {
  return (
    <defs>
      <linearGradient id="ct-sky" x1="0" y1="0" x2="0.28" y2="1">
        <stop offset="0%" stopColor="#D6E5DC" />
        <stop offset="56%" stopColor="#ECF2EA" />
        <stop offset="92%" stopColor="#F8EFE4" />
      </linearGradient>
      <linearGradient id="ct-ridge-left" x1="0" y1="0" x2="0.25" y2="1">
        <stop offset="0%" stopColor="#3B8774" />
        <stop offset="100%" stopColor="#8DB4A1" />
      </linearGradient>
      <linearGradient id="ct-ridge-right" x1="0" y1="0" x2="0.8" y2="0.6">
        <stop offset="0%" stopColor="#267361" />
        <stop offset="100%" stopColor="#145C4E" />
      </linearGradient>
      <linearGradient id="ct-paper" x1="0" y1="0" x2="1" y2="0.55">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="68%" stopColor="#F5F1E8" />
        <stop offset="100%" stopColor="#FCFBF8" />
      </linearGradient>
      <linearGradient id="ct-wing" x1="0.2" y1="1" x2="0.86" y2="0.16">
        <stop offset="0%" stopColor="#0E463B" />
        <stop offset="52%" stopColor="#145C4E" />
        <stop offset="100%" stopColor="#2A7D6B" />
      </linearGradient>
      <linearGradient id="ct-fold" x1="0" y1="0" x2="1" y2="0.35">
        <stop offset="0%" stopColor="#132623" />
        <stop offset="72%" stopColor="#1A3B35" />
        <stop offset="100%" stopColor="#2A584F" />
      </linearGradient>
      <radialGradient id="ct-sun-glow">
        <stop offset="0%" stopColor="#FFFBF0" />
        <stop offset="100%" stopColor="#F8EFE4" stopOpacity="0" />
      </radialGradient>
      <clipPath id="ct-frame">
        <path d="M110 336 C112 166 244 58 416 66 C568 74 686 190 688 352 C690 498 564 580 404 580 C212 580 108 488 110 336 Z" />
      </clipPath>
      <path id="ct-star" d="M0 -13Q1 -1 11 0Q1 1 0 13Q-1 1 -11 0Q-1 -1 0 -13" />
      <path id="ct-cloud" d="M0 22C12 12 22 12 35 13C46 -8 75 -5 83 11C99 8 111 13 116 19L160 23Z" />
    </defs>
  )
}

function Plane() {
  return (
    <g className="plane" strokeLinejoin="round">
      {/* Ombre portée vectorielle plate (sans feDropShadow coûteux) */}
      <path d="M226 238 L636 116 L534 368 L418 302 L396 374 L378 286 Z" fill="#132623" opacity=".11" />
      <path d="M213 217 L641 94 L374 267 Z" fill="url(#ct-paper)" stroke="#132623" strokeWidth="2.4" />
      <path d="M374 267 L641 94 L393 359 Z" fill="url(#ct-fold)" />
      <path d="M393 359 L418 283 L641 94 Z" fill="#132623" />
      <path d="M393 359 L474 311 L418 282 Z" fill="#B34B2A" />
      <path d="M418 282 L641 94 L532 353 Z" fill="url(#ct-wing)" stroke="#132623" strokeWidth="2.2" />
      <path d="M418 282 L641 94 L433 280 L532 353 Z" fill="#FCFBF8" fillOpacity=".18" />
      <path d="M213 217 L641 94 L334 216 Z" fill="#FFFFFF" fillOpacity=".75" />
    </g>
  )
}

export function Panorama() {
  return (
    <svg className="horizon" aria-hidden="true" viewBox="0 0 640 200" preserveAspectRatio="xMaxYMid slice" fill="none">
      <EditorialDefs />
      <rect width="640" height="200" fill="url(#ct-sky)" />
      <circle cx="496" cy="148" r="144" fill="url(#ct-sun-glow)" />
      <circle cx="496" cy="148" r="36" fill="#FCF7EC" />
      <g fill="#FCFBF8" opacity=".76">
        <use href="#ct-cloud" transform="translate(132 34) scale(.64)" />
        <use href="#ct-cloud" transform="translate(524 72) scale(.8)" />
        <use href="#ct-cloud" transform="translate(256 98) scale(.46)" />
      </g>
      <path d="M0 124 L92 98 L184 132 L252 118 L326 148 L408 130 L456 146 L564 104 L640 130 V200 H0 Z" fill="#C4D8CC" />
      <path d="M0 126 L104 144 L188 128 L260 160 L330 140 L428 166 L518 144 L640 114 V200 H0 Z" fill="#8BB29E" />
      <path d="M0 140 Q130 114 240 168 T468 172 Q566 152 640 124 V200 H0 Z" fill="url(#ct-ridge-right)" />
      <path d="M452 170 Q394 180 452 182 Q538 184 440 200 H366 Q498 186 432 186 T452 170" fill="#EFECE2" />
      <path d="M0 136 Q275 162 351 200 H0 Z M468 200 Q546 178 640 144 V200 Z" fill="#132623" />
      {Array.from({ length: 24 }, (_, i) => {
        const x = 492 + i * 6.4
        const y = 198 - (x - 492) * 0.36
        const s = 0.26 + 0.016 * i + 0.14 * Math.sin(i * 9.4)
        return (
          <path
            key={i}
            d="M0 0l-5 12h2l-5 10h4l-7 12h22l-7-12h4L3 12h2Z"
            transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)}) translate(0 -29)`}
            fill="#132623"
          />
        )
      })}
      <path
        className="flight-trail"
        d="M52 108 C98 174 276 158 232 96 C196 46 134 130 228 134 Q302 138 384 96"
        stroke="#B34B2A"
        strokeWidth="2.1"
        strokeDasharray="5 7"
        strokeLinecap="round"
      />
      <g transform="translate(226 -14) scale(.395)">
        <Plane />
      </g>
      <g fill="#FCFBF8">
        <use className="flight-spark" href="#ct-star" transform="translate(310 66) scale(.56)" />
        <use className="flight-spark" href="#ct-star" transform="translate(504 42) scale(.64)" />
        <use className="flight-spark" href="#ct-star" transform="translate(284 34) scale(.36)" />
      </g>
    </svg>
  )
}
