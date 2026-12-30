// One workspace for the stand-alone URL and the in-page route.
window.mountLab = container => {
  container.insertAdjacentHTML('beforeend', `<main id="fusionLab">
  <svg class="symbols" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <symbol id="star" viewBox="0 0 34 34"><path d="M0 10 14 12 22 0 22 12 34 15 21 21 19 34 12 23 0 26 8 18Z"/></symbol>
    <symbol id="mask" viewBox="0 0 36 28"><path fill-rule="evenodd" d="M1 2Q15 6 18 12Q21 6 35 2L31 19 23 21 18 27 13 21 5 19ZM6 10Q15 11 15 18L10 16ZM30 10Q21 11 21 18L26 16Z"/></symbol>
    <symbol id="bolt" viewBox="0 0 24 28"><path d="M11 1H24L14 12H22L0 28 7 16H1Z"/></symbol>
    <symbol id="go" viewBox="0 0 34 28"><path d="M2 10 19 11 14 0 34 13 12 28 18 17 0 20Z"/></symbol>
    <symbol id="upload" viewBox="0 0 28 28"><path d="M12 19V9H6L14 0 22 9H16V19ZM2 14H6V22H22V14H26V26H2Z"/></symbol>
    <symbol id="reset" viewBox="0 0 28 28"><path d="M3 1 7 5A12 12 0 1 1 2 17L6 16A8 8 0 1 0 10 8L14 12 2 13Z"/></symbol>
    <symbol id="book" viewBox="0 0 28 28"><path d="M0 5Q8 4 13 8V26Q9 22 0 23ZM15 8Q20 4 28 5V23Q20 22 15 26Z"/></symbol>
  </svg>
  <aside class="poster" aria-label="合体计算器">
  <div class="prison"></div><div class="burst"></div>
  <div class="stamp"></div>
  <div class="shackle"></div>
  <svg class="wardens" viewBox="187 98 502 514" aria-hidden="true">
    <defs>
      <clipPath id="cap-left"><path d="M224 176C214 163 331 121 345 136L351 194Q359 198 364 195C388 196 394 258 351 249L334 268 340 291 350 300 407 220Q414 211 415 222L357 306 369 316 378 348 385 355 395 378 391 381 407 428Q404 447 367 478L354 480 359 503 390 589 365 606 211 635 201 600 215 538Q201 542 222 493L239 447Q213 443 207 426L214 409 237 378 259 338 276 316 298 306 302 294Q276 289 268 270L255 252Q225 256 245 228Z M346 393 342 420 347 439 370 417 361 401 355 401Z" clip-rule="evenodd"/></clipPath>
      <clipPath id="cap-right"><path d="M471 137C479 116 605 155 593 175L572 225Q594 253 561 250L548 272Q541 288 515 294L519 306 539 314 550 345 572 311 592 322Q595 301 599 322Q609 304 613 324L627 339 628 345 670 371 640 414 645 421 637 425 640 437 621 465 612 468 596 488 609 534 604 542 610 603 600 621 440 637 421 583 451 514 463 490 465 464 475 416 475 401 445 345Q435 351 430 373Q438 390 424 408Q406 391 421 366Q429 329 468 290L469 259Q437 219 466 189Z"/></clipPath>
    </defs>
    <image href="assets/fusion/wardens.jpeg" width="730" height="1039" clip-path="url(#cap-right)" transform="translate(-16,-8) rotate(8 519 320)"/>
    <image href="assets/fusion/wardens.jpeg" width="730" height="1039" clip-path="url(#cap-left)" transform="translate(12,29) rotate(-6 340 320)"/>
  </svg>
  <svg class="royal" viewBox="20 257 527 496" aria-hidden="true">
    <defs>
      <clipPath id="flight"><path d="M294 364 324 369Q320 351 335 338Q358 297 379 333L377 357 423 328 454 319 528 295 529 298 462 325 454 330 433 341 387 366 373 378Q336 396 353 433L347 447 330 483 319 489 286 539 257 569Q237 567 238 523Q248 516 257 534L274 510 281 501 247 448 252 437 263 431 264 421 299 422 294 410 310 394 337 372 302 377Z"/></clipPath>
      <clipPath id="flight2"><path clip-rule="evenodd" d="M113 440 114 421C123 394 177 400 191 424L184 447 212 454 212 467 217 484 199 529 170 535 175 578 195 576 202 589C241 581 244 600 232 632L275 652 312 687Q331 708 306 707L280 686 251 670 223 664 216 700 230 694 228 703C263 699 277 723 239 734L193 751Q182 748 189 703L193 692 190 647Q108 665 106 606L99 585 85 512Q42 501 62 534C25 512 78 497 86 504Q90 482 107 488Q92 459 113 440Z M147 507 164 511 177 513 198 478 192 466 173 471Z"/></clipPath>
    </defs>
    <image href="assets/fusion/royal.png" width="550" height="775" preserveAspectRatio="xMinYMin slice" clip-path="url(#flight)" transform="translate(-48 -3) scale(1.09)"/>
    <image href="assets/fusion/royal.png" width="550" height="775" preserveAspectRatio="xMinYMin slice" clip-path="url(#flight2)" transform="translate(-13 -121) scale(1.22)"/>
  </svg>
  <div class="tear"></div>
  <h1><img src="assets/fusion/lettering.svg" alt="合体计算器"></h1>
  <a id="back" href="index.html#home"><svg viewBox="0 0 40 28"><path d="M0 14 20 0 15 10 39 7 36 19 15 17 21 28Z"/></svg>返回首页</a>
</aside>
  <div class="watch" aria-hidden="true">
    <svg class="justine" viewBox="397 121 284 510"><defs>
      <clipPath id="side-left"><path d="M224 176C214 163 331 121 345 136L351 194Q359 198 364 195C388 196 394 258 351 249L334 268 340 291 350 300 407 220Q414 211 415 222L357 306 369 316 378 348 385 355 395 378 391 381 407 428Q404 447 367 478L354 480 359 503 390 589 365 606 211 635 201 600 215 538Q201 542 222 493L239 447Q213 443 207 426L214 409 237 378 259 338 276 316 298 306 302 294Q276 289 268 270L255 252Q225 256 245 228Z M346 393 342 420 347 439 370 417 361 401 355 401Z" clip-rule="evenodd"/></clipPath>
      <clipPath id="side-right"><path d="M471 137C479 116 605 155 593 175L572 225Q594 253 561 250L548 272Q541 288 515 294L519 306 539 314 550 345 572 311 592 322Q595 301 599 322Q609 304 613 324L627 339 628 345 670 371 640 414 645 421 637 425 640 437 621 465 612 468 596 488 609 534 604 542 610 603 600 621 440 637 421 583 451 514 463 490 465 464 475 416 475 401 445 345Q435 351 430 373Q438 390 424 408Q406 391 421 366Q429 329 468 290L469 259Q437 219 466 189Z"/></clipPath>
    </defs>
      <image href="assets/fusion/wardens.jpeg" width="730" height="1039" clip-path="url(#side-right)"/>
    </svg>
    <svg class="caroline" viewBox="190 121 230 510">
      <image href="assets/fusion/wardens.jpeg" width="730" height="1039" clip-path="url(#side-left)"/>
    </svg>
  </div>
  <div class="desk">
    <header class="mast">
      <nav aria-label="计算功能">
        <a href="#buildPlanner" aria-current="page"><svg><use href="#star"/></svg>配装规划</a>
        <a href="#basic"><svg><use href="#star"/></svg>基础合体</a>
      </nav>
      <button type="button" class="lab-fx" aria-label="切换音效">音效</button>
      <button type="button" class="sound-switch" data-bgm aria-label="切换背景音乐">BGM</button>
      <a id="dlcLink" href="#dlc" title="调整可用面具">DLC 设置</a>
    </header>
    <section id="roster" aria-label="个人全书"></section>
    <section id="buildPlanner">
      <form id="buildForm">
        <div class="goal-pair">
          <label><b><svg><use href="#mask"/></svg>目标面具</b><span class="write"><input id="goal" list="goalNames" autocomplete="off" placeholder="输入或选择面具"></span></label>
          <label><b><svg><use href="#bolt"/></svg>特性</b><span class="write"><input id="goalTrait" list="traitNames" autocomplete="off" placeholder="不限"></span></label>
        </div>
        <datalist id="goalNames"></datalist>
        <datalist id="traitNames"></datalist>
        <button type="button" id="loadBuild" hidden>填入全书配装</button>
        <p id="natural"></p>
        <div class="skill-head">
          <h2>目标技能</h2><span class="counter"><em id="skillCount">0</em> / 8</span><span class="pips" aria-hidden="true"></span>
          <button type="button" id="exampleBuild"><svg><use href="#book"/></svg>义经示例</button>
          <button type="reset"><svg><use href="#reset"/></svg>清空配装</button>
        </div>
        <div class="skill-stage">
          <div class="summon" aria-hidden="true" hidden><i class="arc-art"></i><b></b><span></span></div>
          <div id="wantedSkills"></div>
        </div>
        <datalist id="skillNames"></datalist>
        <div id="rewardOption" hidden>
          <label><input type="checkbox" id="allowRewards" checked> 允许使用挑战奖励卡</label>
          <span id="rewardHint"></span>
        </div>
        <fieldset id="networkDonors" hidden>
          <legend>公开处刑技能素材</legend>
          <div id="donorChoices"></div>
          <div id="donorHint" class="note"></div>
        </fieldset>
        <button type="button" id="toggleOptions" aria-expanded="false" aria-controls="routeOptions routeHint"></button>
        <div class="route-options" id="routeOptions">
          <label>路线偏好 <select id="routeMode" aria-describedby="routeHint"></select></label>
          <label><input type="checkbox" id="noAlarm"> 无警报</label>
          <label><input type="checkbox" id="noCards"> 无技能卡</label>
          <label><input type="checkbox" id="allowGallows"> 允许绞刑</label>
        </div>
        <p id="routeHint" class="note"></p>
        <div class="actions">
          <button type="submit" id="planBuild">计算路线<svg><use href="#go"/></svg></button>
          <button type="submit" id="compareBuild">对比三种路线</button>
          <button type="button" id="cancelBuild" hidden>停止计算</button>
        </div>
        <p class="funds">请提前备足召唤面具和合体所需的金钱。</p>
      </form>
      <p id="progress" aria-live="polite"></p>
      <div id="routeComparison"></div>
      <div id="buildResult"></div>
    </section>
    <section id="basic" hidden></section>
  </div>
</main>`);
  return container.querySelector('#fusionLab');
};
