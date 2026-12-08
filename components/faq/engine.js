/* Founder FAQs — the owner's "Quick questions" section from Founder FAQs.html, kept
 * verbatim apart from: wrapped as a module function (gsap, the section element and the
 * render root are passed in instead of read from window.gsap / #root), the headline
 * demoted h1 → h2.ttl and the question headings h2 → h3 (the hero owns the page's h1),
 * the hidden width-ruler appended inside the section rather than to <body>, and the
 * first play deferred until the section is on screen (whenSeen). Excluded from Biome:
 * vendored, not house style.
 */
export function mountFaq({ gsap, host, root }) {
  /* Two friends texting (2026-12-04, the owner: "casual gen z friends"). The facts are the same as the plain version.
     The first TOP questions show by default; All FAQs adds the rest (the owner: "just 6 questions and the rest in the all faq"). */
  const TOP = 6;
  const FAQS = [
    /* The owner's own thread, tightened (2026-12-05). The discounts are there to give creators better material, and the
       campaign itself costs the founder nothing; the $3 has its own question below. */
    { id: 'cost', q: 'What does Proovd cost me?', t: [
      ['me', 'ok what does proovd cost me'],
      ['them', '$35 to list, before you launch'],
      ['me', 'any way to get that down?'],
      ['them', 'give creators stuff to make better posts with, like your logo, visuals, story, socials or an interview'],
      ['them', 'each one is $2 off, so it can drop to $25'],
      ['me', 'and after that?'],
      ['them', 'the campaign costs you nothing. once you launch, proovd gets 8% of each sale'],
    ] },
    /* The creators' 35% framed as a commission (the owner picked this): paid only for a buyer, only on that first payment,
       and every renewal is the founder's. No "57%" and no "cut". */
    { id: 'keep', q: 'How much of each sale do I keep?', t: [
      ['me', 'how much of each sale is actually mine'],
      ['them', '8% goes to proovd, plus stripe’s card fee'],
      ['me', 'and the creators?'],
      ['them', 'they only get paid when they bring you a buyer'],
      ['them', '35% of the first payment. every renewal after is all yours'],
      ['me', 'and if i bring the buyer in myself?'],
      ['them', 'then it’s just proovd’s 8%. the rest is yours'],
    ] },
    /* What the $3 is, as its own question, told as a preorder (2026-12-05, the owner: "add to it that it converts to more
       users", then "this is supposed to explain that this is a preorder"). What it is first, the condition before the
       number, "full plan" so the $3 never reads as part of the price, the founder's own objection, and their win last. */
    { id: 'reserve', q: 'What’s the $3 reservation?', t: [
      ['me', 'wait what’s the $3 reservation'],
      ['them', 'basically a preorder. buyers lock in your product before it’s even out'],
      ['them', 'if you hit your goal, they pay $3 to hold their spot. their full plan gets charged when you launch'],
      ['me', 'why not just a free waitlist'],
      ['them', 'more than 50% of free waitlist signups ghost you'],
      ['them', 'with a non-refundable $3, every reservation is someone who really wants your product'],
    ] },
    /* Who gets the $3 (2026-12-05, the owner picked version A): a straight "no" turned into a plus, then where their
       money is. The no-creator case (Proovd keeps the $3) stays out as an edge nobody asks. */
    { id: 'three', q: 'Do I get any of the $3 reservation?', t: [
      ['me', 'do i get any of the $3'],
      ['them', 'no, but you don’t pay it either. buyers do'],
      ['them', '$2 goes to the creator who brought them in, $1 covers processing'],
      ['them', 'it’s how creators promote you for $0 upfront'],
      ['me', 'so how do i make money'],
      ['them', 'from the plan itself, once your product’s out'],
    ] },
    { id: 'goal', q: 'What if I don’t hit my goal?', t: [
      ['me', 'ok but what if i don’t hit my goal'],
      ['them', 'then nobody pays anything. no harm done to you or the users'],
      ['me', 'do i get my listing fee back tho'],
      ['them', 'only if no creator accepts within 72 hours, or you cancel within 48 hours of paying (before launch)'],
      ['them', 'otherwise no refund on that one'],
    ] },
    { id: 'paid', q: 'When do I get paid?', t: [
      ['me', 'when do i get paid'],
      ['them', 'once your product is out and actually working'],
      ['them', 'you get up to 90 days to finish it. proovd checks it against your delivery checklist, then buyers get one last chance to cancel'],
      ['them', 'then their plans get charged straight to your own stripe. proovd never holds your money'],
      ['me', 'how long till it hits my bank'],
      ['them', 'usually 2 business days. your very first payout can take 7 to 14 tho'],
      ['them', 'us bank accounts only for now'],
    ] },
    { id: 'creators', q: 'Can I pick my creators?', t: [
      ['me', 'can i pick my creators'],
      ['them', 'proovd matches you with creators in your niche'],
      ['them', 'you accept or pass on each one, and they pick you too. it’s mutual'],
      ['them', 'you pay them $0 upfront. they only earn on buyers they bring in'],
    ] },
    { id: 'aim', q: 'How many buyers should I aim for?', t: [
      ['me', 'how many buyers should i aim for'],
      ['them', '40 minimum'],
      ['them', 'pick a number that gets you and your creators hyped but you can actually hit in 14 days'],
    ] },
    { id: 'cancel', q: 'Can buyers back out?', t: [
      ['me', 'can buyers back out'],
      ['them', 'before preorders close yeah, and they pay nothing'],
      ['them', 'after that they can still cancel before their plan gets charged. the $3 doesn’t come back tho'],
      ['them', 'they get emails before they’re charged so nobody gets surprised'],
    ] },
    { id: 'built', q: 'Does it need to be built already?', t: [
      ['me', 'does it have to be built already'],
      ['them', 'nope that’s lowkey the whole point. you find out people will pay before you build it'],
      ['me', 'can people see my idea while i’m setting up'],
      ['them', 'no, nothing’s public until your page passes review'],
    ] },
    { id: 'sell', q: 'What can I sell on Proovd?', t: [
      ['me', 'wait what can i even sell on here'],
      ['them', 'software people subscribe to. apps and tools with monthly or yearly plans'],
    ] },
  ];

  const G = gsap;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const moving = () => Boolean(G) && !still.matches;
  const wide = matchMedia('(min-width: 900px)');
  const state = { all: false, current: FAQS[0].id };

  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ARROW = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
  const HEADSET = '<svg viewBox="0 0 24 24"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="13" width="4" height="7" rx="2"/><rect x="17" y="13" width="4" height="7" rx="2"/></svg>';
  const BOOK = '<svg viewBox="0 0 24 24"><path d="M12 6.5C10.3 5.2 7.8 4.5 4 4.5v13c3.8 0 6.3.7 8 2 1.7-1.3 4.2-2 8-2v-13c-3.8 0-6.3.7-8 2z"/><path d="M12 6.5v13"/></svg>';
  const CHEV = '<svg class="chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 6l4.5 4.5L12.5 6"/></svg>';

  /* Layout A, kept bare (2026-12-04, the owner: "i like A", then no top bar, no line under the headline, no previews
     under the questions, no send bar and no frame round the chat: "I just want the bubbles"). */
  /* The headline the owner picked (2026-12-05: "quick questions", capital Q), typed out on load with an iPhone's blue caret. */
  const HEADLINE = 'Quick questions';
  const title = () => `<h2 class="ttl" aria-label="${HEADLINE}"><span class="typed" aria-hidden="true">${HEADLINE.split(' ').map((w) => `<span class="w">${[...w].map((c) => `<span class="ch">${esc(c)}</span>`).join('')}</span>`).join(' ')}</span><span class="caret" aria-hidden="true"></span></h2>`;
  const cards = () => `<div class="cards">
      <a class="card mail" href="mailto:support@proovd.co"><span class="ico" aria-hidden="true">${HEADSET}</span><span class="ctx"><span class="ct">Need help?</span><span class="cl">support@proovd.co${ARROW}</span></span></a>
      <button class="card all" type="button" aria-expanded="${state.all}"><span class="ico" aria-hidden="true">${BOOK}</span><span class="ctx"><span class="ct">All FAQs</span><span class="cl"><span class="lbl">${state.all ? 'Show the top 6' : 'Browse all questions'}</span>${ARROW}</span></span></button>
    </div>`;
  const bubble = ([who, text]) =>
    `<p class="b ${who}"><svg class="bg" aria-hidden="true"></svg><span><span class="sr">${who === 'me' ? 'You: ' : 'Proovd: '}</span>${esc(text)}</span></p>`;
  /* Like iOS 5: a timestamp over the thread, and under your latest message "Delivered", which turns to "Read" as
     Proovd starts typing (the headline's joke, played out). */
  const RECEIPT = '<p class="rc" aria-hidden="true"><span class="rc-d">Delivered</span><span class="rc-r">Read 9:41 AM</span></p>';
  const thread = (f) => {
    const lastMe = f.t.map(([who]) => who).lastIndexOf('me');
    const said = f.t.map((m, i) => bubble(m) + (i === lastMe ? RECEIPT : '')).join('');
    return `<div class="thread" data-id="${f.id}" role="region" aria-label="${esc(f.q)}"><div class="msgs"><p class="ts" aria-hidden="true"><b>Today</b> 9:41 AM</p>${said}<p class="b them typing" aria-hidden="true"><svg class="bg"></svg><span class="dots"><i></i><i></i><i></i></span></p></div></div>`;
  };
  const qb = (f, i, extra = '') => `<button class="qb" type="button" data-id="${f.id}"${extra}${i >= TOP ? ' data-extra' : ''}><span class="qt">${esc(f.q)}</span>${CHEV}</button>`;
  const laptop = () => `<div class="lay"><div class="side"><header class="top">${title()}</header><div class="qlist${state.all ? ' all' : ''}"><span class="hl" aria-hidden="true"></span>${FAQS.map((f, i) => qb(f, i)).join('')}</div>${cards()}</div><section class="stage" aria-label="Answer">${FAQS.map(thread).join('')}</section></div>`;
  const mobile = () => `<div class="mobile"><header class="top">${title()}</header><ul class="faq${state.all ? ' all' : ''}">${FAQS.map((f, i) => `<li class="q"${i >= TOP ? ' data-extra' : ''}><h3>${qb(f, i, ' aria-expanded="false"')}</h3><div class="a">${thread(f)}</div></li>`).join('')}</ul>${cards()}</div>`;

  /* The bubbles, drawn as iOS 5 drew them: a glossy top, a deeper middle, a lit bottom, a fine edge and a tail. */
  const LOOK = {
    me: { edge: '#9db4d6', shade: 'rgba(30,45,72,.18)', gloss: [.85, .2], stops: [[0, '#dceafc'], [.42, '#cce2fd'], [.5, '#d0e5fe'], [.74, '#d3e7fe'], [.9, '#e0f0fe'], [1, '#e9f7ff']] },
    them: { edge: '#a6a9af', shade: 'rgba(0,0,0,.16)', gloss: [.9, 0], stops: [[0, '#ffffff'], [.45, '#f4f4f6'], [.55, '#efeff2'], [.85, '#ebebee'], [.95, '#f1f1f3'], [1, '#f5f5f7']] },
  };
  let ids = 0;
  /* Rounded body; the bottom corner on the speaker's side runs straight down, then flicks out into the tail.
     Every measure scales with the bubble's text size (k = 1 at 16.5px), so bigger text keeps the same shape. */
  const shape = (w, h, k) => {
    const L = .5, R = w - .5, T = .5, B = h - .5, r = Math.min(17 * k, (B - T) / 2), tail = 6 * k;
    const flick = Math.max(T + r, B - 9 * k);
    return `M${L + r} ${T}H${R - r}A${r} ${r} 0 0 1 ${R} ${T + r}V${flick}` +
      `C${R} ${B - 3.2 * k} ${R + 1.4 * k} ${B - .7 * k} ${R + tail} ${B + .3}` +
      `C${R + 2.6 * k} ${B + .5} ${R - k} ${B} ${R - 5 * k} ${B}` +
      `H${L + r}A${r} ${r} 0 0 1 ${L} ${B - r}V${T + r}A${r} ${r} 0 0 1 ${L + r} ${T}Z`;
  };
  const paint = (b) => {
    const w = b.offsetWidth, h = b.offsetHeight;
    if (!w || !h) return;
    const svg = b.querySelector('.bg');
    const look = LOOK[b.classList.contains('me') ? 'me' : 'them'];
    const id = b.dataset.g || (b.dataset.g = String(++ids));
    const k = parseFloat(getComputedStyle(b).fontSize) / 16.5;
    const d = shape(w, h, k);
    const gh = Math.min(h * .46, 17 * k), gx = 5 * k, gw = Math.max(0, w - 10 * k);
    svg.setAttribute('width', w + 6 * k + 1);
    svg.setAttribute('height', h + 2);
    svg.innerHTML = `<defs><linearGradient id="f${id}" x1="0" y1="0" x2="0" y2="1">${look.stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>` +
      `<linearGradient id="s${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${look.gloss[0]}"/><stop offset="1" stop-color="#fff" stop-opacity="${look.gloss[1]}"/></linearGradient>` +
      `<clipPath id="c${id}"><path d="${d}"/></clipPath></defs>` +
      `<path d="${d}" transform="translate(0 1.3)" fill="${look.shade}"/>` +
      `<path d="${d}" fill="url(#f${id})"/>` +
      `<rect x="${gx}" y="1.2" width="${gw}" height="${gh}" rx="${Math.min(gh, 14 * k)}" ry="${gh / 2}" fill="url(#s${id})" clip-path="url(#c${id})"/>` +
      `<path d="${d}" fill="none" stroke="${look.edge}" stroke-width="1"/>`;
  };

  /* Each bubble shrinks to its longest line, as iMessage does; the lines wrap the same way at the new width. Bubbles are
     measured on untransformed copies in a hidden ruler of the same width, so a bubble caught mid-spring (scaled,
     tilted) never skews its own measure, and a thread can be measured again at any moment. */
  const ruler = document.createElement('div');
  ruler.className = 'msgs';
  ruler.setAttribute('aria-hidden', 'true');
  ruler.style.cssText = 'position:absolute;top:0;left:-10000px;visibility:hidden;pointer-events:none';
  host.append(ruler); /* inside the section, so the scoped .msgs styles measure it */
  const fit = (thread) => {
    const msgs = thread.querySelector('.msgs');
    const ms = getComputedStyle(msgs);
    const room = msgs.clientWidth - parseFloat(ms.paddingLeft) - parseFloat(ms.paddingRight);
    if (room <= 0) return;
    ruler.style.width = room + 'px';
    const said = [...msgs.querySelectorAll('.b:not(.typing)')];
    ruler.innerHTML = '';
    const copies = said.map((b) => {
      const cs = getComputedStyle(b);
      const c = document.createElement('p');
      c.className = b.className;
      c.style.cssText = `font-size:${cs.fontSize};max-width:${cs.maxWidth}`;
      c.innerHTML = b.querySelector(':scope > span').outerHTML;
      ruler.append(c);
      return c;
    });
    const widths = copies.map((c) => {
      const cs = getComputedStyle(c);
      const text = c.querySelector(':scope > span').getBoundingClientRect().width;
      return text ? Math.ceil(text + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)) + 1 : 0;
    });
    ruler.innerHTML = '';
    said.forEach((b, i) => { b.style.width = widths[i] ? widths[i] + 'px' : ''; });
  };
  const refitOpen = () => root.querySelectorAll('.stage .thread.on, .a.open .thread').forEach(fit);

  /* The conversation plays with personality (2026-12-04, the owner: "make the bubbles animation have more personality").
     Your text swoops in from the right, Proovd's from the left; each bubble springs up from a slight tilt, overshoots
     and wobbles to rest. Proovd's typing bubble bounces in and its dots hop in a wave before each reply. */
  const timelines = new WeakMap();
  const play = (thread) => {
    timelines.get(thread)?.kill();
    const typing = thread.querySelector('.typing');
    const dots = typing.querySelectorAll('.dots i');
    const said = [...thread.querySelectorAll('.b:not(.typing)')];
    const ts = thread.querySelector('.ts'), rc = thread.querySelector('.rc');
    const rcD = rc.querySelector('.rc-d'), rcR = rc.querySelector('.rc-r');
    const lastMe = said.findLastIndex((el) => el.classList.contains('me'));
    fit(thread);
    if (!moving()) {
      if (G) G.set([...said, ts, rc, rcD, rcR], { clearProps: 'opacity,visibility,transform' });
      return;
    }
    G.set([...said, ts, rc], { autoAlpha: 0 });
    G.set(typing, { autoAlpha: 0 });
    G.set(rcD, { autoAlpha: 1 });
    G.set(rcR, { autoAlpha: 0 });
    const tl = G.timeline({ delay: .04 });
    tl.fromTo(ts, { autoAlpha: 0, y: -6 }, { autoAlpha: 1, y: 0, duration: .3, ease: 'power2.out' }, 0);
    said.forEach((el, i) => {
      const prev = said[i - 1];
      const reply = el.classList.contains('them');
      const side = reply ? -1 : 1;
      const from = { autoAlpha: 0, scale: .35, x: 24 * side, y: 18, rotation: side * (6 + (i % 3) * 2), transformOrigin: reply ? '0% 100%' : '100% 100%' };
      const land = { autoAlpha: 1, scale: 1, x: 0, y: 0, rotation: 0, duration: .55, ease: 'elastic.out(1, .65)', clearProps: 'transform' };
      if (reply && (!prev || !prev.classList.contains('them'))) {
        /* Proovd types: the bubble pops, the dots hop once, and (after your last message) Delivered turns to Read. */
        const t = `t${i}`, read = i - 1 === lastMe;
        tl.addLabel(t, i ? '-=.36' : 0);
        tl.call(() => { typing.style.left = el.offsetLeft + 'px'; typing.style.top = el.offsetTop + 'px'; }, null, t);
        tl.fromTo(typing, { autoAlpha: 0, scale: .35, y: 10, rotation: -8, transformOrigin: '0% 100%' }, { autoAlpha: 1, scale: 1, y: 0, rotation: 0, duration: .26, ease: 'back.out(2.6)' }, t);
        tl.fromTo(dots, { y: 0 }, { y: -6, duration: .1, ease: 'sine.out', stagger: { each: .06, yoyo: true, repeat: 1 } }, `${t}+=.05`);
        if (read) {
          tl.to(rcD, { autoAlpha: 0, y: -3, duration: .12, ease: 'power2.in' }, `${t}+=.16`);
          tl.fromTo(rcR, { autoAlpha: 0, y: 4 }, { autoAlpha: 1, y: 0, duration: .22, ease: 'back.out(2.4)' }, `${t}+=.25`);
        }
        tl.to(typing, { autoAlpha: 0, scale: .5, y: 4, duration: .12, ease: 'power2.in' }, `${t}+=${read ? .48 : .34}`);
        tl.fromTo(el, from, land, '-=.05');
      } else {
        tl.fromTo(el, from, land, i ? (reply ? '-=.44' : '-=.38') : .08);
      }
      if (i === lastMe) tl.fromTo(rc, { autoAlpha: 0, y: -4 }, { autoAlpha: 1, y: 0, duration: .2, ease: 'power2.out' }, '<.14');
    });
    timelines.set(thread, tl);
  };

  let sizes = null, listSizes = null, leaving = null;

  /* The chosen question's highlight bounces from row to row. */
  const moveHl = (instant) => {
    const list = root.querySelector('.qlist');
    if (!list) return;
    const hl = list.querySelector('.hl');
    const btn = list.querySelector(`.qb[data-id="${state.current}"]`);
    if (!btn || !btn.offsetParent) { hl.style.opacity = '0'; return; }
    const to = { x: btn.offsetLeft, y: btn.offsetTop, width: btn.offsetWidth, height: btn.offsetHeight, opacity: 1 };
    if (!G) { Object.assign(hl.style, { transform: `translate(${to.x}px,${to.y}px)`, width: to.width + 'px', height: to.height + 'px', opacity: '1' }); return; }
    if (instant || !moving()) G.set(hl, to);
    else G.to(hl, { ...to, duration: .5, ease: 'back.out(1.7)', overwrite: true });
  };

  /* Switching questions: the old bubbles float up and away, then the new conversation plays. */
  const show = (id, glide = true) => {
    state.current = id;
    root.querySelectorAll('.qlist .qb').forEach((b) => b.setAttribute('aria-current', String(b.dataset.id === id)));
    moveHl(!glide);
    const next = root.querySelector(`.stage .thread[data-id="${id}"]`);
    const old = [...root.querySelectorAll('.stage .thread.on')].filter((t) => t !== next);
    if (!old.length && next.classList.contains('on') && !leaving) return;
    leaving?.kill();
    leaving = null;
    const arrive = () => {
      root.querySelectorAll('.stage .thread.on').forEach((t) => {
        if (t === next) return;
        t.classList.remove('on');
        timelines.get(t)?.kill();
        if (G) G.set(t.querySelectorAll('.b, .ts, .rc, .rc span'), { clearProps: 'opacity,visibility,transform' });
      });
      next.classList.add('on');
      play(next);
    };
    if (old.length && moving()) {
      old.forEach((t) => timelines.get(t)?.kill());
      const gone = old.flatMap((t) => [...t.querySelectorAll('.ts, .b:not(.typing), .rc')]);
      G.set(old.map((t) => t.querySelector('.typing')), { autoAlpha: 0 });
      leaving = G.to(gone, { autoAlpha: 0, y: -24, scale: .86, rotation: (i) => (i % 2 ? 5 : -5), duration: .2, ease: 'power2.in', stagger: { each: .022, from: 'end' }, onComplete: () => { leaving = null; arrive(); } });
    } else {
      arrive();
    }
  };

  /* Phones open each answer by easing the panel's height, then play its bubbles. */
  const toggle = (btn, open) => {
    const panel = btn.closest('.q').querySelector('.a');
    const thread = panel.querySelector('.thread');
    btn.setAttribute('aria-expanded', String(open));
    if (G) G.killTweensOf(panel);
    if (open) {
      panel.classList.add('open');
      if (moving()) G.fromTo(panel, { height: panel.offsetHeight }, { height: () => panel.scrollHeight, duration: .5, ease: 'power3.out', clearProps: 'height' });
      play(thread);
    } else {
      timelines.get(thread)?.kill();
      if (moving()) G.fromTo(panel, { height: panel.offsetHeight }, { height: 0, duration: .36, ease: 'power2.inOut', onComplete: () => { panel.classList.remove('open'); G.set(panel, { clearProps: 'height' }); } });
      else panel.classList.remove('open');
    }
  };

  /* The page eases in: the headline types itself out like a text, with an iPhone's blue caret that blinks and goes;
     the questions and buttons rise in under it. The rhythm wobbles a little, the way a person types. */
  const typeHeadline = () => {
    const h1 = root.querySelector('.ttl');
    const chars = [...h1.querySelectorAll('.ch')];
    const caret = h1.querySelector('.caret');
    if (!moving() || !chars.length) return;
    const place = (ch, after) => {
      const box = h1.getBoundingClientRect(), r = ch.getBoundingClientRect();
      G.set(caret, { x: (after ? r.right + 2 : r.left - 4) - box.left, y: r.top - box.top + r.height * .16, height: r.height * .72 });
    };
    G.set(chars, { opacity: 0 });
    const tl = G.timeline({ delay: .12 });
    tl.call(() => place(chars[0], false)).set(caret, { opacity: 1 });
    let at = .18;
    chars.forEach((ch, i) => {
      at += .024 + ((i * 37) % 7) * .005 + (ch === ch.parentElement.firstElementChild && i ? .05 : 0);
      tl.call(() => { ch.style.opacity = '1'; place(ch, true); }, null, at);
    });
    tl.to(caret, { opacity: 0, duration: .01, repeat: 5, yoyo: true, repeatDelay: .38 }, '+=.25').set(caret, { opacity: 0 });
  };
  const enter = () => {
    typeHeadline();
    if (!moving()) return;
    G.from(root.querySelectorAll('.qlist .qb, .faq .q:not([data-extra]), .card'), { autoAlpha: 0, y: 16, duration: .55, stagger: .045, delay: .25, ease: 'power3.out', clearProps: 'transform' });
  };

  /* Site port: on its own page the FAQ played at load. Here it sits at the bottom of a long page, so the headline's
     typing, the rising questions and the first conversation wait until the section is on screen (a quarter of it).
     Until then they are parked invisible; a re-render after that (crossing the 900px breakpoint) plays at once. */
  let seen = false, pending = 0;
  const begin = () => {
    enter();
    if (wide.matches) show(state.current, false);
    else {
      const btn = root.querySelector(`.faq .qb[data-id="${state.current}"]`) || root.querySelector('.faq .qb');
      if (btn && btn.offsetParent) toggle(btn, true);
    }
  };
  const whenSeen = (fn) => {
    const ticket = ++pending;
    if (seen || !moving()) { seen = true; fn(); return; }
    const parked = root.querySelectorAll('.qlist .qb, .faq .q:not([data-extra]), .card');
    G.set(parked, { autoAlpha: 0 });
    G.set(root.querySelectorAll('.ttl .ch'), { opacity: 0 });
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      if (ticket !== pending) return;
      seen = true;
      G.set(parked, { clearProps: 'opacity,visibility' });
      fn();
    }, { threshold: 0.25 });
    io.observe(host);
  };

  const render = () => {
    sizes?.disconnect();
    listSizes?.disconnect();
    leaving?.kill();
    leaving = null;
    root.innerHTML = wide.matches ? laptop() : mobile();
    sizes = new ResizeObserver((entries) => entries.forEach((e) => paint(e.target)));
    root.querySelectorAll('.b').forEach((b) => sizes.observe(b));
    if (wide.matches) {
      listSizes = new ResizeObserver(() => moveHl(true));
      listSizes.observe(root.querySelector('.qlist'));
    }
    whenSeen(begin);
    /* Text settles its final width only once the page has drawn, so measure the open thread again then. */
    requestAnimationFrame(() => requestAnimationFrame(refitOpen));
  };

  /* All FAQs adds the other questions to the list, and takes them away again. */
  const setAll = (on) => {
    state.all = on;
    root.querySelectorAll('.qlist, .faq').forEach((l) => l.classList.toggle('all', on));
    const card = root.querySelector('.card.all');
    card.setAttribute('aria-expanded', String(on));
    card.querySelector('.lbl').textContent = on ? 'Show the top 6' : 'Browse all questions';
    if (on) {
      const extras = [...root.querySelectorAll('[data-extra]')];
      if (moving()) G.fromTo(extras, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: .4, stagger: .05, ease: 'back.out(1.6)', clearProps: 'transform' });
      const first = FAQS[TOP];
      if (wide.matches) { show(first.id); root.querySelector(`.qlist .qb[data-id="${first.id}"]`).focus({ preventScroll: true }); }
      else root.querySelector(`.faq .qb[data-id="${first.id}"]`).scrollIntoView({ behavior: moving() ? 'smooth' : 'auto', block: 'center' });
    } else if (FAQS.findIndex((f) => f.id === state.current) >= TOP) {
      if (wide.matches) show(FAQS[0].id);
      else root.querySelectorAll('.faq [data-extra] .qb[aria-expanded=true]').forEach((b) => toggle(b, false));
    }
    moveHl(true);
  };

  /* Bubbles are alive: point at one and it lifts a little; tap one and it boings like jelly from its tail. Neither
     interrupts a bubble still springing in. */
  const settledBubble = (el) => {
    const b = el?.closest?.('.b:not(.typing)');
    return b && moving() && !timelines.get(b.closest('.thread'))?.isActive() ? b : null;
  };
  root.addEventListener('pointerover', (e) => {
    const b = settledBubble(e.target);
    if (!b || b.contains(e.relatedTarget) || G.isTweening(b)) return;
    G.to(b, { y: -3, duration: .22, ease: 'power2.out' });
  });
  root.addEventListener('pointerout', (e) => {
    const b = settledBubble(e.target);
    if (!b || b.contains(e.relatedTarget)) return;
    G.to(b, { y: 0, duration: .4, ease: 'back.out(2.4)', overwrite: 'auto', clearProps: 'transform' });
  });

  root.addEventListener('click', (e) => {
    if (e.target.closest('.card.all')) { setAll(!state.all); return; }
    const bub = settledBubble(e.target);
    if (bub) {
      G.timeline()
        .to(bub, { scaleX: 1.08, scaleY: .9, duration: .09, ease: 'power2.out', overwrite: 'auto' })
        .to(bub, { scaleX: .95, scaleY: 1.07, duration: .11, ease: 'power2.inOut' })
        .to(bub, { scaleX: 1, scaleY: 1, y: 0, duration: .65, ease: 'elastic.out(1.2, .33)', clearProps: 'transform' });
      return;
    }
    const btn = e.target.closest('.qb');
    if (!btn) return;
    if (wide.matches) show(btn.dataset.id);
    else { state.current = btn.dataset.id; toggle(btn, btn.getAttribute('aria-expanded') !== 'true'); }
  });
  root.addEventListener('keydown', (e) => {
    const btn = e.target.closest('.qlist .qb');
    const keys = { ArrowDown: 1, ArrowUp: -1 };
    if (!btn || !(e.key in keys)) return;
    const shown = [...root.querySelectorAll('.qlist .qb')].filter((b) => b.offsetParent);
    const next = shown[shown.indexOf(btn) + keys[e.key]];
    if (!next) return;
    e.preventDefault();
    next.focus();
    show(next.dataset.id);
  });
  wide.addEventListener('change', render);
  let refit = 0;
  addEventListener('resize', () => {
    cancelAnimationFrame(refit);
    refit = requestAnimationFrame(refitOpen);
  });

  (document.fonts ? document.fonts.ready : Promise.resolve()).then(render);
}
