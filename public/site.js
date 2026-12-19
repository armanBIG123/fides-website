/* Fides Insurance Group site script: forms, menu, carrier strip, IMO comparison, carrier filter and website chat. */
(() => {
  /* Public keys only. The Supabase publishable key and the Web3Forms access key are safe in the browser.
     Never put a Supabase secret or service_role key here. */
  const SUPABASE_URL = "https://wzpbrznvrqaupuiedkpa.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_rjIsDkhRvUYo-9Dwh3Tiwg_6x6AeJ2O";
  /* Web3Forms emails every submission to the inboxes set on web3forms.com. */
  const WEB3FORMS_KEY = "37275468-697a-49c0-83ed-c0db1ea89fdb";

  const PHONE = '(910) 508-5209', TEL = 'tel:+19105085209', EMAIL = 'info@fidesinsurancegroup.com';
  const INTEREST = { new: 'Getting started', agent: 'Getting contracted', builder: 'Building an agency' };
  const HOME = document.body.dataset.page === 'home' ? '' : './';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* PaceLedger endpoint that files applications in the Fides recruiting pipeline. Empty turns it off. */
  const PACELEDGER_APPLY_URL = 'https://ifiqjixvvexaiooozjaa.supabase.co/functions/v1/website-application';

  /* ---------- Recruit links: ?ref=CODE credits the agent who shared the link ----------
     Saved for 90 days so it still counts if the visitor comes back later. A newer link wins. */
  const ATTR_KEY = 'fides_attr', ATTR_DAYS = 90;
  const attribution = (() => {
    const clean = (v, re, n) => (v && re.test(v) ? v.slice(0, n) : null);
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(ATTR_KEY) || 'null'); } catch (e) { /* private mode */ }
    if (saved && Date.now() - (saved.at || 0) > ATTR_DAYS * 864e5) saved = null;
    const q = new URLSearchParams(location.search);
    const txt = /^[\w .\-+]{1,100}$/;
    const now = {
      ref: clean((q.get('ref') || '').trim(), /^[A-Za-z0-9_-]{1,40}$/, 40),
      utm_source: clean(q.get('utm_source'), txt, 100),
      utm_medium: clean(q.get('utm_medium'), txt, 100),
      utm_campaign: clean(q.get('utm_campaign'), txt, 100)
    };
    if (now.ref || now.utm_source || now.utm_medium || now.utm_campaign) {
      saved = Object.assign({}, now, { landing: location.pathname, at: Date.now() });
      try { localStorage.setItem(ATTR_KEY, JSON.stringify(saved)); } catch (e) { /* private mode */ }
    }
    return saved || {};
  })();
  const attrLines = () => [
    attribution.ref && `Referred by: ${attribution.ref}`,
    attribution.utm_source && `Came from: ${[attribution.utm_source, attribution.utm_medium, attribution.utm_campaign].filter(Boolean).join(' / ')}`,
    `Page: ${location.pathname}`
  ].filter(Boolean);

  /* ---------- Sending: Supabase keeps a copy, Web3Forms sends the email. Success if either works. ---------- */
  const sendLead = (row, fields, subject) => {
    /* Attribution rides in the message column so the Supabase copy needs no new columns. */
    row = Object.assign({}, row, { message: [row.message, ...attrLines()].filter(Boolean).join('\n') });
    fields = Object.assign({}, fields, {
      'Referred by (recruit link)': attribution.ref || '(none)',
      'Came from': attribution.utm_source ? [attribution.utm_source, attribution.utm_medium, attribution.utm_campaign].filter(Boolean).join(' / ') : '(direct)',
      'Page': location.pathname
    });
    if (attribution.ref) subject += ` [ref: ${attribution.ref}]`;
    const toPortal = PACELEDGER_APPLY_URL
      ? fetch(PACELEDGER_APPLY_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(Object.assign({}, row, {
            ref: attribution.ref || null, utm_source: attribution.utm_source || null, utm_medium: attribution.utm_medium || null,
            utm_campaign: attribution.utm_campaign || null, landing_page: attribution.landing || null, page: location.pathname
          }))
        }).then(r => { if (!r.ok) throw new Error('paceledger ' + r.status); })
      : Promise.reject(new Error('paceledger not set'));
    const toSupabase = SUPABASE_URL && SUPABASE_ANON_KEY
      ? fetch(`${SUPABASE_URL}/rest/v1/fides_leads`, {
          method: 'POST',
          headers: Object.assign({ apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
            SUPABASE_ANON_KEY.startsWith('sb_') ? {} : { Authorization: `Bearer ${SUPABASE_ANON_KEY}` }),
          body: JSON.stringify(row)
        }).then(r => { if (!r.ok) throw new Error('supabase ' + r.status); })
      : Promise.reject(new Error('supabase not set'));
    const toEmail = WEB3FORMS_KEY
      ? fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(Object.assign({ access_key: WEB3FORMS_KEY, subject, from_name: 'Fides website', replyto: row.email || undefined }, fields))
        }).then(r => r.json()).then(j => { if (!j.success) throw new Error('web3forms ' + (j.message || 'failed')); })
      : Promise.reject(new Error('web3forms not set'));
    return Promise.allSettled([toSupabase, toEmail, toPortal]).then(rs => rs.some(x => x.status === 'fulfilled'));
  };

  /* ---------- Form helpers ---------- */
  const STATES = "AL Alabama|AK Alaska|AZ Arizona|AR Arkansas|CA California|CO Colorado|CT Connecticut|DE Delaware|DC District of Columbia|FL Florida|GA Georgia|HI Hawaii|ID Idaho|IL Illinois|IN Indiana|IA Iowa|KS Kansas|KY Kentucky|LA Louisiana|ME Maine|MD Maryland|MA Massachusetts|MI Michigan|MN Minnesota|MS Mississippi|MO Missouri|MT Montana|NE Nebraska|NV Nevada|NH New Hampshire|NJ New Jersey|NM New Mexico|NY New York|NC North Carolina|ND North Dakota|OH Ohio|OK Oklahoma|OR Oregon|PA Pennsylvania|RI Rhode Island|SC South Carolina|SD South Dakota|TN Tennessee|TX Texas|UT Utah|VT Vermont|VA Virginia|WA Washington|WV West Virginia|WI Wisconsin|WY Wyoming".split('|');
  $$('select[data-states]').forEach(sel => sel.insertAdjacentHTML('beforeend', STATES.map(s => `<option value="${s.slice(0, 2)}">${s.slice(3)}</option>`).join('')));

  const digits = v => v.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  const fmtPhone = el => el.addEventListener('input', () => {
    let d = el.value.replace(/\D/g, '');
    if (d.length === 11 && d[0] === '1') d = d.slice(1);
    d = d.slice(0, 10);
    el.value = d.length > 6 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : d.length > 3 ? `(${d.slice(0, 3)}) ${d.slice(3)}` : d;
  });
  $$('input[type=tel]').forEach(fmtPhone);

  const problem = el => {
    if (el.type === 'checkbox') return el.checked ? '' : el.dataset.msg;
    const v = el.value.trim();
    if (el.type === 'email') return (!v && !el.required) || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : el.dataset.msg;
    if (el.type === 'tel') return digits(v).length === 10 ? '' : el.dataset.msg;
    return v ? '' : el.dataset.msg;
  };
  const check = el => {
    const m = problem(el) || '';
    const out = document.getElementById(el.getAttribute('aria-describedby'));
    if (out) out.textContent = m;
    el.setAttribute('aria-invalid', m ? 'true' : 'false');
    return !m;
  };
  /* Wires live checks on a form's fields and returns its validate function. */
  const wire = form => {
    const fields = $$('[data-msg]', form);
    fields.forEach(el => el.addEventListener(el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'blur', () => {
      if (el.type === 'checkbox' || el.value || el.getAttribute('aria-invalid') === 'true') check(el);
    }));
    return () => {
      let first = null;
      fields.forEach(el => { if (!check(el) && !first) first = el; });
      if (first) first.focus();
      return !first;
    };
  };

  /* ---------- Page forms: application, agency builder, license path ---------- */
  const fullName = d => `${d.first.trim()} ${d.last.trim()}`;
  const baseRow = d => ({ first_name: d.first.trim(), last_name: d.last.trim(), email: d.email.trim(), phone: d.phone.trim(), state: d.state, consent: d.consent === 'on' });
  const contact = (d, row) => ({ 'Name': fullName(d), 'Email': row.email, 'Mobile phone': row.phone, 'State': row.state });
  const consentField = row => ({ 'Consent to calls, texts and emails': row.consent ? 'Yes' : 'No' });
  const KINDS = {
    application: d => {
      const row = Object.assign(baseRow(d), { license_status: d.license, interest: d.interest || null, message: (d.msg || '').trim() || null });
      return {
        row, subject: `New Fides application: ${fullName(d)} (${row.state})`,
        fields: Object.assign(contact(d, row), { 'License status': row.license_status, 'Interested in': INTEREST[row.interest] || 'Not specified', 'Message': row.message || '(none)' }, consentField(row))
      };
    },
    builder: d => {
      const team = d.team, imo = (d.imo || '').trim(), m = (d.msg || '').trim();
      const row = Object.assign(baseRow(d), {
        license_status: 'Licensed (agency builder)', interest: 'builder',
        message: [`Team size: ${team}`, imo && `Current IMO or upline: ${imo}`, m && `Message: ${m}`].filter(Boolean).join('\n')
      });
      return {
        row, subject: `Agency builder inquiry: ${fullName(d)} (${row.state}), team size: ${team}`,
        fields: Object.assign(contact(d, row), { 'Team size': team, 'Current IMO or upline': imo || '(not given)', 'Message': m || '(none)' }, consentField(row))
      };
    },
    license: d => {
      const m = (d.msg || '').trim();
      const row = Object.assign(baseRow(d), { license_status: d.license, interest: 'new', message: m || null });
      return {
        row, subject: `New license path signup: ${fullName(d)} (${row.state})`,
        fields: Object.assign(contact(d, row), { 'Where they are': row.license_status, 'Message': m || '(none)' }, consentField(row))
      };
    }
  };
  $$('form[data-kind]').forEach(form => {
    const validate = wire(form);
    const btn = $('button[type=submit]', form), msg = $('.msg', form), done = form.nextElementSibling;
    const label = btn.textContent;
    const say = (t, err) => { msg.textContent = t; msg.classList.toggle('err', !!err); };
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!validate()) { say('Please fix the highlighted fields.', true); return; }
      const d = Object.fromEntries(new FormData(form));
      if (d.website) { form.hidden = true; done.hidden = false; return; }
      const { row, subject, fields } = KINDS[form.dataset.kind](d);
      btn.disabled = true; btn.textContent = 'Sending…'; say('');
      if (await sendLead(row, fields, subject)) {
        form.hidden = true; done.hidden = false; done.focus();
      } else {
        say(`Something went wrong and your form was not sent. Please try again, call ${PHONE} or email ${EMAIL}.`, true);
        btn.disabled = false; btn.textContent = label;
      }
    });
  });

  /* "Start here" links and ?interest= preselect the application's interest. */
  const pick = v => { const r = $(`input[name="interest"][value="${v}"]`); if (r) r.checked = true; };
  $$('[data-interest]').forEach(a => a.addEventListener('click', () => pick(a.dataset.interest)));
  const qi = new URLSearchParams(location.search).get('interest');
  if (qi && INTEREST[qi]) pick(qi);

  /* ---------- Menu ---------- */
  const hdr = $('#hdr'), mbtn = $('#mbtn');
  if (hdr && mbtn) {
    const setMenu = o => { hdr.classList.toggle('open', o); mbtn.setAttribute('aria-expanded', String(o)); mbtn.setAttribute('aria-label', o ? 'Close menu' : 'Open menu'); };
    mbtn.addEventListener('click', () => setMenu(!hdr.classList.contains('open')));
    $('#menu').addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  }

  /* ---------- Carrier strip ---------- */
  const trk = $('#trk'), mqb = $('#mqb');
  if (trk) [...trk.children].forEach(li => {
    const c = li.cloneNode(true);
    c.setAttribute('aria-hidden', 'true');
    $$('img', c).forEach(im => { im.alt = ''; });
    $$('a', c).forEach(a => { a.tabIndex = -1; });
    trk.appendChild(c);
  });
  if (trk && mqb) mqb.addEventListener('click', () => {
    const p = trk.classList.toggle('paused');
    mqb.setAttribute('aria-pressed', String(p)); mqb.textContent = p ? 'Play' : 'Pause';
  });

  /* ---------- Compare your IMO ---------- */
  const cmp = $('#compare');
  if (cmp) {
    const boxes = $$('input[type=checkbox]', cmp), total = boxes.length;
    const you = $('#cmp-you'), bar = $('#cmp-bar'), head = $('#cmp-head'), gain = $('#cmp-gain'), cta = $('#cmp-cta');
    let touched = false;
    const render = () => {
      const on = boxes.filter(b => b.checked).length, miss = boxes.filter(b => !b.checked);
      you.textContent = `${on} of ${total}`;
      bar.style.width = `${(on / total) * 100}%`;
      if (!touched) return;
      head.textContent = miss.length ? `What you'd add at Fides (${miss.length})` : 'Your IMO checks every box.';
      gain.innerHTML = miss.length
        ? miss.map(b => `<li><span class="ck"><svg><use href="#i-check"/></svg></span><span>${esc(b.dataset.gain)}</span></li>`).join('')
        : `<li><span>That's a strong setup. If you ever want a second look, we're glad to compare contracts side by side.</span></li>`;
    };
    boxes.forEach(b => b.addEventListener('change', () => { touched = true; render(); }));
    render();
    cta.addEventListener('click', () => {
      pick('agent');
      const ta = $('#f-msg');
      const miss = boxes.filter(b => !b.checked).map(b => b.dataset.short);
      if (ta && touched && miss.length && (!ta.value.trim() || ta.dataset.auto === '1')) {
        ta.value = `From the IMO comparison, my current IMO doesn't give me: ${miss.join('; ')}.`;
        ta.dataset.auto = '1';
      }
    });
    const ta = $('#f-msg');
    if (ta) ta.addEventListener('input', () => { ta.dataset.auto = '0'; });
  }

  /* ---------- Carrier filter ---------- */
  const fil = $('#cfil');
  if (fil) {
    const cards = $$('.ccard'), count = $('#ccount'), btns = $$('button', fil);
    btns.forEach(b => b.addEventListener('click', () => {
      btns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      const f = b.dataset.f;
      let n = 0;
      cards.forEach(c => { const show = f === 'all' || c.dataset.tags.split(' ').includes(f); c.hidden = !show; if (show) n++; });
      count.textContent = f === 'all' ? `Showing all ${n} carriers and platforms`
        : `${n} ${n === 1 ? 'carrier writes' : 'carriers write'} ${b.dataset.l}`;
    }));
  }

  /* ---------- Website chat: quick automatic answers, and a call request when a person is needed ---------- */
  const ANSWERS = {
    leads: { q: 'Do you provide leads?', a: 'Yes. Fides has its own inbound lead program: TV and social media leads, screened leads, live transfers, and full weekly campaigns with a CRM and dialer included. A Fides leader walks you through how it works and what it costs on your first call.', href: `${HOME}#leads`, go: 'See how our leads work' },
    own: { q: 'Do I own my contract?', a: 'Yes. At Fides you own your contract, so the book you build stays yours to keep earning from or one day sell. As your team grows, you can open your own agency under Fides.', href: `${HOME}#own`, go: 'Read about ownership' },
    carriers: { q: 'Which carriers?', a: 'Fides works with 15 carriers and platforms, including Allianz, Nationwide, Athene, Corebridge and F&G, for term, IUL, whole life, final expense, annuities and more.', href: 'carriers.html', go: 'See every carrier' },
    license: { q: "I'm not licensed yet", a: 'No problem. Many agents start unlicensed. We guide you through pre-licensing, the state exam, your NPN and E&O, and you can start learning the business while you study.', href: 'get-licensed.html', go: 'See how to get licensed' },
    switch: { q: "I'm with another IMO", a: 'Usually you can still join. Some carriers require a release from your current upline before a contract can move, so we review your situation on the first call and map the cleanest path.', href: `${HOME}#compare`, go: 'Compare your IMO' },
    team: { q: 'I lead a team', a: 'Agency builders bring their teams to Fides for a contract they own, inbound leads, 15 carriers, training that duplicates and PaceLedger to run the team.', href: 'agency-builders.html', go: 'See the agency builder page' },
    next: { q: 'What happens after I apply?', a: 'A Fides leader reaches out for a short call about your goals and license status. You see carriers, contract levels and pay in writing before you sign, then start a 30-day plan with a field trainer.', href: `${HOME}#first30`, go: 'See your first 30 days' },
    time: { q: 'Part-time or full-time?', a: 'Either. Many agents start part-time and go full-time as their business grows. Results depend on your effort, and no income is guaranteed.' },
    pay: { a: "Contract levels and how you get paid are shown to you in writing before you sign. We don't make income promises, because results depend on your effort.", href: `${HOME}#apply`, go: 'Start your application' },
    cost: { a: "Applying is free. Lead costs and anything else you'd pay for are explained on your first call, before you commit to anything.", href: `${HOME}#apply`, go: 'Start your application' },
    apply: { a: 'The application only takes a couple of minutes, and a Fides leader reaches out after you send it.', href: `${HOME}#apply`, go: 'Go to the application' }
  };
  const RULES = [
    [/licen[cs]|\bexam|\btest\b|\bstudy|pre-?licens|\bnpn\b/i, 'license'],
    [/release|switch|another imo|other imo|current imo|my imo|upline|\bleav(e|ing)\b|move my|transfer my/i, 'switch'],
    [/\bleads\b|live transfer|dialer|\bcrm\b|\blead (gen|program|cost|vendor)/i, 'leads'],
    [/\bown\b|owner|vest|my book|sell my/i, 'own'],
    [/\bteam|agency|downline|recruit|builder|hierarchy/i, 'team'],
    [/carrier|compan|product|annuit|\biul\b|\bterm\b|final expense|whole life|allianz|nationwide|athene|corebridge/i, 'carriers'],
    [/part[- ]?time|full[- ]?time|\bhours\b|side hustle/i, 'time'],
    [/\bpay|\bcomp\b|compensation|commission|money|earn|income|contract level/i, 'pay'],
    [/cost|\bfees?\b|price|charge|how much/i, 'cost'],
    [/after i apply|next step|the process|interview/i, 'next'],
    [/apply|\bjoin|sign up|get started|\bstart/i, 'apply'],
    [/person|human|\bcall\b|talk|someone|\bphone\b|recruiter|real agent/i, 'human']
  ];

  const ICON_CHAT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v10.5H10l-6 4z"/><path d="M8.5 10h7M8.5 13h4.5"/></svg>';
  const shell = document.createElement('div');
  shell.className = 'fchat';
  shell.innerHTML = `
    <button class="fc-open" type="button" aria-expanded="false" aria-controls="fc-panel">${ICON_CHAT}<span>Questions? Ask us</span></button>
    <div class="fc-panel" id="fc-panel" role="dialog" aria-labelledby="fc-title" hidden>
      <div class="fc-head">
        <svg class="bdg" viewBox="0 0 200 200" aria-hidden="true"><use href="#badge"/></svg>
        <div><b id="fc-title">Ask Fides</b><small>Quick answers or a call back</small></div>
        <button class="fc-x" type="button" aria-label="Close chat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      <div class="fc-log" aria-live="polite" tabindex="-1"></div>
      <div class="fc-chips" role="group" aria-label="Common questions"></div>
      <form class="fc-in" autocomplete="off">
        <label class="sr" for="fc-q">Type your question</label>
        <input id="fc-q" type="text" placeholder="Type a question" maxlength="300" enterkeyhint="send">
        <button type="submit" aria-label="Send"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l16-8-6 16-2.6-5.4z"/><path d="M11.4 14.6L20 4"/></svg></button>
      </form>
    </div>`;
  document.body.appendChild(shell);
  const launcher = $('.fc-open', shell), panel = $('#fc-panel'), log = $('.fc-log', shell), chips = $('.fc-chips', shell);
  const ask = $('.fc-in', shell), input = $('#fc-q');
  let started = false, lastTyped = '';

  const scroll = () => { log.scrollTop = log.scrollHeight; };
  const add = (cls, html) => { const m = document.createElement('div'); m.className = `fc-m ${cls}`; m.innerHTML = html; log.appendChild(m); scroll(); return m; };
  const say = (html, then) => {
    if (reduce) { const m = add('bot', html); if (then) then(m); return; }
    const t = add('bot fc-typing', '<i></i><i></i><i></i>');
    t.setAttribute('aria-hidden', 'true');
    setTimeout(() => { t.remove(); const m = add('bot', html); if (then) then(m); }, 450);
  };
  const me = text => add('me', `<p>${esc(text)}</p>`);
  const answerHtml = k => { const x = ANSWERS[k]; return `<p>${esc(x.a)}</p>${x.href ? `<a class="go" href="${x.href}">${esc(x.go)} →</a>` : ''}`; };

  const personForm = question => {
    const id = 'fc' + Date.now().toString(36);
    say(`<p>Leave your name and mobile number and a Fides leader will reach out. Or call <a href="${TEL}">${PHONE}</a>.</p>
      <form class="fc-form" novalidate>
        <label class="sr" for="${id}n">Your name</label>
        <input type="text" id="${id}n" name="name" autocomplete="name" placeholder="Your name" required data-msg="Enter your name." aria-describedby="${id}en"><small class="fe" id="${id}en"></small>
        <label class="sr" for="${id}p">Mobile phone</label>
        <input type="tel" id="${id}p" name="phone" autocomplete="tel" inputmode="tel" placeholder="Mobile phone" required data-msg="Enter a 10-digit mobile number." aria-describedby="${id}ep"><small class="fe" id="${id}ep"></small>
        <label class="sr" for="${id}e">Email (optional)</label>
        <input type="email" id="${id}e" name="email" autocomplete="email" inputmode="email" placeholder="Email (optional)" data-msg="Enter a valid email address, or leave it blank." aria-describedby="${id}ee"><small class="fe" id="${id}ee"></small>
        <div class="hp" aria-hidden="true"><label for="${id}w">Website</label><input type="text" id="${id}w" name="website" tabindex="-1" autocomplete="off"></div>
        <label class="ok" for="${id}c"><input type="checkbox" id="${id}c" name="consent" required data-msg="Check this box so we can contact you." aria-describedby="${id}ec"><span>I agree that Fides Insurance Group may call or text me at this number, including by automated means. Consent is not a condition of joining. Message and data rates may apply; reply STOP to opt out. See our <a href="privacy.html" target="_blank" rel="noopener">Privacy Policy</a>.</span></label><small class="fe" id="${id}ec"></small>
        <button class="btn btn-a" type="submit">Request a call</button>
        <p class="msg" aria-live="polite"></p>
      </form>`, m => {
      const f = $('form', m), btn = $('button', f), msg = $('.msg', f);
      fmtPhone($('input[type=tel]', f));
      const validate = wire(f);
      f.addEventListener('submit', async e => {
        e.preventDefault();
        if (!validate()) { msg.textContent = 'Please fix the highlighted fields.'; msg.classList.add('err'); return; }
        const d = Object.fromEntries(new FormData(f));
        if (d.website) { f.remove(); say('<p>Thanks. A Fides leader will reach out soon.</p>'); return; }
        const name = d.name.trim(), parts = name.split(/\s+/), first = parts.shift(), last = parts.join(' ');
        const row = { first_name: first, last_name: last || null, email: d.email.trim() || null, phone: d.phone.trim(), state: null, license_status: null, interest: null, message: `Website chat${question ? `. Question: ${question}` : ''}`, consent: true };
        const fields = { 'Name': name, 'Mobile phone': row.phone, 'Email': row.email || '(not given)', 'Question': question || '(none)', 'Page': location.pathname, 'Consent to calls and texts': 'Yes' };
        btn.disabled = true; btn.textContent = 'Sending…'; msg.textContent = ''; msg.classList.remove('err');
        if (await sendLead(row, fields, `Website chat: ${name} asked for a call`)) {
          f.remove(); log.focus({ preventScroll: true });
          say(`<p>Thanks, ${esc(first)}. A Fides leader will reach out at ${esc(row.phone)}.</p>`);
        } else {
          msg.textContent = `That didn't go through. Please try again or call ${PHONE}.`; msg.classList.add('err');
          btn.disabled = false; btn.textContent = 'Request a call';
        }
      });
    });
  };

  const respond = (key, question) => {
    if (key === 'human') return personForm(question);
    if (key && ANSWERS[key]) return say(answerHtml(key));
    say('<p>Good question. A Fides leader can answer that one directly.</p>', () => personForm(question));
  };

  chips.innerHTML = Object.entries(ANSWERS).filter(([, x]) => x.q).map(([k, x]) => `<button type="button" data-k="${k}">${esc(x.q)}</button>`).join('')
    + '<button type="button" data-k="human">Talk to a person</button>';
  chips.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    me(b.textContent); respond(b.dataset.k, lastTyped);
  });
  ask.addEventListener('submit', e => {
    e.preventDefault();
    const q = input.value.trim(); if (!q) return;
    input.value = ''; lastTyped = q; me(q);
    const hit = RULES.find(([re]) => re.test(q));
    respond(hit ? hit[1] : null, q);
  });

  const openChat = () => {
    panel.hidden = false; launcher.setAttribute('aria-expanded', 'true');
    if (!started) {
      started = true;
      add('bot', '<p>Hi, welcome to Fides. Ask about leads, contracts, carriers or getting licensed, or tap a question below.</p><p class="sm">These are quick automatic answers. For anything else, a Fides leader can call you.</p>');
    }
    (matchMedia('(pointer: fine)').matches ? input : $('.fc-x', panel)).focus();
  };
  const closeChat = () => { panel.hidden = true; launcher.setAttribute('aria-expanded', 'false'); launcher.focus(); };
  launcher.addEventListener('click', openChat);
  $('.fc-x', panel).addEventListener('click', closeChat);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) closeChat(); });
  log.addEventListener('click', e => { if (e.target.closest('a.go')) { panel.hidden = true; launcher.setAttribute('aria-expanded', 'false'); } });

  /* ---------- Footer year ---------- */
  const yr = $('#yr');
  if (yr) yr.textContent = String(new Date().getFullYear());
})();
