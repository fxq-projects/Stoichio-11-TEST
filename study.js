;(() => {
  'use strict'
  const $ = (id) => document.getElementById(id),
    val = (id) => $(id).value.trim(),
    E = esc,
    desk = $('desk')
  const local = location.origin === 'http://127.0.0.1:8765'
  const levels = [
    'Junior secondary',
    'Cambridge IGCSE',
    'Cambridge O Level',
    'Australian senior secondary',
    'IB Chemistry SL',
    'IB Chemistry HL',
    'A Level Chemistry',
    'Introductory university',
  ]
  const formats = [
    'Mixed',
    'Multiple choice',
    'Multiple selection',
    'True or false',
    'Fill in the blank',
    'Short written response',
    'Extended response',
    'Calculations',
    'Chemical equation balancing',
    'Data interpretation',
    'Graph analysis',
    'Experimental analysis',
  ]
  const tabs = ['Library', 'Create', 'Ask', 'Notes', 'Cards', 'Lab', 'Profile']
  const fresh = () => ({
    notes: [],
    sessions: [],
    decks: [],
    level: levels[1],
    folder: 'Chemistry',
  })
  let db = fresh(),
    page,
    active,
    deck,
    queue = [],
    flip = false,
    editing = -1,
    profile = '',
    key,
    salt,
    serial = Promise.resolve(),
    busy = false,
    noticeTimer
  const guest = 'stoichio.v1',
    prefix = guest + '.profile.'
  try {
    db = JSON.parse(localStorage.getItem(guest)) || fresh()
  } catch {
    alert('Browser storage unavailable. Changes may not persist.')
  }
  // Display only. Never rewrite drafts, stored answers or grading keys.
  const smallDigits = s => s.replace(/\d/g,n=>'₀₁₂₃₄₅₆₇₈₉'[n])
  const upperDigits = s => s.replace(/[0-9+−-]/g,n=>n==='+'?'⁺':n==='-'||n==='−'?'⁻':'⁰¹²³⁴⁵⁶⁷⁸⁹'[n])
  function chemistry(value) {
    return String(value??'')
      .replace(/\\(?:ce|mathrm|text)\{([^{}]+)\}/g,'$1')
      .replace(/([A-Za-z)\]])_(?:\{(\d+)\}|(\d+))/g,(_,a,b,c)=>a+smallDigits(b||c))
      .replace(/\^(?:\{([+−-]?\d+[+−-]?|[+−-])\}|([+−-]?\d+[+−-]?|[+−-]))/g,(_,a,b)=>upperDigits(a||b))
      .replace(/\b(cm|dm|mm|m)([23])\b/g,(_,u,n)=>u+upperDigits(n))
      .replace(/(^|[^a-zA-Z])((?:[A-Z][a-z]?|\([A-Z][A-Za-z0-9₀-₉]*\)|\[[A-Z][A-Za-z0-9₀-₉()]*\])[0-9₀-₉]*(?:(?:[A-Z][a-z]?|\([A-Z][A-Za-z0-9₀-₉]*\))[0-9₀-₉]*)*)([+−-]?)(?![A-Za-z])/g,
        (whole,left,f,sign,offset,source)=>{
          const elements=f.match(/[A-Z][a-z]?/g)||[]
          if(!elements.length||!elements.every(a=>Object.hasOwn(PT,a)))return whole
          const next=source.slice(offset+whole.length)
          if(sign&&(/^[0-9A-Za-z]/.test(next)||/^\s*(?:>|→)/.test(next)))return left+smallDigits(f)+sign
          if(sign&&/^[A-Z][a-z]?[2-9]$/.test(f)&&!/^([HONFIS]|Cl|Br)\d$/.test(f))
            return left+f.slice(0,-1)+upperDigits(f.slice(-1)+sign)
          const charge=sign&&(!next||/^[\s.,;:)(]/.test(next))
          return left+smallDigits(f)+(charge?upperDigits(sign):sign)
        })
      .replace(/\s*->\s*/g,' → ')
  }
  const chemHTML = s=>E(chemistry(s))
  const sheetStyle=document.createElement('style')
  sheetStyle.textContent=`
    #study-wait{margin:12px 0;max-width:610px;color:#205f4b;font-size:14px;scroll-margin:100px 0}
    #study-wait .status{display:flex;gap:9px;align-items:center}
    #study-wait .status:before{content:'';width:7px;height:7px;border-radius:50%;background:#108462}
    #study-wait button{font-size:14px;padding:7px 12px}
    #study-wait .verify{max-width:360px}
    #study-wait .permission{border-left:3px solid #157757;background:#f1f8f4;padding:12px 16px}
    #study-wait .permission p{font-size:14px;margin:0 0 9px}
    #study-wait .permission button{margin:0 8px 2px 0}
    #study-wait .cancel-task{border:none;color:#466358;background:none;text-decoration:underline;margin-left:auto}
    #desk button:disabled{cursor:wait}
    body.paper-open{overflow:hidden}
    #sheet-view{position:fixed;inset:0;background:#e9eeeb;overflow:auto;z-index:1000;overscroll-behavior:contain}
    #sheet-view .bar{position:sticky;top:0;background:white;border-bottom:1px solid #cee0d6;z-index:2}
    #sheet-view .tools{display:flex;gap:8px;align-items:center;padding:12px 14px;flex-wrap:wrap;max-width:910px;margin:auto}
    #sheet-view .tools strong{margin-right:auto;color:#0c5d46}
    #sheet-view .tools button{padding:8px 13px;font-size:14px}
    #sheet-view .tools small{width:100%;color:#556860}
    #sheet-view .sheet{display:block;width:min(794px,96%);height:auto;margin:20px auto;background:white;box-shadow:0 1px 7px #23382c20}
    @media print{
      body.paper-open>*:not(#sheet-view),#sheet-view .bar{display:none!important}
      html:has(body.paper-open),body.paper-open,#sheet-view{margin:0!important;padding:0!important;overflow:visible!important;position:static!important;background:white!important;height:auto!important}
      #sheet-view .sheet{display:block;width:100%;height:auto;margin:0;box-shadow:none;break-inside:avoid;break-after:page;page:stoichioSheet}
      #sheet-view .sheet:last-child{break-after:auto}
      @page stoichioSheet{size:A4 portrait;margin:0}
    }`
  document.head.append(sheetStyle)

  const btn = (title, act, style = 'plain') =>
    `<button class="${style}" onclick="S.run(()=>S.${act},this)">${style==='flip'?chemHTML(title):E(title)}</button>`
  const actions = (...b) => '<div class="actions">' + b.join('') + '</div>'
  const input = (id, label, value = '', type = 'text', attr = '') =>
    `<label>${E(label)}<input id="${id}" type="${type}" value="${E(value)}" ${attr}></label>`
  const area = (id, label, value = '') =>
    `<label>${E(label)}<textarea maxlength="80000" id="${id}">${E(value)}</textarea></label>`
  const select = (id, title, opts, v) =>
    `<label>${E(title)}<select id="${id}">${opts.map((o) => `<option ${o === v ? 'selected' : ''}>${E(o)}</option>`).join('')}</select></label>`
  const check = (id, title, on = false) =>
    `<label><input type="checkbox" id="${id}" ${on ? 'checked' : ''}> ${E(title)}</label>`
  const box = (t) => '<div class="wash">' + t + '</div>',
    para = (t) => '<p class="pre">' + chemHTML(t) + '</p>',
    hint = (t) => '<p class="muted">' + chemHTML(t) + '</p>',
    h = (t) => '<h1>' + chemHTML(t) + '</h1>'
  const remote = location.origin === 'https://fxq-projects.github.io' &&
    location.pathname.startsWith('/Stoichio-11-TEST/')
  const endpoint = 'https://stoichio-ai.fxq-projects.workers.dev'
  let verifiedConsent = false, visitPass=''
  try{verifiedConsent=sessionStorage.getItem('stoichio-consent-4')==='yes'}catch{}
  let publicKey
  async function requestJSON(url, options = {}) {
    let r, data
    try {
      r = await fetch(endpoint + url, {
        credentials: 'omit', referrerPolicy: 'no-referrer',
        signal: typeof AbortSignal.any==='function'?AbortSignal.any([controller.signal,AbortSignal.timeout(100000)]):controller.signal, ...options
      })
      data = await r.json()
    } catch {
      if(controller.signal.aborted)throw cancelled()
      throw Error('Cannot reach Stoichio AI. Check your connection and the Worker deployment. Bank practice still works.')
    }
    if(data?.pass)visitPass=data.pass
    if(!r.ok)throw Object.assign(Error(data.error||'The AI service is unavailable.'),{status:r.status})
    return data
  }
  // The status line sits beside the action the student chose.
  let waiting, controller, widgetScript
  function statusLine(text) {
    if(!waiting)return
    if(!waiting.isConnected)desk.append(waiting)
    waiting.querySelector('output').textContent=text
  }
  function cancelled(){return Error('Request cancelled.')}
  function inlineConsent(){
    return new Promise((resolve,reject)=>{
      const panel=waiting.querySelector('.permission')
      panel.hidden=false
      waiting.querySelector('.status').hidden=true
      waiting.querySelector('.status').style.display='none'
      panel.innerHTML='<p>Allow AI in this tab? Your question, selected text notes, recent chat or answers for marking will be sent to Cloudflare. Leave out personal details.</p><button type="button">Allow for this visit</button><button type="button" class="plain">Cancel</button>'
      panel.querySelector('button').onclick=()=>{
        verifiedConsent=true
        try{sessionStorage.setItem('stoichio-consent-4','yes')}catch{}
        panel.hidden=true
        const line=waiting.querySelector('.status')
        line.hidden=false;line.style.display=''
        resolve()
      }
      panel.querySelector('.plain').onclick=()=>reject(cancelled())
      panel.scrollIntoView({block:'nearest'})
    })
  }
  async function verification(){
    const signal=controller.signal
    if(!window.turnstile&&!widgetScript){
      widgetScript=new Promise((resolve,reject)=>{
        const script=document.createElement('script')
        const error=()=>{script.remove();reject(Error('Verification could not load. Check your browser settings.'))}
        const timer=setTimeout(error,18000)
        script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
        script.async=true
        script.onload=()=>{clearTimeout(timer);resolve()}
        script.onerror=()=>{clearTimeout(timer);error()}
        document.head.append(script)
      }).catch(e=>{widgetScript=null;throw e})
    }
    const [key]=await Promise.all([publicKey||requestJSON('/config').then(r=>r.key),widgetScript])
    if(signal.aborted)throw cancelled()
    assert(key,'Missing verification site key.')
    publicKey=key
    return new Promise((resolve,reject)=>{
      const anchor=waiting.querySelector('.verify')
      let id,done=false
      const abort=()=>finish(null,'Request cancelled.')
      function finish(token,message){
        if(done)return
        done=true
        clearTimeout(timer)
        signal.removeEventListener('abort',abort)
        if(id!=null)try{window.turnstile.remove(id)}catch{}
        anchor.replaceChildren()
        if(token)resolve(token)
        else reject(Error(message||'Verification expired. Try again.'))
      }
      const timer=setTimeout(()=>finish(),115000)
      signal.addEventListener('abort',abort,{once:true})
      try{
        id=window.turnstile.render(anchor,{
          sitekey:publicKey,action:'stoichio',appearance:'interaction-only',
          size:anchor.clientWidth<300?'compact':'flexible',
          'before-interactive-callback':()=>{
            if(done)return
            statusLine('Complete the check below to continue.')
            requestAnimationFrame(()=>waiting?.scrollIntoView({block:'center'}))
          },
          callback:token=>finish(token),
          'error-callback':code=>{
            publicKey=null
            finish(null,'Verification failed'+(/^\d+$/.test(code)?' ('+code+')':'')+'. Please retry.')
            return true
          },
          'expired-callback':()=>finish(),
          'timeout-callback':()=>finish()
        })
      }catch{finish(null,'Unable to start verification. Refresh this page and retry.')}
    })
  }
  async function cloud(data){
    assert(!data.images?.length, 'Hosted AI accepts text only. Deselect photos and paste the relevant text.')
    assert(JSON.stringify(data).length<=25000,'Use shorter notes or a smaller set.')
    if(!verifiedConsent)await inlineConsent()
    waiting.querySelector('.cancel-task').hidden=false
    const label=data.task==='Ask'?'Preparing your answer…':data.task==='Mark'?'Reviewing your working…':data.task==='Guide'?'Writing your guide…':waiting.querySelector('output').textContent
    statusLine(label)
    const send=auth=>requestJSON('/ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...auth,data,v4:true})})
    if(visitPass){
      try{return await send({pass:visitPass})}
      catch(e){if(e.status!==401)throw e;visitPass=''}
    }
    const token=await verification()
    statusLine(label)
    return send({token})
  }

  const setup = remote
    ? 'AI requests go to Cloudflare. Use text only and remove personal details. Check generated answers. Offline bank practice stays in this browser.'
    : local
    ? 'Local server selected. AI needs llama.cpp and the model running. Check generated chemistry before relying on it.'
    : 'AI and document extraction need the local server. Open the project README for setup. Bank practice, text notes and manual decks work here.'
  function notify(t, hold = false) {
    if(hold && waiting && t.startsWith('Creating items')){statusLine(t);return}
    clearTimeout(noticeTimer)
    $('notice').textContent = t
    if (!hold) noticeTimer = setTimeout(() => notify('', true), 7000)
  }
  function assert(
    ok,
    msg = 'The model returned incomplete data. Try a smaller session.',
  ) {
    if (!ok) throw Error(msg)
  }
  const b64 = (bytes) => {
    let s = ''
    for (let i = 0; i < bytes.length; i += 8192)
      s += String.fromCharCode(...bytes.slice(i, i + 8192))
    return btoa(s)
  }
  const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)),
    enc = new TextEncoder()
  function save() {
    const data = JSON.stringify(db),
      name = profile,
      k = key,
      seed = salt
    if (!name) {
      try {
        localStorage.setItem(guest, data)
      } catch {
        notify(
          'Storage full or blocked. Changes are only in memory. Remove large files.',
          true,
        )
      }
      return
    }
    serial = serial
      .then(async () => {
        const iv = crypto.getRandomValues(new Uint8Array(12))
        const raw = await crypto.subtle.encrypt(
          { name: 'AES-GCM', iv },
          k,
          enc.encode(data),
        )
        localStorage.setItem(
          prefix + name,
          JSON.stringify([seed, b64(iv), b64(new Uint8Array(raw))]),
        )
      })
      .catch(() =>
        notify(
          'Profile could not be saved. Check browser storage and remove large files.',
          true,
        ),
      )
    return serial
  }
  async function login(create) {
    const name = val('user').toLowerCase(),
      pass = $('pw').value
    assert(
      /^[a-z0-9_-]{2,30}$/.test(name) && pass.length >= 10,
      'Use a short profile name with letters, numbers, - or _ and at least 10 password characters.',
    )
    const old = localStorage.getItem(prefix + name)
    assert(
      create ? !old : old,
      create
        ? 'That name is taken on this device.'
        : 'No matching profile on this device.',
    )
    const [seed, iv, data] = old
      ? JSON.parse(old)
      : [b64(crypto.getRandomValues(new Uint8Array(16)))]
    const material = await crypto.subtle.importKey(
      'raw',
      enc.encode(pass),
      'PBKDF2',
      false,
      ['deriveKey'],
    )
    const k = await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: bytes(seed),
        iterations: 600000,
        hash: 'SHA-256',
      },
      material,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt'],
    )
    try {
      db = old
        ? JSON.parse(
            new TextDecoder().decode(
              await crypto.subtle.decrypt(
                { name: 'AES-GCM', iv: bytes(iv) },
                k,
                bytes(data),
              ),
            ),
          )
        : fresh()
    } catch {
      throw Error('Incorrect password or damaged profile.')
    }
    profile = name
    key = k
    salt = seed
    await save()
    studio('Library')
  }
  function profileView() {
    return (
      h('Study profile') +
      para(
        'This browser keeps guest work in plain storage. A password protects a separate local profile. Clearing site data deletes your work. There is no password reset or cloud copy.',
      ) +
      (profile
        ? box('Unlocked as ' + E(profile)) + btn('Lock profile', 'exit(false)')
        : input(
            'user',
            'Local profile name',
            '',
            'text',
            'autocomplete="username"',
          ) +
          input(
            'pw',
            'Password',
            '',
            'password',
            'autocomplete="current-password"',
          ) +
          actions(
            btn('Unlock', 'login(false)', 'primary'),
            btn('Create empty profile', 'login(true)'),
          )) +
      '<h2>Privacy</h2>' +
      para(
        'Use a nickname. Remove names and school IDs before uploading. AI requests include selected notes, topic and recent conversation or question data. On GitHub Pages, AI requests go to Cloudflare after confirmation. Offline activities stay in the browser. The local server uses local inference. Lock your profile before leaving a shared device.',
      ) +
      btn(
        profile ? 'Delete this profile' : 'Clear guest work',
        'exit(true)',
        'plain danger',
      )
    )
  }
  async function exit(remove) {
    if (remove && !confirm('Permanently erase this workspace?')) return
    await serial
    if (remove) localStorage.removeItem(profile ? prefix + profile : guest)
    visitPass='';verifiedConsent=false
    try{sessionStorage.removeItem('stoichio-consent-4')}catch{}
    profile = ''
    key = salt = undefined
    db = JSON.parse(localStorage.getItem(guest)) || fresh()
    deck = undefined
    queue = []
    studio('Library')
  }
  function studio(p = 'Library') {
    page = p
    active = null
    editing = -1
    flip = false
    queue = []
    deck = null
    showView('studio')
    $('tabs').innerHTML = tabs
      .map((t) => btn(t, `go('${t}')`, t === p ? 'here' : ''))
      .join('')
    desk.innerHTML = {
      Library: library,
      Create: () => builder(false),
      Ask: () => builder(true),
      Notes: notes,
      Cards: cards,
      Lab: labs,
      Profile: profileView,
    }[p]()
    if (p === 'Create') mode()
    if(p==='Lab')filterLabs()
  }
  window.studio = studio
  const folder = () =>
    input(
      'folder',
      'Collection',
      db.folder,
      'text',
      'maxlength="60" list="folders"',
    ) +
    '<datalist id="folders">' +
    [
      ...new Set(
        [...db.notes, ...db.sessions, ...db.decks].map((n) => n.folder),
      ),
    ]
      .map((f) => '<option>' + E(f) + '</option>')
      .join('') +
    '</datalist>'
  const scope = () => (db.folder = val('folder') || 'Chemistry')
  const row = (t) => '<div class="strip">' + t + '</div>'
  const total = (s) => s.items.reduce((n, q) => n + q.marks, 0),
    score = (s) => s.items.reduce((n, q) => n + (q.score || 0), 0)
  const stat = (s) =>
    s.items?.length
      ? s.done
        ? score(s) + ' / ' + total(s) + ' marks'
        : s.items.filter((q) => q.lock).length +
          ' / ' +
          s.items.length +
          ' answered'
      : ''
  function library(filter = '') {
    const groups = new Map(),
      review = [],
      stars = []
    let list = ''
    db.sessions.forEach((s, i) => {
      if (!s.done && s.end && s.end <= Date.now()) {
        s.items.forEach((q) => {
          if (!q.lock) mark(q)
        })
        s.done = true
        s.end = null
        save()
      }
      if (filter && s.folder !== filter) return
      for (const q of s.items || []) {
        if (q.star) stars.push([i, q])
        if (q.score == null) continue
        const topic = q.concept || s.topic
        let a = groups.get(topic) || [0, 0, new Set()]
        a[1]++
        if (q.score === q.marks) a[0]++
        else {
          review.push([i, q])
          a[2].add(q.q)
        }
        groups.set(topic, a)
      }
      list += row(
        '<strong>' +
          chemHTML(s.topic) +
          '</strong>' +
          hint(
            [
              s.kind,
              s.folder,
              s.difficulty,
              !s.done&&s.goal>s.items.length?s.items.length+' of '+s.goal+' ready · Resume':stat(s),
              new Date(s.date).toLocaleDateString('en-AU'),
            ]
              .filter(Boolean)
              .join(' · '),
          ) +
          actions(
            btn('Open', `open(${i})`),
            btn('Delete', `remove('sessions',${i})`),
          ),
      )
    })
    const folders = [
      ...new Set(
        [...db.notes, ...db.sessions, ...db.decks].map((n) => n.folder),
      ),
    ]
    const ordered = [...groups].sort(
      ([, a], [, b]) => a[0] / a[1] - b[0] / b[1],
    )
    const summary = ordered
      .map(([k, [right, n, m]]) =>
        row(
          '<b>' +
            E(k) +
            '</b> · ' +
            right +
            '/' +
            n +
            ' fully correct' +
            (n - right > m.size ? ' · repeated errors' : '') +
            `<progress max="${n}" value="${right}"></progress>`,
        ),
      )
      .join('')
    const details = (label, qs) =>
      `<details><summary>${label} (${qs.length})</summary>` +
      qs
        .map(([i, q]) => row(para(q.q) + btn('Review session', `open(${i})`)))
        .join('') +
      '</details>'
    return (
      h('My study') +
      hint((profile || 'Guest') + ' · Saved in this browser') +
      actions(
        btn('New session', "go('Create')", 'primary'),
        btn('Add notes', "go('Notes')"),
        btn('Review cards', "go('Cards')"),
      ) +
      (folders.length
        ? select(
            'filter',
            'Show collection',
            ['All collections', ...folders],
            filter,
          ).replace(
            '<select',
            '<select onchange="S.filter(this.selectedIndex?this.value:\'\')"',
          )
        : '') +
      (ordered.length
        ? box(
            ordered[0][1][0] < ordered[0][1][1]
              ? 'Revisit ' +
                  E(ordered[0][0]) +
                  ' with another example. ' +
                  btn('Retry missed questions', 'retryAll()')
              : 'All marked answers earned full marks. Try a more challenging session.',
          ) +
          '<details><summary>Accuracy by concept</summary>' +
          summary +
          '</details>'
        : hint('Answer a question to start tracking accuracy.')) +
      details('Bookmarks', stars) +
      details('Missed questions', review) +
      '<h2>Notes and decks</h2>' +
      ([
        ...db.notes.map((n, i) => [n, 'note', i]),
        ...db.decks.map((d, i) => [d, 'deck', i]),
      ]
        .filter(([n]) => !filter || filter === n.folder)
        .map(([n, t, i]) =>
          row(btn(n.name, `jump('${t}',${i})`) + ' ' + E(n.folder) + ' · ' + t),
        )
        .join('') || hint('Add class notes or make a flashcard deck.')) +
      '<h2>Study history</h2>' +
      (list ||
        hint('Your conversations, lessons and practice will appear here.'))
    )
  }
  function remove(type, i) {
    if (
      confirm('Delete this item? Existing sessions can still contain excerpts.')
    ) {
      db[type].splice(i, 1)
      save()
      studio(page)
    }
  }
  async function post(url, data) {
    if(remote && url==='ai') return cloud(data)
    if(remote && url==='extract') throw Error('Paste text or import a TXT file here. Document extraction needs the local server.')
    assert(
      local,
      'Start the local server and open http://127.0.0.1:8765 first. See README.',
    )
    let res
    try {
      res = await fetch('/' + url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(250000),
      })
    } catch {
      throw Error(
        'Local server unavailable or timed out. Check the terminal and retry.',
      )
    }
    const out = await res.json()
    assert(res.ok, out.error || 'Local request rejected.')
    return out
  }
  function notes() {
    return (
      h('Study notes') +
      hint(setup) +
      folder() +
      input('title', 'Note title', '', 'text', 'maxlength="100"') +
      area(
        'paste',
        'Paste notes or enter a definition per line using term = meaning',
      ) +
      btn('Save note', 'note()', 'primary') +
      '<h2>Import files</h2>' +
      hint(
        'Up to five files at once. TXT and images work in your browser. PDF, DOCX and PPTX need the local server. 4 MB per file, 80,000 characters per document. Photos are resized before saving.',
      ) +
      '<input id="files" type="file" multiple accept=".txt,.md,.pdf,.docx,.pptx,image/jpeg,image/png,image/webp">' +
      btn('Import selected files', 'upload()') +
      db.notes
        .map(
          (n, i) =>
            `<details id="note${i}" class="strip"><summary>${E(n.name)} · ${E(n.folder)}</summary>` +
            (n.image
              ? `<img alt="Uploaded page" src="data:image/jpeg;base64,${n.image}">`
              : area('edit' + i, 'Check extracted text', n.text)) +
            input('move' + i, 'Collection', n.folder) +
            actions(
              btn('Save changes', `editNote(${i})`),
              btn('Study this', `fromNote(${i})`),
              btn('Delete', `remove('notes',${i})`),
            ) +
            '</details>',
        )
        .join('')
    )
  }
  function note() {
    assert(val('paste'), 'Enter some notes first.')
    db.notes.unshift({
      name: val('title') || 'Untitled note',
      folder: scope(),
      text: val('paste'),
    })
    save()
    studio('Notes')
  }
  function editNote(i) {
    const n = db.notes[i]
    if (!n.image) n.text = val('edit' + i)
    n.folder = val('move' + i) || 'Chemistry'
    save()
    studio('Notes')
  }
  async function photo(f) {
    assert(
      f.size <= 4e6 && /^image\/(jpeg|png|webp)$/.test(f.type),
      'Choose a PNG, JPEG or WebP under 4 MB.',
    )
    const bitmap = await createImageBitmap(f),
      c = document.createElement('canvas'),
      scale = Math.min(1, 1350 / Math.max(bitmap.width, bitmap.height))
    c.width = Math.max(1, bitmap.width * scale)
    c.height = Math.max(1, bitmap.height * scale)
    const ctx = c.getContext('2d')
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.drawImage(bitmap, 0, 0, c.width, c.height)
    bitmap.close()
    return c.toDataURL('image/jpeg', 0.82).split(',')[1]
  }
  async function upload() {
    const files = [...$('files').files],
      added = []
    assert(files.length && files.length <= 5, 'Select one to five files.')
    for (const f of files) {
      assert(
        f.size > 0 && f.size <= 4e6,
        'Each file must be nonempty and under 4 MB.',
      )
      const n = { folder: scope(), name: f.name }
      if (f.type.startsWith('image/')) n.image = await photo(f)
      else {
        n.text = /\.(txt|md)$/i.test(f.name)
          ? await f.text()
          : (
              await post('extract', {
                file: b64(new Uint8Array(await f.arrayBuffer())),
              })
            ).text
        assert(
          n.text.trim() && n.text.length <= 80000,
          'Check the text length. Limit 80,000 characters.',
        )
      }
      added.push(n)
    }
    db.notes.unshift(...added)
    save()
    studio('Notes')
  }
  function sources() {
    return db.notes.length
      ? '<details open><summary>Use my notes</summary>' +
          db.notes
            .map((n, i) => check('src' + i, n.folder + ' · ' + n.name))
            .join('') +
          '</details>'
      : ''
  }
  function selected() {
    return db.notes.filter((n, i) => $('src' + i)?.checked)
  }
  function builder(ask) {
    return (
      h(ask ? 'Ask Stoichio' : 'New study session') +
      hint(setup) +
      (ask
        ? area('topic', 'What are you working on?') +
          (remote ? '' : input(
            'pic',
            'Optional question photo',
            '',
            'file',
            'accept="image/jpeg,image/png,image/webp"',
          ))
        : select('kind', 'Activity', [
            'Quiz',
            'Worksheet',
            'Exam',
            'Learn',
            'Cards',
            'Guide',
          ]).replace('<select', '<select onchange="S.mode()"') +
          input(
            'topic',
            'Topic and subtopics',
            '',
            'text',
            'placeholder="e.g. Metallic bonding and conductivity" maxlength="220"',
          ) +
          select('engine', 'Question source', [
            'Offline bank',
            'Stoichio AI',
          ]).replace('<select', '<select onchange="S.mode(true)"') +
          '<div id="options"></div>') +
      '<div class="fields">' +
      select('level', 'Curriculum for AI', levels, db.level) +
      folder() +
      '</div>' +
      sources() +
      actions(
        btn(
          ask ? 'Send question' : 'Start session',
          `start(${ask})`,
          'primary',
        ),
      ) +
      '<div id="example"></div>'
    )
  }
  function mode(keep = false) {
    const k = val('kind'),
      exam = k === 'Exam',
      only = ['Cards', 'Guide'].includes(k)
    if (!keep) $('engine').selectedIndex = only || (k === 'Learn' && (local || remote)) ? 1 : 0
    $('engine').disabled = only
    const ai = val('engine') === 'Stoichio AI'
    $('level').parentElement.hidden = !ai
    $('level').parentElement.style.display = ai ? 'block' : 'none'
    $('options').innerHTML =
      (ai
        ? ''
        : hint(
            'Broad topic match, multiple choice only. The bank stops at the number of distinct prompts available.',
          )) +
      '<div class="fields">' +
      (k === 'Guide'
        ? ''
        : input(
            'count',
            k === 'Learn' ? 'Lesson steps' : 'Number of items',
            k === 'Learn' ? 3 : 5,
            'number',
            'min="1" max="50"',
          )) +
      (ai
        ? select('difficulty', 'Difficulty', [
            'Foundation',
            'Intermediate',
            'Challenge',
            'Progressive',
          ])
        : '') +
      (!only && k !== 'Learn'
        ? (ai ? select('format', 'Format', formats) : '') +
          input(
            'minutes',
            'Minutes (0 for untimed)',
            exam ? 45 : 0,
            'number',
            'min="0" max="240"',
          )
        : '') +
      '</div>' +
      (!only && !exam && k !== 'Learn'
        ? (ai ? check('hints', 'Allow hints', true) : '') +
          check('instant', 'Feedback after each question', k === 'Quiz')
        : '')
    $('example').innerHTML = ai
      ? k==='Worksheet'?hint('Untimed worksheets save as you go. If you stop early, reopen the worksheet in Library and select Resume.') : ''
      : hint(
          'Try viscosity, electrolysis, organic chemistry, bonding or stoichiometry.',
        )
  }
  function context(s) {
    const ns = s.sources
      .map((id) => db.notes.find((n) => n.id === id))
      .filter(Boolean)
    assert(
      ns.length === s.sources.length,
      'A linked note was deleted. Start a new session with the remaining notes.',
    )
    const notes = ns.map((n) => ({
        file: n.name,
        text: n.text || 'See image',
      })),
      images = ns.map((n) => n.image).filter(Boolean)
    assert(
      JSON.stringify(notes).length <= 12000 && images.length <= 2,
      'Select smaller excerpts (12,000 characters combined) and up to two images.',
    )
    return {
      topic: s.topic,
      level: s.level,
      difficulty: s.difficulty,
      format: s.format,
      notes,
      images,
    }
  }
  function add(s) {
    db.sessions.unshift(s)
    save()
    open(0)
  }
  function base(kind, topic) {
    return {
      kind,
      topic,
      folder: db.folder,
      level: db.level,
      date: Date.now(),
      sources: [],
      items: [],
      pos: 0,
    }
  }
  function clean(q) {
    return q.q
      .toLowerCase()
      .replace(/[\d.]+/g, '#')
      .replace(/\s+/g, ' ')
      .trim()
  }
  const explain = {
    viscosity: [
      'Viscosity measures how strongly a fluid resists layers sliding past one another. Think of dragging a spoon through honey and then water.',
      'For a Newtonian fluid, shear stress = dynamic viscosity × shear rate. A viscosity of 2 Pa·s at 3 s⁻¹ gives 6 Pa.',
      'Density measures mass per volume. Two liquids with equal density can pour at different rates.',
    ],
    electrolysis: [
      'An external supply drives a reaction. Electrons travel through wires and mobile ions carry charge in the electrolyte.',
      'At the cathode a cation can accept electrons. Cu²⁺ + 2e⁻ → Cu illustrates reduction.',
      'The names anode and cathode tell you the process. Oxidation always occurs at the anode.',
    ],
    organic: [
      'A functional group often controls a molecule’s reactions. An alkene contains a carbon–carbon double bond.',
      'Ethene adds hydrogen across C=C to form ethane. Each carbon gains one hydrogen.',
      'A molecular formula may represent several structures. Draw the bonds before deciding which family a compound belongs to.',
    ],
    separation: [
      'Pick a physical property that differs between the substances. Filtration separates an insoluble solid from a fluid.',
      'A spot travels 3 cm while the solvent front travels 6 cm. Its Rf is 3 ÷ 6 = 0.50.',
      'Chromatography depends on how strongly each substance interacts with both phases. Rf values depend on conditions.',
    ],
    metal: [
      'A metal has a lattice of positive ion cores. Outer electrons are delocalised across the structure. Their attraction holds the metal together.',
      'In the simple model, a magnesium atom contributes two outer electrons. The Mg²⁺ core and two electrons together are neutral.',
      'When copper bends, layers can move while attraction to the electron cloud persists. In a wire the electrons drift, while the cores remain near lattice sites.',
    ],
  }
  function offlineLesson(s) {
    const k = getTopicKey(s.topic),
      l = LESSONS[k],
      notes = explain[k] || (l ? [l.intro, ...l.notes, l.worked] : null)
    assert(
      notes,
      'Choose Stoichio AI for this topic or try the offline quiz instead.',
    )
    const pool = bank(s.topic)
    s.items.forEach((q, i) => {
      const similar =
        pool.find((x) => x.q !== q.q && !s.items.some((y) => y.q === x.q)) ||
        pool.find((x) => x.q !== q.q)
      q.lesson = notes[i % notes.length]
      q.alternative = q.why + ' ' + notes[(i + 1) % notes.length]
      q.summary = notes[i % notes.length]
      q.next =
        {
          metal: 'Ionic bonding',
          viscosity: 'Intermolecular forces',
          electrolysis: 'Redox',
          organic: 'Isomerism',
          separation: 'Solubility',
          bonds: 'Metallic bonding',
          stoich: 'Limiting reagents',
        }[k] || 'Apply the idea in a calculation'
      if (similar) q.follow = { ...similar }
    })
  }
  function bank(topic) {
    const k = getTopicKey(topic)
    assert(
      k,
      'No offline match. Try a broader chemistry topic or select Stoichio AI.',
    )
    const pool = [
      ...getStudyQuestionPool(k),
      ...(LESSONS[k]?.questions || []).map(([q, a, b, c, d, explanation]) => ({
        q,
        options: [a, b, c, d],
        a: 0,
        explanation,
      })),
    ]
    const seen = new Set()
    return shuffleArray(pool)
      .filter((q) => {
        if (seen.has(clean(q)) || new Set(q.options).size !== 4) return false
        seen.add(clean(q))
        return true
      })
      .map((q) => ({
        q: q.q,
        concept: LESSONS[k]?.title || k,
        answer: q.options[q.a],
        correct: [q.options[q.a]],
        options: shuffleArray([...q.options]),
        why: q.explanation,
        marks: 1,
      }))
  }
  function validate(q, kind, format) {
    const str = (x) => typeof x === 'string' && x.trim()
    assert(str(q?.q) && str(q.answer))
    if (kind === 'Cards') return
    assert(
      str(q.why) &&
        Number.isInteger(q.marks) &&
        q.marks > 0 &&
        q.marks <= 30 &&
        Array.isArray(q.options) &&
        Array.isArray(q.correct),
    )
    if (
      kind === 'Learn' ||
      ['Multiple choice', 'Multiple selection', 'True or false'].includes(
        format,
      )
    )
      assert(q.options.length >= 2)
    if (q.options.length)
      assert(
        q.options.every(str) &&
          new Set(q.options).size === q.options.length &&
          q.correct.length > 0 &&
          q.correct.length < q.options.length &&
          q.correct.every((a) => q.options.includes(a)),
      )
    if (format === 'Multiple selection') assert(q.correct.length > 1)
    if (['Multiple choice','True or false'].includes(format)) assert(q.correct.length===1)
    if (format==='True or false') assert(q.options.length===2)
    if (q.options.length===0) assert(q.correct.length===0)
    if (format === 'Graph analysis') assert(ChemLab.graph(q.graph))
    if (kind === 'Learn') {
      assert(
        str(q.lesson) && str(q.alternative) && str(q.summary) && str(q.next),
      )
      validate(q.follow, 'Quiz', 'Multiple choice')
    }
  }
  async function generate(s,n,checkpoint){
    const items=[],seen=new Set(s.items.map(clean)),goal=s.items.length+n
    let failures=0,repairs=0
    while(items.length<n){
      if(controller.signal.aborted)throw cancelled()
      const count=Math.min(s.kind==='Learn'?2:failures?2:5,n-items.length)
      const offset=s.items.length+items.length
      const label=offset+' of '+goal+' ready · '+(failures?'Retrying missing questions…':'Creating '+(offset+1)+(count>1?'–'+(offset+count):'')+'…')
      statusLine(label)
      let out
      try{
        out=await post('ai',{...context(s),task:s.kind,count,offset,
          avoid:[...s.items,...items].map(q=>q.q.slice(0,150))})
      }catch(e){
        if(e.status!==502||failures>=1)throw e
        out={}
      }
      const before=items.length
      for(const q of Array.isArray(out.items)?out.items:[]){
        try{validate(q,s.kind,s.format)}catch{continue}
        if(seen.has(clean(q)))continue
        seen.add(clean(q))
        items.push(sanitise(q))
        if(items.length-before===count)break
      }
      if(items.length>before)checkpoint?.(items)
      failures=before===items.length?failures+1:0
      if(failures>=2||(items.length-before<count&&++repairs>4))
        throw Error('The AI could not find enough distinct, complete questions. Try a broader topic.')
    }
    return items
  }
  async function buildSheet(s,goal){
    const original=s.items.slice()
    let saved=s
    const keep=items=>{
      if(!db.sessions.includes(saved))db.sessions.unshift(saved)
      saved.items=original.concat(items)
      saved.goal=saved.items.length<goal?goal:0
      save()
    }
    // Work against a snapshot so a checkpoint never shifts the next offset.
    let problem
    try{await generate({...s,items:original},goal-original.length,keep)}
    catch(e){problem=e}
    if(!saved.items.length)throw problem||Error('No questions returned.')
    if(problem&&saved.items.length===original.length)throw problem
    open(db.sessions.indexOf(saved))
    if(problem)notify(problem.message+' Kept '+saved.items.length+' of '+goal+'.')
  }
  function sanitise(q) {
    const {
      q: prompt,
      answer,
      why,
      hint,
      marks,
      rubric,
      concept,
      lesson,
      alternative,
      summary,
      next,
      graph,
      options,
      correct,
    } = q
    return {
      q: prompt,
      answer,
      why,
      hint,
      marks,
      rubric,
      concept,
      lesson,
      alternative,
      summary,
      next,
      graph,
      options,
      correct,
      follow:
        lesson && q.follow ? sanitise({ ...q.follow, lesson: null }) : null,
    }
  }
  async function start(ask) {
    const ns = selected(),
      k = ask ? 'Ask' : val('kind'),
      topic =
        val('topic') ||
        ns.map((n) => n.name).join(', ') ||
        (ask && $('pic')?.files.length ? 'Explain this photograph' : '')
    assert(topic, 'Enter a topic, attach a photo or select notes.')
    db.level = val('level')
    scope()
    const s = base(k, topic.slice(0, 220))
    s.sources = ns.map((n) => (n.id ??= crypto.randomUUID()))
    s.ai = ask || val('engine') === 'Stoichio AI'
    if (ask) {
      s.chat = []
      await converse(s, topic, $('pic')?.files[0])
      add(s)
      return
    }
    const count = $('count') ? +val('count') : 1
    assert(
      Number.isInteger(count) && count >= 1 && count <= 50,
      'Choose 1 to 50 items.',
    )
    s.difficulty = $('difficulty')?.value
    s.format = $('format')?.value
    s.minutes = Number($('minutes')?.value || 0)
    assert(
      Number.isInteger(s.minutes) &&
        s.minutes >= 0 &&
        s.minutes <= 240 &&
        (k !== 'Exam' || s.minutes > 0),
      'Choose up to 240 whole minutes. Exams must be timed.',
    )
    s.instant = k === 'Learn' || $('instant')?.checked
    s.hints = k === 'Learn' || $('hints')?.checked
    if (k === 'Guide') {
      const out = await post('ai', { ...context(s), task: k })
      assert(typeof out.text === 'string' && out.text.trim())
      s.text = out.text
      add(s)
      return
    }
    if (!s.ai) {
      assert(
        !ns.length,
        'Choose Stoichio AI to use your own notes, or deselect them for bank practice.',
      )
      s.items = bank(topic).slice(0, count)
      assert(s.items.length, 'No questions in this bank yet.')
      if (k === 'Learn') offlineLesson(s)
     } else if(k==='Worksheet'&&!s.minutes)return buildSheet(s,count)
    else s.items = await generate(s, count)
    if (k === 'Cards') {
      newDeck(topic, s.items)
      return
    }
    if (s.minutes) s.end = Date.now() + 60000 * s.minutes
    add(s)
  }
  async function converse(s, message, file) {
    assert(
      message && message.length < 4000,
      'Enter a question under 4,000 characters.',
    )
    const ctx = context(s),
      image = file ? await photo(file) : null
    const last = image || s.chat.findLast((x) => x.image)?.image
    if (last) ctx.images.push(last)
    assert(ctx.images.length <= 2, 'Use up to two photos including notes.')
    const history = s.chat
      .slice(-8)
      .map(({ role, text }) => ({ role, text: text.slice(0, 800) }))
    const out = await post('ai', { ...ctx, task: 'Ask', history, message })
    assert(typeof out.text === 'string' && out.text.trim())
    let check = ''
    if (!/hint|don.t tell/i.test(message)) {
      try {
        if (out.formula)
          check +=
            'Molar mass calculator · ' +
            out.formula +
            ' = ' +
            analyze(out.formula).mass.toFixed(3) +
            ' g/mol'
        if (out.equation)
          check += '\nAtom balance · ' + balance(out.equation).balanced
      } catch {
        check += '\nThe calculator could not verify this notation.'
      }
    }
    s.chat.push(
      { role: 'You', text: message, image },
      { role: 'Stoichio · AI', text: out.text, graph: out.graph, check },
    )
  }
  function chat(s) {
    return (
      s.chat
        .map((m) =>
          row(
            '<b>' +
              m.role +
              '</b>' +
              para(m.text) +
              (m.image
                ? `<img src="data:image/jpeg;base64,${m.image}" alt="Question">`
                : '') +
              ChemLab.graph(m.graph) +
              (m.check ? box(para(m.check)) : ' '),
          ),
        )
        .join('') +
      area('reply', 'Follow-up question') +
      (remote ? '' : input(
        'pic',
        'Add a photo',
        '',
        'file',
        'accept="image/jpeg,image/png,image/webp"',
      )) +
      actions(
        btn('Send', 'reply()', 'primary'),
        ...[
          'Hint only',
          'Explain more simply',
          'Show the steps',
          'Go deeper',
          'Give me a practice question',
        ].map((t, i) => btn(t, 'reply(' + i + ')')),
      )
    )
  }
  async function reply(i) {
    const text =
      [
        'Give me a hint only. Do not reveal the answer.',
        'Explain it more simply.',
        'Show a worked solution step by step.',
        'Explain at a more advanced level.',
        'Give me another practice question and wait for my attempt.',
      ][i] || val('reply')
    await converse(active, text, $('pic')?.files[0])
    save()
    render()
    $('reply').scrollIntoView({ block: 'center' })
  }
  function open(i) {
    active = db.sessions[i]
    if (active.end && active.end <= Date.now() && !active.done) finish()
    else render()
  }
  function render() {
    const s = active
    desk.innerHTML =
      h(s.kind === 'Ask' ? 'Ask Stoichio' : s.topic) +
      hint(
        [s.kind, s.ai ? s.level : 'Bank practice', s.difficulty, s.folder]
          .filter(Boolean)
          .join(' · '),
      ) +
      (s.kind === 'Ask'
        ? chat(s)
        : s.text
          ? para(s.text)
          : s.done
            ? report(s)
            : question(s)) +
      actions(btn('Back to library', "go('Library')")) + related(s.topic)
    window.scrollTo(0, 0)
  }
  const qnow = () => active.items[active.pos]
  function printers() {
    return actions(
      btn('Print / save PDF', 'print(false)'),
      btn('Answer booklet', 'print(true)'),
      active.kind === 'Learn' ||
        active.kind === 'Practice' ||
        active.topic === 'Mixed revision'
        ? ''
        : !active.done&&active.goal>active.items.length?btn('Resume · '+active.items.length+' of '+active.goal+' ready','more()','primary'):active.items.length>=50?'':btn('Add questions', 'more()'),
    )
  }
  function promptHTML(q) {
    return para(q.q) + ChemLab.graph(q.graph)
  }
  function solution(q) {
    return (
      '<b>Answer</b>' +
      para(q.answer || q.correct?.join(', ')) +
      para(q.why || '') +
      (q.rubric ? hint(q.rubric) : '') +
      (q.feedback ? box(para('Indicative AI feedback · ' + q.feedback)) : '')
    )
  }
  function question(s) {
    const q = qnow(),
      locked = q.lock,
      learn = s.kind === 'Learn'
    return (
      (s.kind === 'Worksheet' ? printers() : '') +
      `<div class="strip">Question ${s.pos + 1} of ${s.items.length} · ${q.marks} mark${q.marks === 1 ? '' : 's'} <b id="clock"></b><progress value="${s.pos + 1}" max="${s.items.length}"></progress></div>` +
      (q.lesson ? box(para(q.lesson)) : '') +
      row(
        promptHTML(q) +
          (q.options?.length
            ? q.options
                .map(
                  (a, i) =>
                    `<label class="choice"><input type="${q.correct.length > 1 ? 'checkbox' : 'radio'}" name="pick" value="${i}" ${q.draft?.includes(a) ? 'checked' : ''} ${locked ? 'disabled' : ''} onchange="S.draft()"> ${chemHTML(a)}</label>`,
                )
                .join('')
            : area('written', 'Your answer and working', q.draft).replace(
                '<textarea',
                '<textarea oninput="S.draft()" ' + (locked ? 'disabled' : ''),
              )),
      ) +
      actions(
        btn(q.star ? 'Remove bookmark' : 'Bookmark', 'star()'),
        s.hints && q.hint
          ? `<details><summary>Hint</summary>${para(q.hint)}</details>`
          : '',
      ) +
      (locked && s.instant
        ? box(
            result(q) +
              (learn && q.score !== q.marks ? para(q.alternative || '') : '') +
              solution(q),
          )
        : '') +
      actions(
        !s.instant && s.pos ? btn('Previous', 'move(-1)') : '',
        s.instant && !locked
          ? btn('Check answer', 'submit()', 'primary')
          : s.pos + 1 < s.items.length
            ? btn('Next question', 'move(1)', 'primary')
            : btn('Finish', 'finish()', 'primary'),
        !s.instant && s.pos + 1 < s.items.length
          ? btn('Submit early', 'early()')
          : '',
      )
    )
  }
  function draft() {
    const q = qnow()
    if (q.lock) return
    q.draft = $('written')
      ? $('written').value
      : [...desk.querySelectorAll('input[name=pick]:checked')].map(
          (e) => q.options[+e.value],
        )
    save()
  }
  function mark(q) {
    q.lock = true
    if (!q.draft?.length) q.score = 0
    else if (q.options?.length)
      q.score =
        q.correct.length === q.draft.length &&
        q.correct.every((a) => q.draft.includes(a))
          ? q.marks
          : 0
  }
  function submit() {
    const q = qnow()
    assert(q.draft?.length, 'Try an answer first.')
    mark(q)
    if (
      q.score === 0 &&
      q.follow &&
      !active.items.some((x) => x.q === q.follow.q)
    )
      active.items.splice(active.pos + 1, 0, {
        ...q.follow,
        lesson: q.alternative,
      })
    save()
    render()
  }
  function finish() {
    active.items.forEach((q) => {
      if (!q.lock) mark(q)
    })
    active.done = true
    active.end = null
    save()
    render()
  }
  function move(d) {
    active.pos += d
    save()
    render()
  }
  function early() {
    if (confirm('Submit now? Unanswered questions earn zero.')) finish()
  }
  function star(i = active.pos) {
    let q = active.items[i]
    q.star = !q.star
    save()
    const y = scrollY
    render()
    scrollTo(0, y)
  }
  function result(q) {
    return q.score == null
      ? 'Awaiting marking'
      : q.score + '/' + q.marks + ' marks'
  }
  function report(s) {
    const pending = s.items.filter((q) => q.score == null),
      miss = s.items.filter((q) => q.score < q.marks)
    return (
      box(
        '<b>' +
          (pending.length
            ? pending.length + ' written answers need marking'
            : stat(s)) +
          '</b>' +
          hint(
            'Written marks are indicative. Check them against the marking criteria.',
          ) +
          actions(
            pending.length
              ? btn('Request AI marking', 'grade()', 'primary')
              : '',
            miss.length ? btn('Retry missed questions', 'retry()') : '',
          ) +
          (miss.length
            ? para(
                'Review ' +
                  [...new Set(miss.map((q) => q.concept || s.topic))].join(
                    ', ',
                  ),
              )
            : ''),
      ) +
      (s.kind === 'Learn'
        ? s.items
            .filter((q) => q.summary)
            .map((q) => row(para(q.summary) + hint('Next topic · ' + q.next)))
            .join('')
        : '') +
      printers() +
      s.items
        .map((q, i) =>
          row(
            '<h3>' +
              (i + 1) +
              ' · ' +
              result(q) +
              '</h3>' +
              promptHTML(q) +
              hint(
                'Your answer · ' +
                  (q.draft?.length ? String(q.draft) : 'Skipped'),
              ) +
              solution(q) +
              (!q.options?.length && q.draft?.length
                ? actions(
                    input(
                      'mark' + i,
                      'Self-mark',
                      q.score ?? 0,
                      'number',
                      `min="0" max="${q.marks}"`,
                    ),
                    btn('Save mark', `self(${i})`),
                  )
                : '') +
              btn(q.star ? 'Remove bookmark' : 'Bookmark', `star(${i})`),
          ),
        )
        .join('')
    )
  }
  function self(i) {
    const q = active.items[i],
      n = +val('mark' + i)
    assert(
      Number.isInteger(n) && n >= 0 && n <= q.marks,
      'Enter a mark within range.',
    )
    q.score = n
    q.feedback = ''
    save()
    render()
  }
  async function grade() {
    for (const q of active.items.filter((q) => q.score == null)) {
      const r = await post('ai', {
        task: 'Mark',
        level: active.level,
        question: q.q,
        rubric: q.rubric,
        answer: q.answer,
        marks: q.marks,
        response: q.draft,
      })
      assert(
        Number.isInteger(r.score) &&
          r.score >= 0 &&
          r.score <= q.marks &&
          typeof r.text === 'string',
      )
      q.score = r.score
      q.feedback = r.text
      save()
      render()
    }
  }
  function reset(q) {
    const { score, lock, draft, star, feedback, ...rest } = q
    return { ...rest, options: shuffleArray([...(q.options || [])]) }
  }
  function retry(all = false) {
    const items = (
      all
        ? db.sessions.filter(
            (s) => !$('filter')?.selectedIndex || s.folder === val('filter'),
          )
        : [active]
    )
      .flatMap((s) => s.items)
      .filter((q) => q.score < q.marks)
    const unique = [...new Map(items.map((q) => [q.q, reset(q)])).values()]
    assert(unique.length, 'No marked errors yet.')
    const s = all
      ? base('Quiz', 'Mixed revision')
      : {
          ...active,
          kind: 'Quiz',
          pos: 0,
          date: Date.now(),
          end: null,
          done: false,
        }
    add({ ...s, items: unique, instant: true, hints: true })
  }
  async function more() {
    const s = active,
      n = Math.min(5, 50 - s.items.length)
    assert(n > 0, 'This set has reached 50 questions. Create a new session.')
    if(s.ai&&s.kind==='Worksheet'&&!s.done&&!s.minutes)
      return buildSheet(s,s.goal>s.items.length?s.goal:s.items.length+n)
    const more = s.ai
      ? await generate(s, n)
      : bank(s.topic)
          .filter((q) => !s.items.some((x) => clean(x) === clean(q)))
          .slice(0, n)
    assert(more.length, 'You have used all distinct prompts in this bank.')
    if (s.done)
      add({
        ...s,
        kind: 'Worksheet',
        date: Date.now(),
        done: false,
        end: null,
        pos: 0,
        items: more,
      })
    else {
      s.items.push(...more)
      save()
      render()
    }
  }
  // One layout for preview, browser printing and direct PDF downloads.
  function layout(s,answers){
    const pages=[], canvas=document.createElement('canvas'), ctx=canvas.getContext('2d')
    const green='#086548',ink='#152e27',muted='#4c625b',rule='#b9cec3'
    const base='Arial, Helvetica, sans-serif'
    let page,y
    const text=(x,y,t,size=11,bold=false,color=ink,align='start')=>
      `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${bold?700:400}" text-anchor="${align}">${E(t)}</text>`
    const line=(x,y,end=551,color=rule)=>`<path d="M${x} ${y}H${end}" stroke="${color}" stroke-width=".65"/>`
    function wrap(v,w,size,bold){
      ctx.font=(bold?'bold ':'')+size+'px '+base
      const rows=[]
      for(const p of chemistry(v).replace(/[\u0000-\u0009\u000b-\u001f]/g,' ').split('\n')){
        let row=''
        for(const word of p.trim().split(/\s+/)){
          if(!word)continue
          if(row && ctx.measureText(row+' '+word).width>w){rows.push(row);row=''}
          if(ctx.measureText(word).width>w){
            for(const ch of word){
              if(ctx.measureText(row+ch).width>w){rows.push(row);row=''}
              row+=ch
            }
          }else row+=(row?' ':'')+word
        }
        if(row)rows.push(row)
      }
      return rows
    }
    const type=answers?'ANSWER BOOKLET':s.kind==='Exam'?'PRACTICE EXAM':'WORKSHEET'
    const title=wrap(s.topic,502,20,true)
    function start(){
      page=[text(44,44,'Stoichio',17,true,green),text(551,43,type,9,true,green,'end'),line(44,56,551,green)]
      pages.push(page)
      y=78
      if(pages.length===1){
        for(const t of title){page.push(text(44,y+7,t,20,true));y+=24}
        const meta=[s.ai?s.level:'Chemistry',s.difficulty,s.items.length+' questions',total(s)+' marks',s.minutes?s.minutes+' min':''].filter(Boolean).join('   /   ')
        page.push(text(44,y+5,meta,10,false,muted)); y+=22
        if(!answers){
          page.push(text(44,y+11,'Name',10),line(78,y+13,363),text(395,y+11,'Date',10),line(424,y+13))
          y+=27
        }
      }else{
        page.push(text(44,73,wrap(s.topic,491,10,true)[0]||'',10,true,muted))
        y=90
      }
    }
    start()
    for(let i=0;i<s.items.length;i++){
      const q=s.items[i],parts=[]
      const space=h=>parts.push({h,draw:()=>''})
      function paragraph(t,size=11,bold=false,color=ink,x=74){
        for(const row of wrap(t,547-x,size,bold))
          parts.push({h:size+5,draw:p=>text(x,p+size,row,size,bold,color)})
      }
      paragraph(q.q,11.5)
      const graph=ChemLab.graph(q.graph)
      if(graph)parts.push({h:169,draw:p=>'<g transform="translate(156 '+p+') scale(.55)">'+graph.replace('<svg width="540"','<svg width="540" height="300"')+'</g>'})
      if(answers){
        space(6)
        const correct=q.options?.length?q.options.flatMap((v,j)=>q.correct?.includes(v)?[String.fromCharCode(65+j)]:[]).join(', '):''
        paragraph((correct?'Answer '+correct+'   ·   ':'Answer   ·   ')+(q.answer||q.correct?.join(', ')||''),11,true,green)
        if(q.why&&q.why!==q.answer){space(4);paragraph(q.why)}
        if(q.rubric){space(5);paragraph('Marking guide   ·   '+q.rubric,10,false,muted)}
      }else if(q.options?.length){
        for(const [j,a] of q.options.entries()){
          space(4)
          const from=parts.length
          paragraph(a,11,false,ink,99)
          if(parts[from]){
            const draw=parts[from].draw
            parts[from].draw=p=>text(77,p+11,String.fromCharCode(65+j),10,true,green)+draw(p)
          }
        }
      }else{
        for(let n=0;n<Math.min(12,Math.max(3,q.marks+2));n++)
          parts.push({h:24,draw:p=>line(74,p+22)})
      }
      const height=parts.reduce((a,b)=>a+b.h,0)+39
      if(y+height>785 && (height<=695||y>545))start()
      function heading(more){
        page.push(line(44,y),text(44,y+19,'Q'+(i+1)+(more?'   /   continued':''),10,true,green),
          text(551,y+19,q.marks+(q.marks===1?' mark':' marks'),9.5,true,muted,'end'))
        y+=27
      }
      heading(false)
      for(const part of parts){
        if(y+part.h>785){start();heading(true)}
        page.push(part.draw(y));y+=part.h
      }
      y+=12
    }
    return pages.map((items,i)=>
      `<svg xmlns="http://www.w3.org/2000/svg" class="sheet" viewBox="0 0 595 842" width="595" height="842" font-family="${base}" role="img" aria-label="Page ${i+1}"><rect width="595" height="842" fill="white"/>${items.join('')}${line(44,796)}${text(44,814,answers?'Stoichio    /    Worked answers':'Stoichio    /    Chemistry',9,false,muted)}${text(551,814,(i+1)+'   /   '+pages.length,9,true,muted,'end')}</svg>`)
  }

  // Encode a page at a time so downloads do not require a PDF service.
  async function pdfBlob(sheets,progress){
    const chunks=[], offsets=[0], encoder=new TextEncoder()
    let bytes=0
    const write=v=>{const a=typeof v==='string'?encoder.encode(v):v;chunks.push(a);bytes+=a.length}
    function obj(n,body){offsets[n]=bytes;write(n+' 0 obj\n'+body+'\nendobj\n')}
    write('%PDF-1.4\n%âãÏÓ\n')
    obj(1,'<< /Type /Catalog /Pages 2 0 R >>')
    obj(2,'<< /Type /Pages /Count '+sheets.length+' /Kids ['+sheets.map((_,i)=>(3+3*i)+' 0 R').join(' ')+'] >>')
    const c=document.createElement('canvas')
    c.width=1785;c.height=2526
    const ctx=c.getContext('2d',{alpha:false})
    for(const [i,svg] of sheets.entries()){
      progress(i+1)
      const img=new Image(), url=URL.createObjectURL(new Blob([svg.replace('width="595" height="842"','width="1785" height="2526"')],{type:'image/svg+xml;charset=utf-8'}))
      try{
        img.src=url;await img.decode()
        ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height)
        ctx.drawImage(img,0,0,c.width,c.height)
      }finally{URL.revokeObjectURL(url)}
      const jpg=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.94))
      if(!jpg||jpg.type!=='image/jpeg')throw Error()
      const n=3+i*3
      obj(n,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im ${n+2} 0 R >> >> /Contents ${n+1} 0 R >>`)
      const ops='q 595 0 0 842 0 0 cm /Im Do Q'
      obj(n+1,'<< /Length '+ops.length+' >>\nstream\n'+ops+'\nendstream')
      offsets[n+2]=bytes
      write((n+2)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width 1785 /Height 2526 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.size+' >>\nstream\n')
      write(new Uint8Array(await jpg.arrayBuffer()));write('\nendstream\nendobj\n')
    }
    c.width=c.height=1
    const xref=bytes
    write('xref\n0 '+offsets.length+'\n0000000000 65535 f \n')
    for(const offset of offsets.slice(1))write(String(offset).padStart(10,'0')+' 00000 n \n')
    write('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n')
    return new Blob(chunks,{type:'application/pdf'})
  }
  function print(answers){
    if($('sheet-view'))return
    const s=active, back=document.activeElement, title=document.title
    const sheets=layout(s,answers)
    const name='Stoichio - '+chemistry(s.topic).replace(/[\\/:*?"<>|]/g,' ').slice(0,65)+(answers?' - Answers':' - Worksheet')
    const view=document.createElement('div')
    view.id='sheet-view';view.setAttribute('role','dialog');view.setAttribute('aria-modal','true')
    view.setAttribute('aria-label','Print preview')
    view.innerHTML='<div class="bar"><div class="tools"><strong>'+(answers?'Answer booklet':'Question paper')+' · '+sheets.length+' page'+(sheets.length===1?'':'s')+'</strong><button id="save-sheet">Download PDF</button><button class="plain" id="print-sheet">Print</button><button class="plain" id="close-sheet">Close</button><small role="status">A4 preview · For selectable text, choose Print → Save as PDF.</small></div></div>'+sheets.join('')
    const outside=[...document.body.children].filter(e=>['MAIN','HEADER','FOOTER'].includes(e.tagName))
    outside.forEach(e=>e.inert=true)
    document.title=name
    document.body.classList.add('paper-open')
    document.body.append(view)
    function close(){
      document.removeEventListener('keydown',escape)
      document.title=title;view.remove();document.body.classList.remove('paper-open')
      outside.forEach(e=>e.inert=false)
      back?.focus({preventScroll:true})
    }
    function escape(e){if(e.key==='Escape')close()}
    document.addEventListener('keydown',escape)
    $('print-sheet').onclick=()=>window.print()
    $('close-sheet').onclick=close
    const saveButton=$('save-sheet'),info=view.querySelector('small')
    saveButton.onclick=async()=>{
      saveButton.disabled=true
      try{
        const blob=await pdfBlob(sheets,i=>{
          if(!view.isConnected)throw Error()
          info.textContent='Preparing page '+i+' of '+sheets.length+'…'
        })
        if(!view.isConnected)return
        const link=document.createElement('a'),url=URL.createObjectURL(blob)
        link.href=url;link.download=name+'.pdf';view.append(link);link.click();link.remove()
        setTimeout(()=>URL.revokeObjectURL(url),60000)
        info.textContent='Download requested. If it did not start, choose Print → Save as PDF.'
      }catch{info.textContent='Download unavailable in this browser. Choose Print → Save as PDF.'}
      finally{saveButton.disabled=false}
    }
    saveButton.focus()
  }
  setInterval(() => {
    if (!active?.end || active.done) return
    const seconds = Math.ceil((active.end - Date.now()) / 1000)
    if (seconds <= 0) {
      finish()
      notify('Time is up. Your answers were submitted.')
    } else if ($('clock'))
      $('clock').textContent =
        ' · ' +
        Math.floor(seconds / 60) +
        ':' +
        String(seconds % 60).padStart(2, '0')
  }, 500)
  window.recordPractice = (k, a, value) => {
    let s = base('Practice', LESSONS[k].title)
    s.items = [
      {
        q: a[0],
        answer: a[1],
        options: a.slice(1, 5),
        correct: [a[1]],
        why: a[5],
        draft: [value],
        marks: 1,
        score: +(value === a[1]),
        lock: true,
      },
    ]
    s.done = true
    s.difficulty = a[6]
    db.sessions.unshift(s)
    save()
  }
  const due = (c) => !c.due || c.due <= Date.now()
  function cards() {
    return (
      h('Flashcards') +
      hint(
        'Recall the answer before flipping. Your ratings determine when each card returns.',
      ) +
      db.decks
        .map((d, i) =>
          row(
            '<b>' +
              E(d.name) +
              '</b> · ' +
              E(d.folder) +
              hint(
                d.cards.filter(due).length +
                  ' due · ' +
                  d.cards.length +
                  ' cards · ' +
                  d.cards.reduce((a, c) => a + (c.reviews || 0), 0) +
                  ' reviews',
              ) +
              actions(
                btn('Open deck', `choose(${i})`),
                btn('Delete', `remove('decks',${i})`),
              ),
          ),
        )
        .join('') +
      '<h2>Make a deck</h2>' +
      folder() +
      input('deck', 'Deck name') +
      sources() +
      hint(
        'Optional import from text notes. Use one term = definition per line.',
      ) +
      actions(
        btn('Create deck', 'make()', 'primary'),
        btn('Generate with AI', 'aiCards()'),
      )
    )
  }
  function newDeck(name, items) {
    studio('Cards')
    deck = {
      name,
      folder: db.folder,
      cards: items.map((c) => ({ q: c.q, answer: c.answer })),
    }
    db.decks.unshift(deck)
    save()
    page = 'Cards'
    choose(0)
  }
  function make() {
    const list = selected()
      .flatMap((n) => (n.text || '').split('\n'))
      .map((l) => l.match(/^(.+?)\s+=\s+(.+)$/))
      .filter(Boolean)
      .map((m) => ({ q: m[1], answer: m[2] }))
    assert(val('deck'), 'Name the deck first.')
    scope()
    newDeck(val('deck'), list)
  }
  function choose(i) {
    deck = db.decks[i]
    editing = -1
    queue = []
    flip = false
    showDeck()
  }
  function showDeck() {
    const c = queue[0],
      d = deck.cards[editing]
    desk.innerHTML =
      h(deck.name) +
      (c
        ? hint(queue.length + ' left · ' + (flip ? 'Answer' : 'Question')) +
          btn(flip ? c.answer : c.q, 'turn()', 'flip') +
          (flip
            ? actions(
                ...['Again', 'Hard', 'Good', 'Easy'].map((t, i) =>
                  btn(t, `rate(${i})`),
                ),
              )
            : hint('Select the card to reveal the answer.')) +
          btn('End review', 'review(-1)')
        : actions(
            btn('Review due', 'review(0)', 'primary'),
            btn('Shuffle all', 'review(1)'),
            btn('Difficult cards', 'review(2)'),
          ) +
          area('front', 'Front', d?.q) +
          area('back', 'Back', d?.answer) +
          btn(d ? 'Save changes' : 'Add card', 'addCard()', 'primary') +
          deck.cards
            .map((c, i) =>
              row(
                para(c.q) +
                  hint(
                    c.due
                      ? 'Due ' +
                          new Date(c.due).toLocaleString() +
                          ' · ' +
                          c.reviews +
                          ' reviews'
                      : 'New',
                  ) +
                  actions(
                    btn('Edit', `edit(${i})`),
                    btn('Delete', `drop(${i})`),
                  ),
              ),
            )
            .join('')) +
      actions(btn('All decks', "go('Cards')"))
  }
  function addCard() {
    assert(val('front') && val('back'), 'Fill in both sides.')
    deck.cards[editing < 0 ? deck.cards.length : editing] = {
      q: val('front'),
      answer: val('back'),
    }
    editing = -1
    save()
    showDeck()
  }
  function review(i) {
    queue =
      i < 0
        ? []
        : deck.cards.filter((c) => (i === 0 ? due(c) : i === 1 || c.last < 2))
    if (i === 1) shuffleArray(queue)
    flip = false
    showDeck()
    if (!queue.length && i >= 0) notify('No cards in this group yet.')
  }
  function rate(i) {
    const c = queue.shift()
    c.reviews = (c.reviews || 0) + 1
    c.last = i
    c.ease = Math.max(1.3, (c.ease || 2.5) + [-0.2, -0.15, 0, 0.15][i])
    c.days =
      i === 0
        ? 0
        : i === 1
          ? Math.max(1, Math.round((c.days || 0) * 1.2))
          : c.days
            ? Math.ceil(c.days * c.ease * (i === 3 ? 1.3 : 1))
            : i === 3
              ? 4
              : 1
    c.due = Date.now() + (c.days * 86400000 || 600000)
    flip = false
    save()
    showDeck()
  }
  async function run(fn,source){
    if(busy)return
    let locked=[]
    try{
      notify('')
      busy=true
      controller=new AbortController()
      waiting=document.createElement('div')
      waiting.id='study-wait'
      waiting.innerHTML='<div class="permission" hidden></div><div class="status"><output aria-live="polite">Working…</output><button type="button" class="cancel-task">Cancel</button></div><div class="verify"></div>'
      waiting.querySelector('.cancel-task').onclick=()=>controller.abort()
      const target=source?.closest('.actions')||source
      if(target&&desk.contains(target))target.after(waiting)
      else desk.append(waiting)
      const result=fn()
      if(result instanceof Promise){
        locked=[...document.querySelectorAll('main button,header button,main input,main textarea,main select,header .brand')].filter(e=>!e.inert&&!waiting.contains(e))
        locked.forEach(e=>e.inert=true)
        if(!waiting.isConnected)desk.append(waiting)
        if(!remote||(!waiting.querySelector('.permission').hidden))waiting.querySelector('.cancel-task').hidden=true
        await result
      }
    }catch(e){
      notify(e.name==='AbortError'?'Request cancelled.':e.message||'Please try again.')
    }finally{
      locked.forEach(e=>e.inert=false)
      waiting?.remove()
      waiting=null
      controller=null
      busy=false
    }
  }
  const experiments=[
    ['Atoms','Build an Atom','atomic structure protons neutrons electrons ions charge mass number','Change only the number of electrons. What happens to the charge?'],
    ['Atoms','Isotopes and Atomic Mass','atomic structure relative mass abundance isotopes','Change the isotope mix. Can you predict the new average mass?'],
    ['Bonding','Molecule Shapes','chemical bonding vsepr geometry lone pairs bond angles','Replace a bond with a lone pair. How does the shape change?'],
    ['Bonding','Molecule Polarity','chemical bonding electronegativity polar covalent dipoles','Make two polar bonds cancel each other out. What shape works?'],
    ['Bonding','Build a Molecule','molecular formula covalent bonding compounds atoms','Build two different molecules from the same elements. Compare their formulas.'],
    ['Bonding','Atomic Interactions','energetics energy potential intermolecular forces attraction','Find the separation where the potential energy is lowest.'],
    ['Reactions','Reactants, Products and Leftovers','stoichiometry moles limiting reagents reactant excess yields ratios','Make water using five hydrogen molecules and two oxygen molecules. Which reactant is left over?','reactants-products-and-leftovers'],
    ['Reactions','Balancing Chemical Equations','balance reactions stoichiometry conservation coefficients','Balance the equation by matching the number of atoms on each side.'],
    ['Solutions','Molarity','molar concentration moles solution mol dm dilution','Keep the amount of solute fixed. What happens if you double the volume?'],
    ['Solutions','Concentration','solutions dilution saturated solubility evaporation','Evaporate some water. When does solid solute appear?'],
    ['Acids and bases','pH Scale','acid bases alkali neutral ph acidity hydronium hydroxide','Dilute an acid with water. Which way does the pH move?'],
    ['Acids and bases','Acid-Base Solutions','acid base alkali ph strength ionisation conductivity','Compare a strong and a weak acid at equal concentration.'],
    ['Particles','States of Matter','particles solids liquids gases melting boiling phase changes heat','Heat the particles. How do their spacing and motion change?'],
    ['Particles','Gas Properties','pressure gases volume temperature gas laws kinetic theory','Keep the volume fixed and heat the gas. Track the pressure.'],
    ['Particles','Diffusion','particles gases diffusion kinetic theory temperature','Compare mixing at two temperatures. What changes?']
  ]
  function simLink([group,name,terms,task,slug]){
    const id=slug||name.toLowerCase().replaceAll(' ','-')
    return '<a target="_blank" rel="noopener noreferrer" href="https://phet.colorado.edu/sims/html/'+id+'/latest/'+id+'_en.html" style="color:#00654e;text-decoration:underline;font-weight:650">'+E(name)+' ↗</a>'
  }
  function related(topic){
    const words=String(topic).toLowerCase().match(/[a-z]+/g)||[]
    const hits=experiments.map(x=>[x,words.filter(w=>(w.length>3||w==='ph')&&(' '+x[2]+' '+x[1].toLowerCase()+' ').includes(' '+w+' ')).length])
      .filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).slice(0,2)
    return hits.length?'<aside class="bond-lab"><h3>Explore with PhET</h3>'+hits.map(([x])=>'<p>'+simLink(x)+' · '+E(x[3])+'</p>').join('')+'<small>University of Colorado Boulder · Opens in a new tab</small></aside>':''
  }
  function labs(){
    return h('Chemistry labs')+hint('Choose a simulation from PhET Interactive Simulations, University of Colorado Boulder. Each lab opens in a new tab.')+
      '<div class="fields">'+input('sim-filter','Find a lab','','search','placeholder="Try limiting reagents or pH" oninput="S.filterLabs()"')+
      select('sim-group','Topic',['All topics',...new Set(experiments.map(x=>x[0]))]).replace('<select','<select onchange="S.filterLabs()"')+'</div><p id="sim-total" aria-live="polite"></p><div id="sim-results" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:16px"></div>'
  }
  function filterLabs(){
    const group=val('sim-group'),words=val('sim-filter').toLowerCase().split(/\s+/)
    const hits=experiments.filter(x=>(group==='All topics'||x[0]===group)&&words.every(w=>x.join(' ').toLowerCase().includes(w)))
    $('sim-total').textContent=hits.length?hits.length+' simulation'+(hits.length===1?'':'s'):'No matches. Try a shorter search or choose All topics.'
    $('sim-results').innerHTML=hits.map(x=>'<article class="wash"><small>'+E(x[0])+'</small><h3>'+simLink(x)+'</h3><p>'+E(x[3])+'</p></article>').join('')
  }
  const lessonArea=$('lesson-content')
  if(lessonArea){
    const attach=()=>{
      const article=lessonArea.querySelector('.lesson')
      if(article&&!article.querySelector('.sim-links')){
        const links=related(article.querySelector('h2')?.textContent)
        if(links)article.insertAdjacentHTML('beforeend','<div class="sim-links">'+links+'</div>')
      }
    }
    new MutationObserver(attach).observe(lessonArea,{childList:true})
    attach()
  }

  window.S = {
    filterLabs,
    run,
    go: studio,
    filter: (f) => (desk.innerHTML = library(f)),
    jump: (t, i) => {
      studio(t === 'deck' ? 'Cards' : 'Notes')
      if (t === 'deck') choose(i)
      else {
        $('note' + i).open = true
        $('note' + i).scrollIntoView({ block: 'center' })
      }
    },
    fromNote: (i) => {
      db.folder = db.notes[i].folder
      studio('Create')
      $('src' + i).checked = true
      $('engine').selectedIndex = 1
      mode(true)
    },
    mode,
    note,
    editNote,
    upload,
    start,
    reply,
    open,
    remove,
    submit,
    finish,
    early,
    draft,
    move,
    star,
    grade,
    self,
    more,
    retry,
    retryAll: () => retry(true),
    print,
    login,
    exit,
    make,
    choose,
    review,
    addCard,
    turn: () => {
      flip = !flip
      showDeck()
    },
    rate,
    edit: (i) => {
      editing = i
      showDeck()
      $('front').focus()
    },
    drop: (i) => {
      if (confirm('Remove card?')) {
        deck.cards.splice(i, 1)
        editing = -1
        save()
        showDeck()
      }
    },
    aiCards: () => {
      studio('Create')
      $('kind').value = 'Cards'
      mode()
    },
  }
  showView('home')
})()
