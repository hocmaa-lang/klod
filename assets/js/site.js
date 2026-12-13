/* קלוד בקליק: copy buttons, home demo, signup form */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* copy buttons on code blocks */
  $$('.code .copy').forEach(b => b.addEventListener('click', async () => {
    const t = $('code', b.parentElement).textContent;
    try { await navigator.clipboard.writeText(t); b.textContent = 'הועתק ✓'; }
    catch (e) { const r = document.createRange(); r.selectNodeContents($('code', b.parentElement)); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'סמנו והעתיקו'; }
    setTimeout(() => { b.textContent = 'העתקה'; }, 1800);
  }));

  /* home demo tabs */
  const tabs = $('#tabs'), pane = $('#pane');
  if (tabs && pane && window.DEMO) {
    const T = window.DEMO;
    tabs.innerHTML = T.map((x, i) => `<button role="tab" id="tab${i}" aria-selected="${i ? 'false' : 'true'}" data-i="${i}">${x.t}</button>`).join('');
    const show = i => {
      [...tabs.children].forEach((b, j) => b.setAttribute('aria-selected', j == i));
      const x = T[i];
      pane.innerHTML = x.term ? `<div class="term">${x.you}</div>` : `<div class="msg you"><small>אתם</small>${x.you}</div><div class="msg ai">${x.ai}</div>`;
    };
    tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(+b.dataset.i); });
    tabs.addEventListener('keydown', e => {
      const c = [...tabs.children].findIndex(b => b.getAttribute('aria-selected') == 'true'); let n;
      if (e.key == 'ArrowLeft') n = (c + 1) % T.length; else if (e.key == 'ArrowRight') n = (c - 1 + T.length) % T.length; else return;
      show(n); tabs.children[n].focus();
    });
    show(0);
  }

  /* trend chart */
  const ch = $('#chart');
  if (ch && window.TREND) {
    const { v, m } = window.TREND, mx = Math.max(...v), f = n => n >= 1000 ? Math.round(n / 1000) + 'K' : n;
    ch.innerHTML = v.map((x, i) => `<div class="${i == v.length - 1 ? 'last' : ''}" style="height:${x / mx * 100}%">${i == 0 || i >= v.length - 2 ? `<span>${f(x)}</span>` : ''}</div>`).join('');
    $('#months').innerHTML = m.map(x => `<span>${x}</span>`).join('');
  }

  /* signup -> FormSubmit */
  $$('form.lead').forEach(f => f.addEventListener('submit', async e => {
    e.preventDefault();
    const S = window.SITE || {}, msg = f.parentElement.querySelector('.form-msg'), btn = $('button[type=submit]', f);
    const email = (f.elements.email.value || '').trim();
    if (f.elements._honey.value) return;
    if (!/^\S+@\S+\.\S+$/.test(email)) { msg.textContent = 'נא להזין כתובת מייל תקינה.'; f.elements.email.focus(); return; }
    btn.disabled = true; btn.textContent = 'שולח…'; msg.textContent = '';
    let ok = false;
    try {
      const r = await fetch(S.form, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ 'אימייל': email, 'עמוד': location.href, 'הקשר': f.dataset.topic || '', _replyto: email, _subject: 'נרשם חדש: קלוד בקליק', _template: 'table', _captcha: 'false' }) });
      const j = await r.json().catch(() => ({})); ok = r.ok && String(j.success) === 'true';
    } catch (err) { ok = false; }
    if (ok) { msg.innerHTML = '<b>תודה!</b> הרשימה תגיע אליכם למייל בקרוב.'; f.reset(); try { window.fbq && fbq('track', 'Lead'); window.gtag && gtag('event', 'generate_lead', { form: f.dataset.topic || 'signup' }); } catch (_) {} }
    else msg.innerHTML = 'השליחה לא הושלמה. אפשר לכתוב לי ישירות <a href="https://wa.me/' + esc(S.whatsapp) + '" target="_blank" rel="noopener">בוואטסאפ</a>.';
    btn.disabled = false; btn.textContent = 'שלחו לי';
  }));
})();
