/* TutorBook classroom: HD video lessons and staff meetings in the browser.
   Live mode uses Daily (daily-js call object). Demo mode connects browser tabs on this computer with WebRTC so it can be tested
   without keys. Everything else (activities, hands, waiting room, breakouts, captions, whiteboard) runs on the same message layer. */
(function () {
  'use strict';
  const { $, $$, esc, icon, toast, modal, route, go, field, formData, fmtDate, fmtTime, uid, avatar, empty, download } = TB;
  const B = window.BRAND, L = Logic;
  const DAILY_JS = 'https://cdn.jsdelivr.net/npm/@daily-co/daily-js@0.94.0/dist/daily.js';
  const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation@0.1.1675465747/';
  const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  const isPhone = () => matchMedia('(max-width: 700px)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
  const short = (n) => String(n).replace(' (sample)', '');

  /* ============ Transports ============ */
  function demoTransport(room, me, ev) {
    const bc = new BroadcastChannel('tb-room-' + room); const peers = {};
    let local = null;
    const post = (m) => bc.postMessage(Object.assign({ from: me.id }, m));
    function pc(id) {
      if (peers[id]) return peers[id];
      const p = new RTCPeerConnection({ iceServers: [] }); peers[id] = p;
      if (local) local.getTracks().forEach((t) => p.addTrack(t, local));
      p.onicecandidate = (e) => e.candidate && post({ k: 'ice', to: id, c: e.candidate.toJSON() });
      p.ontrack = (e) => ev.track(id, e.streams[0] || new MediaStream([e.track]));
      p.onconnectionstatechange = () => { if (['failed', 'closed'].includes(p.connectionState)) ev.leave(id); };
      return p;
    }
    async function offer(id) { const p = pc(id); const o = await p.createOffer(); await p.setLocalDescription(o); post({ k: 'sdp', to: id, d: p.localDescription.toJSON() }); }
    bc.onmessage = async (e) => {
      const m = e.data; if (!m || m.from === me.id || (m.to && m.to !== me.id)) return;
      if (m.k === 'hello' || m.k === 'ack') { const fresh = !peers[m.from]; ev.peer(m.from, m.info); if (m.k === 'hello') post({ k: 'ack', to: m.from, info: me.info }); if (fresh && me.id < m.from) offer(m.from); }
      if (m.k === 'sdp') { const p = pc(m.from); await p.setRemoteDescription(m.d); if (m.d.type === 'offer') { const a = await p.createAnswer(); await p.setLocalDescription(a); post({ k: 'sdp', to: m.from, d: p.localDescription.toJSON() }); } }
      if (m.k === 'ice') { try { await pc(m.from).addIceCandidate(m.c); } catch (er) {} }
      if (m.k === 'app') ev.msg(m.from, m.data);
      if (m.k === 'bye') { peers[m.from] && peers[m.from].close(); delete peers[m.from]; ev.leave(m.from); }
    };
    addEventListener('pagehide', () => post({ k: 'bye' }));
    return {
      kind: 'demo',
      async join(stream) { local = stream; post({ k: 'hello', info: me.info }); },
      send(data, to) { post({ k: 'app', to, data }); },
      async replaceVideo(track) { Object.values(peers).forEach((p) => { const s = p.getSenders().find((x) => x.track && x.track.kind === 'video'); s && s.replaceTrack(track); }); },
      setLocal() {},
      leave() { post({ k: 'bye' }); Object.values(peers).forEach((p) => p.close()); bc.close(); },
      muteOther() {},
    };
  }
  async function dailyTransport(info, me, ev) {
    await window.loadScript(DAILY_JS);
    const call = window.Daily.createCallObject({ subscribeToTracksAutomatically: true, dailyConfig: { useDevicePreferenceCookies: true } });
    const streams = {};
    const sync = (p) => {
      if (p.local) return; const id = p.session_id;
      ev.peer(id, Object.assign({ name: p.user_name }, (p.userData || {})));
      const tr = [p.tracks.video, p.tracks.audio, p.tracks.screenVideo].filter((t) => t && t.persistentTrack && t.state === 'playable').map((t) => t.persistentTrack);
      const key = tr.map((t) => t.id).join(); if (streams[id] !== key) { streams[id] = key; ev.track(id, new MediaStream(tr)); }
    };
    call.on('participant-joined', (e) => sync(e.participant)).on('participant-updated', (e) => sync(e.participant)).on('participant-left', (e) => ev.leave(e.participant.session_id))
      .on('app-message', (e) => ev.msg(e.fromId, e.data)).on('network-quality-change', (e) => ev.net && ev.net(e.threshold))
      .on('recording-started', () => ev.rec && ev.rec(true)).on('recording-stopped', () => ev.rec && ev.rec(false))
      .on('transcription-message', (e) => ev.msg(e.participantId, { t: 'cap', text: e.text, final: true }))
      .on('error', (e) => toast('Video error: ' + (e.errorMsg || 'unknown'), 'err'));
    return {
      kind: 'daily', call,
      async join(stream) {
        await call.join({ url: info.url, token: info.token, userName: me.info.name, userData: me.info, videoSource: stream.getVideoTracks()[0] || false, audioSource: stream.getAudioTracks()[0] || false });
        me.id = call.participants().local.session_id;
        if (info.big) call.updateReceiveSettings({ '*': { video: { layer: 0 } } }).catch(() => {});
        Object.values(call.participants()).forEach(sync);
      },
      send(data, to) { call.sendAppMessage(data, to || '*'); },
      async replaceVideo(track) { await call.setInputDevicesAsync({ videoSource: track }); },
      setLocal(kind, on) { kind === 'audio' ? call.setLocalAudio(on) : call.setLocalVideo(on); },
      leave() { call.leave().then(() => call.destroy()); },
      muteOther(id, what) { call.updateParticipant(id, what === 'audio' ? { setAudio: false } : { setVideo: false }); },
      layer(id, l) { call.updateReceiveSettings({ [id]: { video: { layer: l } } }).catch(() => {}); },
      async effect(kind, src) { const v = kind === 'blur' ? { processor: { type: 'background-blur', config: { strength: .6 } } } : kind === 'image' ? { processor: { type: 'background-image', config: { source: src } } } : { processor: { type: 'none' } }; await call.updateInputSettings({ video: v }); },
      async noise(on) { await call.updateInputSettings({ audio: { processor: { type: on ? 'noise-cancellation' : 'none' } } }); },
      startRecording() { call.startRecording(); }, stopRecording() { call.stopRecording(); },
      startTranscription() { try { call.startTranscription(); } catch (e) {} },
    };
  }

  /* ============ Local background effects (demo mode and fallback) ============ */
  function brandBackgrounds() {
    const mk = (fn) => { const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d'); fn(x); return c.toDataURL('image/jpeg', .85); };
    return [
      ['TutorBook purple', mk((x) => { x.fillStyle = '#6A03B4'; x.fillRect(0, 0, 1280, 720); x.strokeStyle = 'rgba(255,255,255,.14)'; x.lineWidth = 10; x.beginPath(); x.arc(1040, 360, 300, 0, 7); x.stroke(); for (let i = -2; i <= 2; i++) { x.beginPath(); x.ellipse(1040, 360, Math.abs(i) * 70 + 20, 300, 0, 0, 7); x.stroke(); x.beginPath(); x.moveTo(740, 360 + i * 110); x.lineTo(1340, 360 + i * 110); x.stroke(); } x.fillStyle = '#F2C14E'; x.font = '700 64px Fraunces, Georgia'; x.fillText('TutorBook', 70, 640); })],
      ['Exercise book', mk((x) => { x.fillStyle = '#FBF8F3'; x.fillRect(0, 0, 1280, 720); x.strokeStyle = '#C9DDF2'; x.lineWidth = 2; for (let y = 60; y < 720; y += 40) { x.beginPath(); x.moveTo(0, y); x.lineTo(1280, y); x.stroke(); } x.strokeStyle = '#F5217F'; x.beginPath(); x.moveTo(120, 0); x.lineTo(120, 720); x.stroke(); })],
      ['Sunflower', mk((x) => { x.fillStyle = '#F2C14E'; x.fillRect(0, 0, 1280, 720); x.fillStyle = '#6A03B4'; x.font = '700 48px "Bricolage Grotesque", sans-serif'; x.fillText('TutorBook', 70, 650); })],
      ['Centre', 'assets/img/photos/centre-classroom.webp'],
    ];
  }
  async function effectTrack(srcTrack, mode, bgSrc) {
    await window.loadScript(MP + 'selfie_segmentation.js');
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.srcObject = new MediaStream([srcTrack]); await v.play();
    const s = srcTrack.getSettings(); const w = s.width || 640, h = s.height || 480;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    let bg = null; if (mode === 'image') { bg = new Image(); bg.src = bgSrc; await new Promise((r) => { bg.onload = r; bg.onerror = r; }); }
    const seg = new window.SelfieSegmentation({ locateFile: (f) => MP + f }); seg.setOptions({ modelSelection: 1 });
    let alive = true, frames = 0, t0 = performance.now();
    seg.onResults((r) => {
      x.save(); x.clearRect(0, 0, w, h); x.drawImage(r.segmentationMask, 0, 0, w, h); x.globalCompositeOperation = 'source-in'; x.drawImage(r.image, 0, 0, w, h);
      x.globalCompositeOperation = 'destination-over';
      if (mode === 'blur') { x.filter = 'blur(14px)'; x.drawImage(r.image, 0, 0, w, h); x.filter = 'none'; } else if (bg && bg.naturalWidth) { const sc = Math.max(w / bg.naturalWidth, h / bg.naturalHeight); x.drawImage(bg, (w - bg.naturalWidth * sc) / 2, (h - bg.naturalHeight * sc) / 2, bg.naturalWidth * sc, bg.naturalHeight * sc); }
      x.restore(); frames++;
    });
    const loop = async () => { if (!alive) return; try { await seg.send({ image: v }); } catch (e) {} setTimeout(loop, isPhone() ? 66 : 40); };
    loop();
    const out = c.captureStream(isPhone() ? 15 : 24).getVideoTracks()[0];
    out._stop = () => { alive = false; seg.close(); };
    out._fps = () => frames / ((performance.now() - t0) / 1000);
    return out;
  }

  /* ============ Room ============ */
  function openRoom({ kind, id }) {
    const u = DB.me();
    const el = document.createElement('div');
    if (!u) { setTimeout(() => go('/login?next=' + encodeURIComponent(location.hash.slice(1)), { replace: true })); return el; }
    const lesson = kind === 'lesson' ? DB.get('lessons', id) : null;
    const meeting = kind === 'meet' ? DB.get('meetings', id) : null;
    const rec = lesson || meeting;
    if (!rec) { el.innerHTML = `<div class="prejoin"><div style="text-align:center">${empty('That lesson could not be found.', 'video')}<a class="btn" href="#/">Back</a></div></div>`; return el; }
    const host = App.isStaff(u);
    const allowed = host || (lesson && (lesson.studentIds.includes(u.studentId) || L.childrenOf(u.familyId).some((k) => lesson.studentIds.includes(k.id))));
    if (!allowed) { el.innerHTML = `<div class="prejoin"><div style="text-align:center">${empty('This lesson is not on your timetable.', 'lock')}<a class="btn" href="#/portal">Back</a></div></div>`; return el; }
    const title = lesson ? L.lessonTitle(lesson) : meeting.title;
    const prog = lesson && DB.get('programmes', lesson.programmeId);
    const subject = prog ? (prog.subject === 'Any' ? 'Maths' : prog.subject) : 'Staff';
    const group = lesson && DB.get('groups', lesson.groupId);
    const preset = (group && group.presetTools) || (DB.where('presets', (p) => p.scope === 'subject' && p.key === subject)[0] || {}).tools || Staff.TOOLS.map((t) => t[0]);
    const me = { id: uid('p'), info: { name: u.role === 'parent' ? u.name + ' (parent)' : short(u.name), role: host ? 'host' : u.role, userId: u.id, studentId: u.studentId || null } };
    const S = { peers: {}, mic: true, cam: true, hand: false, flag: null, mirror: true, hideSelf: false, effect: 'none', bgSrc: null, noise: true, spotlight: null, pin: null, board: false, drawer: null, act: null, answers: {}, chat: [], captions: false, transcript: [], rec: false, recorder: null, lobby: host ? [] : null, admitted: host, locked: false, waitingOn: !!(group && !group.oneToOne), groups: null, myGroup: null, joinedAt: {}, timer: null, tools: preset.slice(), notes: rec.notes || '' };
    let T = null, local = null, rawVideo = null, fx = null, wb = null, recog = null;

    /* ---------- Pre-join ---------- */
    el.innerHTML = `<div class="prejoin"><div class="prejoin-card"><div><div class="preview"><video autoplay playsinline muted></video><div class="ctl"><button class="rb" data-pj="mic"><span>${icon('mic')}</span></button><button class="rb" data-pj="cam"><span>${icon('video')}</span></button></div></div><div class="meter-mic" style="margin-top:10px" aria-hidden="true"><i></i></div><p class="small" style="opacity:.75;margin:6px 0 0" id="pjMsg">Checking your camera and microphone…</p></div>
      <div><p class="small" style="opacity:.7;margin:0">${lesson ? fmtDate(lesson.start, { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + fmtTime(lesson.start) : 'Staff meeting'}</p><h1 style="font-size:clamp(26px,3.4vw,38px);margin:.2em 0 .5em;color:#fff">${esc(title)}</h1>
      <div class="field" style="margin-bottom:10px"><label for="pjCam">Camera</label><select id="pjCam"></select></div><div class="field" style="margin-bottom:10px"><label for="pjMic">Microphone</label><select id="pjMic"></select></div>
      <div class="field"><label>Background</label><div class="bg-opts">${[['none', 'None', ''], ['blur', 'Blur', '']].map(([k, l]) => `<button type="button" data-bg="${k}" aria-pressed="${k === 'none'}" style="background:#2B1048">${l}</button>`).join('')}${brandBackgrounds().map(([l, src], i) => `<button type="button" data-bg="image" data-src="${src}" style="background-image:url('${src}')" aria-label="${l}" aria-pressed="false"></button>`).join('')}<label style="aspect-ratio:16/10;border-radius:10px;background:#2B1048;display:grid;place-items:center;cursor:pointer;font-size:11px;font-weight:700">${icon('upload')}<input type="file" accept="image/*" class="sr" data-bgup></label></div><small style="color:rgba(255,255,255,.6)">${isPhone() ? 'Effects use more battery on phones. If video stutters, switch back to None.' : 'Blur and backgrounds run on your device.'}</small></div>
      <label class="row" style="margin:12px 0;font-size:14px"><input type="checkbox" id="pjNoise" checked style="width:20px;height:20px"> Reduce background noise</label>
      <button class="btn btn-sun btn-block" data-join>${host ? 'Start' : 'Join'} ${kind === 'lesson' ? 'the lesson' : 'the meeting'}${icon('arrow')}</button><a class="btn btn-outline-light btn-block" style="margin-top:8px" href="#${host ? '/staff' : '/portal'}">Not now</a>
      <p class="small" style="opacity:.6;margin-top:12px">${DB.mode === 'demo' ? 'Demo mode: open this lesson in another tab, logged in as a student, to see two people in the room.' : 'Video by Daily. Lessons are never recorded without the parent\'s consent.'}</p></div></div></div>`;
    const vEl = $('.preview video', el);
    let meterRaf = 0;
    async function getMedia(camId, micId) {
      if (local) local.getTracks().forEach((t) => t.stop());
      const big = (lesson && lesson.studentIds.length > 6) || isPhone();
      try {
        local = await navigator.mediaDevices.getUserMedia({ video: { deviceId: camId ? { exact: camId } : undefined, width: { ideal: big ? 960 : 1280 }, height: { ideal: big ? 540 : 720 }, frameRate: { ideal: 30, max: 30 }, facingMode: 'user' }, audio: { deviceId: micId ? { exact: micId } : undefined, echoCancellation: true, noiseSuppression: S.noise, autoGainControl: true } });
        $('#pjMsg', el).textContent = 'Looking good. Check you can see and hear yourself.';
      } catch (e) {
        try { local = await navigator.mediaDevices.getUserMedia({ audio: true }); S.cam = false; $('#pjMsg', el).textContent = 'No camera found or it is blocked. You can still join with sound.'; } catch (e2) { local = new MediaStream(); S.cam = false; S.mic = false; $('#pjMsg', el).textContent = 'Camera and microphone are blocked. Allow them in your browser settings, or join to watch and use chat.'; }
      }
      rawVideo = local.getVideoTracks()[0] || null;
      vEl.srcObject = local;
      const ds = await navigator.mediaDevices.enumerateDevices().catch(() => []);
      const fill = (sel, kind2, cur) => { sel.innerHTML = ds.filter((d) => d.kind === kind2).map((d, i) => `<option value="${d.deviceId}" ${d.deviceId === cur ? 'selected' : ''}>${esc(d.label || (kind2 === 'videoinput' ? 'Camera ' : 'Microphone ') + (i + 1))}</option>`).join('') || '<option>None found</option>'; };
      fill($('#pjCam', el), 'videoinput', rawVideo && rawVideo.getSettings().deviceId); fill($('#pjMic', el), 'audioinput', local.getAudioTracks()[0] && local.getAudioTracks()[0].getSettings().deviceId);
      cancelAnimationFrame(meterRaf);
      if (local.getAudioTracks()[0]) { try { const ac = new AudioContext(); const an = ac.createAnalyser(); ac.createMediaStreamSource(local).connect(an); const buf = new Uint8Array(an.fftSize); const tick = () => { if (!el.isConnected) { ac.close(); return; } an.getByteTimeDomainData(buf); let mx = 0; for (const b of buf) mx = Math.max(mx, Math.abs(b - 128)); const i = $('.meter-mic i', el); if (i) i.style.width = Math.min(100, mx * 1.6) + '%'; meterRaf = requestAnimationFrame(tick); }; tick(); S._ac = ac; } catch (e) {} }
    }
    async function applyEffect(mode, src) {
      S.effect = mode; S.bgSrc = src;
      if (T && T.kind === 'daily' && T.effect) { try { await T.effect(mode, src); return; } catch (e) {} }
      if (fx) { fx._stop(); fx = null; }
      if (!rawVideo) return;
      let track = rawVideo;
      if (mode !== 'none') { try { toast('Loading background effects…', 'info', 1500); fx = await effectTrack(rawVideo, mode, src); track = fx; setTimeout(() => { if (fx && fx._fps() < 8) { toast('Your device is struggling with effects, so they are off.', 'info'); applyEffect('none'); } }, 6000); } catch (e) { toast('Background effects are not supported on this device.', 'err'); S.effect = 'none'; } }
      const ms = new MediaStream([track, ...local.getAudioTracks()]); vEl.srcObject = ms; local._out = ms;
      if (T) { await T.replaceVideo(track); renderTiles(); }
    }
    el.addEventListener('change', async (e) => {
      if (e.target.id === 'pjCam' || e.target.id === 'pjMic') await getMedia($('#pjCam', el).value, $('#pjMic', el).value);
      if (e.target.id === 'pjNoise') { S.noise = e.target.checked; local.getAudioTracks().forEach((t) => t.applyConstraints({ noiseSuppression: S.noise }).catch(() => {})); }
      if (e.target.matches('[data-bgup]')) { const f = e.target.files[0]; if (f) { const r = new FileReader(); r.onload = () => { $$('[data-bg]', el).forEach((x) => x.setAttribute('aria-pressed', false)); applyEffect('image', r.result); }; r.readAsDataURL(f); } }
    });
    el.addEventListener('click', async (e) => {
      const bgb = e.target.closest('[data-bg]'); if (bgb) { $$('[data-bg]', el).forEach((x) => x.setAttribute('aria-pressed', x === bgb)); applyEffect(bgb.dataset.bg, bgb.dataset.src); }
      const pj = e.target.closest('[data-pj]'); if (pj) { const k = pj.dataset.pj === 'mic' ? 'audio' : 'video'; S[pj.dataset.pj] = !S[pj.dataset.pj]; local.getTracks().filter((t) => t.kind === k).forEach((t) => (t.enabled = S[pj.dataset.pj])); pj.classList.toggle('off', !S[pj.dataset.pj]); }
      if (e.target.closest('[data-join]')) join();
    });
    setTimeout(() => getMedia());

    /* ---------- Join ---------- */
    async function join() {
      const btn = $('[data-join]', el); btn.disabled = true; btn.innerHTML = 'Connecting…';
      let info = { demo: true };
      try { info = await DB.call('dailyRoom', lesson ? { lessonId: id } : { meetingId: id }); } catch (e) { toast(e.message, 'err'); }
      const handlers = { peer: onPeer, track: onTrack, leave: onLeave, msg: onMsg, net: (q) => { const n = $('#net', el); if (n) n.textContent = q === 'good' ? 'Good connection' : q === 'low' ? 'Weak connection' : 'Very weak connection'; }, rec: (on) => { S.rec = on; topbar(); } };
      try { T = info.url ? await dailyTransport(Object.assign(info, { big: lesson && lesson.studentIds.length > 8 }), me, handlers) : demoTransport(rec.roomName || id, me, handlers); }
      catch (e) { toast('Could not load the video service. Using the local test mode.', 'err'); T = demoTransport(rec.roomName || id, me, handlers); }
      const out = local._out || local;
      await T.join(out);
      if (T.kind === 'daily') { if (S.effect !== 'none') T.effect(S.effect, S.bgSrc).catch(() => {}); T.noise && T.noise(S.noise).catch(() => {}); }
      if (S._ac) S._ac.close();
      buildRoom();
      broadcastState();
      if (!host && S.waitingOn) { /* host decides; until admitted we see the lobby */ S.admitted = false; T.send({ t: 'knock', name: me.info.name }); setTimeout(() => { if (!S.admitted && !Object.values(S.peers).some((p) => p.role === 'host')) lobbyNote(); }, 1500); } else S.admitted = true;
      if (host && lesson) { await DB.patch('lessons', id, { liveAt: new Date().toISOString() }); }
      renderTiles();
    }

    /* ---------- Room UI ---------- */
    function buildRoom() {
      el.innerHTML = `<div class="room" role="application" aria-label="${esc(title)}"><div class="room-top"><h1>${esc(title)}</h1><span class="pill" id="net">${T.kind === 'demo' ? 'Local test mode' : 'Connected'}</span><span id="topx"></span><span class="pill" id="clock">${fmtTime(new Date())}</span></div>
        <div class="room-body"><div class="stage" id="stage"><div class="tiles" id="tiles"></div></div><aside class="drawer-r" id="drawer"><div class="dh"><h2 id="dTitle"></h2><button class="icon-btn" data-close-d aria-label="Close panel">${icon('close')}</button></div><div class="db" id="dBody"></div></aside></div>
        <div class="room-bar" id="bar"></div></div>`;
      bar(); topbar();
      const iv = setInterval(() => { const c = $('#clock', el); if (!c) return clearInterval(iv); c.textContent = fmtTime(new Date()); topbar(); }, 1000);
      el.addEventListener('click', roomClick);
      el.addEventListener('keydown', (e) => { if (e.target.closest('input,textarea')) return; if (e.key === 'm' && e.ctrlKey) { e.preventDefault(); toggle('mic'); } });
    }
    const rb = (k, ic, label, cls = '', extra = '') => `<button class="rb ${cls}" data-rb="${k}" aria-label="${label}" title="${label}"><span>${icon(ic)}</span>${label}${extra}</button>`;
    function bar() {
      const b = $('#bar', el); if (!b) return;
      const unread = S.chat.filter((m) => !m.seen).length;
      b.innerHTML = rb('mic', S.mic ? 'mic' : 'micOff', S.mic ? 'Mute' : 'Unmute', S.mic ? '' : 'off') + rb('cam', S.cam ? 'video' : 'videoOff', S.cam ? 'Camera' : 'Camera off', S.cam ? '' : 'off') + rb('share', 'screen', S.sharing ? 'Stop share' : 'Share', S.sharing ? 'on' : 'hide-m') +
        (host ? rb('board', 'pen', 'Board', S.board ? 'on' : '') : rb('hand', 'hand', S.hand ? 'Lower hand' : 'Raise hand', S.hand ? 'on' : '')) +
        rb('react', 'smile', 'React', 'hide-m') + rb('acts', 'sparkle', host ? 'Activities' : 'Help', S.drawer === 'acts' ? 'on' : '') + rb('chat', 'chat', 'Chat', S.drawer === 'chat' ? 'on' : '', unread ? `<span class="cnt">${unread}</span>` : '') + rb('people', 'users', 'People', S.drawer === 'people' ? 'on' : '', host && S.lobby.length ? `<span class="cnt">${S.lobby.length}</span>` : '') + rb('more', 'menu', 'More') + rb('leave', 'phone', 'Leave', 'leave');
    }
    function topbar() {
      const t = $('#topx', el); if (!t) return;
      const left = S.timer ? Math.max(0, S.timer - Date.now()) : 0;
      t.innerHTML = `${S.rec ? '<span class="pill rec">' + icon('record') + 'Recording</span> ' : ''}${S.captions ? '<span class="pill">CC</span> ' : ''}${S.groups ? `<span class="pill">${S.myGroup ? 'Breakout ' + S.myGroup : 'Breakouts running'}</span> ` : ''}${S.timer ? `<span class="pill" style="background:${left < 60e3 ? 'var(--rose)' : 'rgba(255,255,255,.1)'}">${icon('timer')}${Math.floor(left / 60e3)}:${String(Math.floor(left / 1e3) % 60).padStart(2, '0')}</span>` : ''}`;
      if (S.timer && left <= 0) { S.timer = null; toast('Time is up'); }
    }

    /* ---------- Participants ---------- */
    function onPeer(pid, info) { const known = S.peers[pid]; S.peers[pid] = Object.assign(known || { joined: Date.now(), mic: true, cam: true }, info || {}); if (!known) { if (host) { sendRoom(pid); if (wb) T.send({ t: 'wb', op: 'load', data: wb.snapshot() }, pid); if (S.act) T.send(S.act, pid); } broadcastState(pid); if (S.peers[pid].studentId && host) S.joinedAt[S.peers[pid].studentId] = S.joinedAt[S.peers[pid].studentId] || new Date().toISOString(); } renderTiles(); }
    function onTrack(pid, stream) { S.peers[pid] = S.peers[pid] || { name: 'Guest', joined: Date.now() }; S.peers[pid].stream = stream; renderTiles(); }
    function onLeave(pid) { if (!S.peers[pid]) return; const n = S.peers[pid].name; delete S.peers[pid]; S.lobby = S.lobby && S.lobby.filter((x) => x.id !== pid); renderTiles(); toast(`${n || 'Someone'} left`, 'info', 1800); }
    function broadcastState(to) { if (!T) return; T.send({ t: 'st', name: me.info.name, role: me.info.role, userId: u.id, studentId: me.info.studentId, mic: S.mic, cam: S.cam, hand: S.hand, flag: S.flag, admitted: S.admitted }, to); }
    function sendRoom(to) { if (!host) return; T.send({ t: 'room', spotlight: S.spotlight, board: S.board, groups: S.groups, timer: S.timer, locked: S.locked, waitingOn: S.waitingOn, rec: S.rec, captions: S.captions }, to); }
    function visible(pid) { const p = S.peers[pid]; if (!p) return false; if (p.role !== 'host' && p.admitted === false) return false; if (S.groups && !host) { const g = S.groups[p.studentId || p.userId]; if (p.role !== 'host' && g !== S.myGroup) return false; if (p.role === 'host' && p.visiting && p.visiting !== S.myGroup) return false; } if (S.groups && host && S.visiting) { const g = S.groups[p.studentId || p.userId]; if (p.role !== 'host' && g !== S.visiting) return false; } return true; }

    function renderTiles() {
      const box = $('#tiles', el); if (!box) return;
      if (!S.admitted) { box.innerHTML = `<div style="text-align:center;padding:40px 16px"><span class="badge-ic" style="width:80px;height:80px">${icon('clock')}</span><h2 style="color:#fff;margin-top:14px">Waiting for your tutor to let you in</h2><p class="muted">You will join automatically. Your camera and microphone are ready.</p></div>`; return; }
      const ids = Object.keys(S.peers).filter(visible);
      const list = [{ id: 'me', p: Object.assign({}, me.info, { mic: S.mic, cam: S.cam, hand: S.hand, flag: S.flag, stream: local && (local._out || local) }) }].concat(ids.map((i) => ({ id: i, p: S.peers[i] })));
      if (S.hideSelf && list.length > 1) list.shift();
      const spot = S.pin || S.spotlight;
      const n = list.length; const stage = $('#stage', el); const r = stage.getBoundingClientRect();
      if (!S.board) { const ar = r.width / Math.max(1, r.height); let best = 1, bestA = 0; for (let c = 1; c <= n; c++) { const rows = Math.ceil(n / c); const w = Math.min(r.width / c, (r.height / rows) * 1.6); if (w > bestA) { bestA = w; best = c; } } box.style.gridTemplateColumns = spot && n > 1 ? `repeat(${Math.min(6, Math.max(1, n - 1))}, minmax(0,1fr))` : `repeat(${best}, minmax(0,1fr))`; } else box.style.gridTemplateColumns = '';
      [...box.children].forEach((c) => { if (!c.classList.contains('tile')) box.removeChild(c); });
      const existing = {}; $$('.tile', box).forEach((t) => (existing[t.dataset.id] = t));
      const keep = new Set();
      list.forEach(({ id: tid, p }) => {
        keep.add(tid);
        let t = existing[tid];
        if (!t) { t = document.createElement('div'); t.className = 'tile'; t.dataset.id = tid; t.innerHTML = `<video autoplay playsinline ${tid === 'me' ? 'muted' : ''}></video><div class="av-big"></div><div class="flags"></div><div class="tmenu"><button data-tile="${tid}" aria-label="Options">${icon('settings')}</button></div><span class="nm"></span>`; box.appendChild(t); }
        const v = $('video', t); const hasV = p.stream && p.stream.getVideoTracks().some((x) => x.readyState === 'live' && x.enabled !== false) && p.cam !== false;
        if (p.stream && v.srcObject !== p.stream) { v.srcObject = p.stream; v.play().catch(() => {}); }
        v.style.display = hasV ? '' : 'none'; v.classList.toggle('mirror', tid === 'me' && S.mirror && !S.sharing); v.classList.toggle('contain', !!(p.screen || (tid === 'me' && S.sharing)));
        $('.av-big', t).innerHTML = hasV ? '' : avatar(p.name || '?');
        $('.flags', t).innerHTML = `${p.hand ? `<span class="flag-hand">${icon('hand')} Hand up</span>` : ''}${p.flag === 'stuck' ? '<span class="flag-stuck">Stuck</span>' : p.flag === 'got' ? '<span class="flag-got">Got it</span>' : p.flag === 'unsure' ? '<span class="flag-hand">Not sure</span>' : ''}`;
        $('.nm', t).innerHTML = `${p.mic === false ? icon('micOff') : ''}${esc(tid === 'me' ? 'You' : p.name || 'Guest')}${p.role === 'host' ? ' · Tutor' : ''}${p.sample ? ' · sample' : ''}`;
        t.classList.toggle('spot', spot === tid && n > 1 && !S.board);
        if (spot === tid && T.layer) T.layer(tid, 2);
      });
      Object.keys(existing).forEach((k) => { if (!keep.has(k)) existing[k].remove(); });
      if (spot && !S.board) { const s = box.querySelector(`.tile[data-id="${spot}"]`); s && box.prepend(s); }
      if (S.drawer === 'people') drawer('people');
    }

    /* ---------- Messages ---------- */
    function onMsg(from, m) {
      if (!m || !m.t) return;
      const p = S.peers[from] || (S.peers[from] = { name: 'Guest', joined: Date.now() });
      if (m.t === 'st') { const wasHand = p.hand; Object.assign(p, m); if (host && m.hand && !wasHand) toast(`${m.name} raised a hand`, 'info'); if (host && m.flag === 'stuck') toast(`${m.name} is stuck`, 'info'); renderTiles(); }
      if (m.t === 'knock' && host) { if (!S.waitingOn || S.peers[from].role === 'host') admit(from); else if (S.locked) T.send({ t: 'deny' }, from); else { if (!S.lobby.some((x) => x.id === from)) S.lobby.push({ id: from, name: m.name }); toast(`${m.name} is waiting to join`, 'info'); bar(); if (S.drawer === 'people') drawer('people'); } }
      if (m.t === 'admit' && !host) { S.admitted = true; broadcastState(); renderTiles(); toast('You are in'); }
      if (m.t === 'deny') { toast('The room is locked. Ask your tutor.', 'err'); }
      if (m.t === 'room' && p.role === 'host') { const wasBoard = S.board; Object.assign(S, { spotlight: m.spotlight === me.id ? 'me' : m.spotlight, groups: m.groups, timer: m.timer, rec: m.rec, captions: S.captions || m.captions }); S.myGroup = m.groups ? m.groups[me.info.studentId || u.id] || null : null; if (m.board !== wasBoard) setBoard(m.board); topbar(); renderTiles(); }
      if (m.t === 'ctl' && p.role === 'host') { if (m.op === 'mute' && S.mic && (!m.to || m.to === me.id)) { toggle('mic'); toast('Your tutor muted you'); } if (m.op === 'camoff' && S.cam && (!m.to || m.to === me.id)) { toggle('cam'); toast('Your tutor turned your camera off'); } if (m.op === 'lowerhands') { S.hand = false; S.flag = null; broadcastState(); bar(); renderTiles(); } if (m.op === 'remove' && m.to === me.id) { toast('You have been removed from the lesson'); leave(true); } if (m.op === 'end') { toast('The tutor ended the lesson'); leave(true); } }
      if (m.t === 'chat') { S.chat.push({ from: m.name, text: m.text, file: m.file, at: Date.now(), seen: S.drawer === 'chat' }); if (S.drawer === 'chat') drawer('chat'); else { bar(); toast(`${m.name}: ${m.file ? 'shared a file' : m.text.slice(0, 50)}`, 'info', 2200); } }
      if (m.t === 'react') flyReact(m.r, m.name);
      if (m.t === 'wb') { if (m.op === 'cur') m.from = from; if (!wb && m.op !== 'cur') { setBoard(true, true); } wb && wb.apply(m); }
      if (m.t === 'cap') showCaption(p.name || 'Someone', m.text, m.final);
      if (m.t === 'act') { const prev = S.act; if (prev && prev.id === m.id) { if (m.kind !== 'quiz' || prev.i === m.i) m._pick = prev._pick; m._sent = prev._sent; if (m._mark == null) m._mark = prev._mark; } S.act = m; if (m.kind !== 'none' && S.drawer && innerWidth <= 900) closeDrawer(); showAct(); }
      if (m.t === 'ans' && host) { (S.answers[m.id] = S.answers[m.id] || {})[from] = m; showAct(); }
      if (m.t === 'mark') { S.chat.push({ from: 'Your tutor', text: `Your mark for "${m.q.slice(0, 60)}": ${m.mark} out of ${m.of}`, at: Date.now(), seen: false }); bar(); toast(`You got ${m.mark} out of ${m.of}`, 'ok', 5000); }
      if (m.t === 'ed') { if (S.act && S.act.kind === m.kind) { S.act.text = m.text; const ta = $('#edText', el); if (ta && document.activeElement !== ta) ta.value = m.text; } }
    }
    const send = (m, to) => T && T.send(m, to);
    function admit(pid) { S.lobby = S.lobby.filter((x) => x.id !== pid); if (S.peers[pid]) S.peers[pid].admitted = true; send({ t: 'admit' }, pid); sendRoom(pid); if (wb) send({ t: 'wb', op: 'load', data: wb.snapshot() }, pid); if (S.act) send(S.act, pid); bar(); renderTiles(); }
    function lobbyNote() { const b = $('#tiles', el); if (b && !S.admitted) b.insertAdjacentHTML('beforeend', `<p class="muted" style="text-align:center">Your tutor has not opened the lesson yet. This page will update when they do.</p>`); }

    /* ---------- Controls ---------- */
    function toggle(k) {
      if (k === 'mic') { S.mic = !S.mic; local.getAudioTracks().forEach((t) => (t.enabled = S.mic)); T.setLocal && T.setLocal('audio', S.mic); }
      if (k === 'cam') { S.cam = !S.cam; [rawVideo, fx].forEach((t) => t && (t.enabled = S.cam)); T.setLocal && T.setLocal('video', S.cam); }
      broadcastState(); bar(); renderTiles();
    }
    async function share() {
      if (S.sharing) { S.sharing.getTracks().forEach((t) => t.stop()); return; }
      if (T.kind === 'daily') { T.call.startScreenShare(); S.sharing = { getTracks: () => [{ stop: () => T.call.stopScreenShare() }] }; bar(); return; }
      if (!navigator.mediaDevices.getDisplayMedia) { toast('Screen sharing is not available on this device.', 'err'); return; }
      try { const ds = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 15 }, audio: false }); const tr = ds.getVideoTracks()[0]; S.sharing = ds; await T.replaceVideo(tr); local._out = new MediaStream([tr, ...local.getAudioTracks()]); me.info.screen = true; tr.onended = async () => { S.sharing = null; me.info.screen = false; await T.replaceVideo(fx || rawVideo); local._out = new MediaStream([fx || rawVideo, ...local.getAudioTracks()].filter(Boolean)); broadcastState(); bar(); renderTiles(); }; if (host) { S.spotlight = 'me'; send({ t: 'room', spotlight: me.id, board: S.board, groups: S.groups, timer: S.timer, rec: S.rec }); } broadcastState(); bar(); renderTiles(); } catch (e) {}
    }
    function flyReact(r, name) { const st = $('#stage', el); if (!st) return; const d = document.createElement('div'); d.className = 'react-fly'; d.style.left = 20 + Math.random() * 60 + '%'; d.innerHTML = `<span title="${esc(name)}">${icon(r)}</span>`; st.appendChild(d); setTimeout(() => d.remove(), 2700); }
    function setBoard(on, quiet) {
      S.board = on; const st = $('#stage', el); if (!st) return;
      st.classList.toggle('with-board', on);
      if (on && !wb) { const h = document.createElement('div'); h.id = 'wbHost'; h.style.cssText = 'min-height:0;height:100%'; st.prepend(h); wb = Whiteboard.create(h, { send: (m) => send(m), me: { id: me.id, name: me.info.name }, canClear: host, bg: subject === 'Maths' ? 'grid' : 'plain' }); if (lesson && lesson.board && host) { wb.load(lesson.board); send({ t: 'wb', op: 'load', data: lesson.board }); } }
      if (!on && wb) { if (host && lesson && !wb.isEmpty()) DB.patch('lessons', id, { board: wb.snapshot() }); wb.destroy(); wb = null; const h = $('#wbHost', el); h && h.remove(); }
      if (host && !quiet) sendRoom(); bar(); setTimeout(renderTiles, 50);
    }
    function showCaption(name, text, final) {
      const st = $('#stage', el); if (!st) return; let c = $('.captions', st); if (!c) { c = document.createElement('div'); c.className = 'captions'; st.appendChild(c); }
      c.textContent = `${name}: ${text}`; clearTimeout(c._t); c._t = setTimeout(() => c.remove(), 4000);
      if (final) S.transcript.push(`[${fmtTime(new Date())}] ${name}: ${text}`);
    }
    function captions(on) {
      S.captions = on; topbar();
      if (recog) { recog.onend = null; recog.stop(); recog = null; }
      if (!on) return;
      if (T.kind === 'daily' && host) T.startTranscription();
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) { toast('Live captions need Chrome, Edge or Safari on this device.', 'info'); return; }
      recog = new SR(); recog.lang = 'en-GB'; recog.continuous = true; recog.interimResults = true;
      recog.onresult = (e) => { const r = e.results[e.results.length - 1]; const text = r[0].transcript.trim(); if (!text) return; if (S.mic) { send({ t: 'cap', text, final: r.isFinal }); showCaption('You', text, false); if (r.isFinal) S.transcript.push(`[${fmtTime(new Date())}] ${me.info.name}: ${text}`); } };
      recog.onend = () => { if (S.captions && recog) try { recog.start(); } catch (e) {} };
      try { recog.start(); } catch (e) {}
    }
    async function record() {
      if (S.rec) { if (S.recorder) S.recorder.stop(); else if (T.stopRecording) T.stopRecording(); S.rec = false; topbar(); sendRoom(); return; }
      if (lesson) { const fams = [...new Set(lesson.studentIds.map((s) => (DB.get('students', s) || {}).familyId))]; const no = fams.filter((f) => !((DB.get('families', f) || {}).consents || {}).recording); if (no.length && !(await TB.confirmBox(`${no.length} family${no.length > 1 ? ' has' : 'ies have'} not agreed to recordings. Record anyway? Only do this if you have their permission in writing.`, { ok: 'Record', danger: true }))) return; }
      if (T.kind === 'daily') { T.startRecording(); S.rec = true; topbar(); sendRoom(); toast('Recording in the cloud. It appears under Recordings when it is processed.'); return; }
      try {
        const ds = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 24 }, audio: true, preferCurrentTab: true, selfBrowserSurface: 'include' });
        const ac = new AudioContext(); const dest = ac.createMediaStreamDestination(); [local, ...Object.values(S.peers).map((p) => p.stream)].filter((s) => s && s.getAudioTracks().length).forEach((s) => ac.createMediaStreamSource(s).connect(dest)); ds.getAudioTracks().forEach((t) => ac.createMediaStreamSource(new MediaStream([t])).connect(dest));
        const mix = new MediaStream([...ds.getVideoTracks(), ...dest.stream.getAudioTracks()]);
        const mr = new MediaRecorder(mix, { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus') ? 'video/webm;codecs=vp9,opus' : 'video/webm' }); const parts = []; const t0 = Date.now();
        mr.ondataavailable = (e) => e.data.size && parts.push(e.data);
        mr.onstop = async () => { ds.getTracks().forEach((t) => t.stop()); ac.close(); S.recorder = null; S.rec = false; topbar(); const blob = new Blob(parts, { type: 'video/webm' }); const url = URL.createObjectURL(blob); const name = `${title.replace(/\W+/g, '-')}-${TB.isoDay(new Date())}.webm`; download(name, blob); await DB.put('recordings', { lessonId: lesson ? id : null, meetingId: meeting ? id : null, url, name, minutes: Math.round((Date.now() - t0) / 60e3), transcript: S.transcript.join('\n'), local: true, at: new Date().toISOString() }); toast('Recording saved to this computer'); };
        ds.getVideoTracks()[0].onended = () => mr.state !== 'inactive' && mr.stop();
        mr.start(2000); S.recorder = mr; S.rec = true; topbar(); sendRoom(); toast('Recording. In demo mode the file downloads when you stop.');
      } catch (e) { toast('Recording was cancelled.', 'info'); }
    }
    async function leave(forced) {
      if (!forced && host && Object.keys(S.peers).length) { const m = modal({ title: 'Leave the lesson?', body: '<p>You can leave and let others carry on, or end it for everyone.</p>', actions: `<button class="btn btn-ghost" data-l="me">Just leave</button><button class="btn btn-danger" data-l="all">End for everyone</button>` }); m.el.addEventListener('click', async (e) => { const b = e.target.closest('[data-l]'); if (!b) return; m.close(); if (b.dataset.l === 'all') send({ t: 'ctl', op: 'end' }); await finish(); }); return; }
      await finish();
    }
    async function finish() {
      try { if (S.recorder) S.recorder.stop(); } catch (e) {}
      captions(false);
      if (host) {
        const patch = {};
        if (wb && !wb.isEmpty()) patch.board = wb.snapshot();
        if (S.transcript.length) patch.transcript = ((rec.transcript || '') + '\n' + S.transcript.join('\n')).trim();
        if (S.notes) patch.notes = S.notes;
        if (lesson) { const att = Object.assign({}, lesson.attendance); Object.keys(S.joinedAt).forEach((sid) => { if (!att[sid]) att[sid] = new Date(S.joinedAt[sid]) - new Date(lesson.start) > 10 * 60e3 ? 'late' : 'present'; }); patch.attendance = att; delete patch.notes; }
        if (Object.keys(patch).length) await DB.patch(lesson ? 'lessons' : 'meetings', id, patch);
      }
      if (fx) fx._stop(); if (local) local.getTracks().forEach((t) => t.stop()); if (S.sharing) S.sharing.getTracks().forEach((t) => t.stop());
      T && T.leave(); T = null;
      el.innerHTML = `<div class="prejoin"><div style="text-align:center;max-width:520px"><span class="badge-ic" style="width:80px;height:80px">${icon('check')}</span><h1 style="color:#fff;margin-top:16px">${lesson ? 'Lesson finished' : 'Meeting finished'}</h1><p class="muted">${host && lesson ? 'Attendance has been filled in from who joined. Add scores and notes in the register so parents get their report.' : 'Thanks for joining.'}</p><div class="row c" style="margin-top:16px">${host && lesson ? `<button class="btn btn-sun" data-reg2>${icon('check')}Open the register</button>` : ''}<a class="btn btn-outline-light" href="#${host ? '/staff' : '/portal'}">Back to ${host ? 'the staff app' : 'my portal'}</a></div></div></div>`;
      el.addEventListener('click', (e) => { if (e.target.closest('[data-reg2]')) { go('/staff'); setTimeout(() => Staff.register(DB.get('lessons', id)), 500); } }, { once: true });
    }

    function closeDrawer() { S.drawer = null; const d = $('#drawer', el); d && d.classList.remove('open'); bar(); setTimeout(renderTiles, 460); }
    /* ---------- Drawer panels ---------- */
    function drawer(k) {
      const d = $('#drawer', el); if (!d) return;
      if (S.drawer === k && arguments[1] === 'toggle') { S.drawer = null; d.classList.remove('open'); bar(); setTimeout(renderTiles, 460); return; }
      S.drawer = k; d.classList.add('open'); bar();
      const body = $('#dBody', el); $('#dTitle', el).textContent = { chat: 'Chat', people: 'People', acts: host ? 'Activities' : 'Ask for help', more: 'More options', notes: 'Notes' }[k];
      if (k === 'chat') { S.chat.forEach((m) => (m.seen = true)); body.innerHTML = `<div class="chatbox" style="height:100%"><div class="msgs" id="cMsgs">${S.chat.map((m) => `<div class="msg ${m.from === me.info.name ? 'me' : ''}"><span class="who">${esc(m.from)}</span>${esc(m.text || '')}${m.file ? `<a class="link" style="color:inherit;display:block" href="${esc(m.file.url)}" download="${esc(m.file.name)}" target="_blank" rel="noopener">${icon('file')}${esc(m.file.name)}</a>` : ''}<time>${fmtTime(new Date(m.at))}</time></div>`).join('') || '<p class="muted small">Messages here are seen by everyone in the room.</p>'}</div><form class="composer" id="cForm"><label class="sr" for="cIn">Message</label><textarea id="cIn" rows="1" placeholder="Message everyone"></textarea><label class="icon-btn" title="Share a file" style="cursor:pointer">${icon('upload')}<input type="file" class="sr" id="cFile"></label><button class="btn btn-sm" aria-label="Send">${icon('send')}</button></form></div>`; const ms = $('#cMsgs', el); ms.scrollTop = ms.scrollHeight; bar(); }
      if (k === 'people') {
        const ids = Object.keys(S.peers);
        body.innerHTML = `${host && S.lobby.length ? `<div class="panel" style="margin-bottom:12px"><b>Waiting to join</b>${S.lobby.map((x) => `<div class="li">${avatar(x.name, 'sm')}<span class="grow">${esc(x.name)}</span><button class="btn btn-xs btn-sun" data-admit="${x.id}">Let in</button></div>`).join('')}<button class="btn btn-xs btn-ghost" data-admit="all">Let everyone in</button></div>` : ''}
          ${host ? `<div class="row" style="margin-bottom:10px"><button class="btn btn-xs btn-ghost" data-h="mute">${icon('micOff')}Mute all</button><button class="btn btn-xs btn-ghost" data-h="camoff">${icon('videoOff')}Cameras off</button><button class="btn btn-xs btn-ghost" data-h="lowerhands">${icon('hand')}Lower hands</button></div><label class="row small" style="margin-bottom:6px"><input type="checkbox" class="switch" data-h2="waiting" ${S.waitingOn ? 'checked' : ''}> Waiting room</label><label class="row small" style="margin-bottom:12px"><input type="checkbox" class="switch" data-h2="lock" ${S.locked ? 'checked' : ''}> Lock the room</label>` : ''}
          <div class="li">${avatar(me.info.name, 'sm')}<span class="grow">${esc(me.info.name)} (you)</span></div>
          ${ids.map((pid) => { const p = S.peers[pid]; return `<div class="li">${avatar(p.name || '?', 'sm')}<span class="grow"><span class="t" style="font-size:14px">${esc(p.name || 'Guest')}${p.role === 'host' ? ' · Tutor' : ''}${p.sample ? ' · sample' : ''}</span><span class="s">${p.hand ? 'Hand up · ' : ''}${p.flag ? p.flag + ' · ' : ''}${p.mic === false ? 'muted' : 'mic on'}${S.groups && S.groups[p.studentId || p.userId] ? ' · group ' + S.groups[p.studentId || p.userId] : ''}</span></span>${host && p.role !== 'host' ? `<button class="icon-btn" data-pm="${pid}" aria-label="Options for ${esc(p.name)}">${icon('settings')}</button>` : ''}</div>`; }).join('')}
          ${host && T.kind === 'demo' ? `<button class="btn btn-xs btn-ghost" data-sample style="margin-top:14px">${icon('users')}Add sample students to test a full class</button>` : ''}`;
      }
      if (k === 'acts') {
        if (!host) { body.innerHTML = `<p class="muted small">Let your tutor know how you are getting on. Only your tutor sees this.</p><div class="conf">${[['stuck', "I'm stuck", 'var(--rose)', '#fff'], ['unsure', 'Not sure', 'var(--sun)', 'var(--plum)'], ['got', 'Got it', 'var(--ok)', '#fff']].map(([k2, l, bg, c]) => `<button data-flag="${k2}" style="background:${bg};color:${c};${S.flag === k2 ? 'box-shadow:0 0 0 4px #fff' : ''}">${l}</button>`).join('')}</div><button class="btn btn-sm btn-ghost btn-block" data-flag="" style="margin-top:12px">Clear</button>`; return; }
        const all = Staff.TOOLS;
        body.innerHTML = `<div class="tray">${[['whiteboard', 'pen', 'Whiteboard'], ['quiz', 'quiz', 'Live quiz'], ['timed', 'timer', 'Timed question'], ['annotate', 'file', 'Worksheet'], ['editor', 'edit', 'Shared doc'], ['code', 'code', 'Code'], ['flashcards', 'cards', 'Flashcards'], ['spinner', 'spinner', 'Spinner'], ['poll', 'chart', 'Poll'], ['confidence', 'traffic', 'Stuck or got it'], ['timer', 'clock', 'Timer'], ['breakout', 'grid', 'Breakouts']].map(([k2, ic, l]) => `<button data-tool="${k2}" ${S.tools.includes(k2) || ['breakout', 'graph'].includes(k2) ? '' : 'hidden'}>${icon(ic)}${l}</button>`).join('')}</div>
          ${S.act ? `<button class="btn btn-sm btn-danger btn-block" data-endact style="margin-top:12px">End the current activity</button>` : ''}
          <details style="margin-top:16px"><summary class="small" style="cursor:pointer">Choose which tools show (${esc(subject)} preset)</summary><div class="chips" style="margin-top:8px">${all.map(([k2, l]) => `<label class="chip ${S.tools.includes(k2) ? 'on' : ''}" style="background:transparent;color:#fff;border-color:rgba(255,255,255,.25)"><input type="checkbox" class="sr" data-tt="${k2}" ${S.tools.includes(k2) ? 'checked' : ''}>${l}</label>`).join('')}</div>${group ? `<button class="btn btn-xs btn-ghost" data-savepreset style="margin-top:8px">Save for this class</button>` : ''}</details>`;
      }
      if (k === 'more') {
        body.innerHTML = `<div class="list">${[
          ['captions', 'lang', S.captions ? 'Turn off live captions' : 'Turn on live captions'],
          host ? ['record', 'record', S.rec ? 'Stop recording' : 'Record this ' + (lesson ? 'lesson' : 'meeting')] : null,
          ['share', 'screen', S.sharing ? 'Stop sharing your screen' : 'Share your screen'],
          ['react', 'smile', 'Send a reaction'],
          ['effects', 'image', 'Background and effects'],
          ['mirror', 'pip', S.mirror ? 'Stop mirroring my video' : 'Mirror my video'],
          ['hideself', 'eye', S.hideSelf ? 'Show my own video' : 'Hide my own video'],
          ['notes', 'edit', 'Meeting notes'],
          ['transcript', 'file', 'Download transcript'],
          ['invite', 'calendar', 'Copy the join link'],
          ['full', 'expand', 'Full screen'],
        ].filter(Boolean).map(([k2, ic, l]) => `<button class="li" style="border:0;background:none;width:100%;text-align:left;cursor:pointer;font:inherit;color:#fff" data-more="${k2}"><span class="li-ic plum" style="background:rgba(255,255,255,.08)">${icon(ic)}</span><span class="grow">${l}</span></button>`).join('')}</div>`;
      }
      if (k === 'notes') { body.innerHTML = `<p class="small muted">Saved to the ${lesson ? 'lesson' : 'meeting'} when you leave. ${lesson ? 'Not shared with parents.' : ''}</p><textarea id="notesTa" style="min-height:300px">${esc(S.notes)}</textarea>`; }
    }

    /* ---------- Activities ---------- */
    function startAct(a) { a.id = uid('act'); a.t = 'act'; S.act = a; S.answers[a.id] = {}; send(a); showAct(); if (S.drawer === 'acts') drawer('acts'); }
    function endAct() { if (!S.act) return; const a = S.act; S.act = null; send({ t: 'act', kind: 'none' }); showAct(); saveAct(a); if (S.drawer === 'acts') drawer('acts'); }
    async function saveAct(a) {
      if (!host || !lesson) return; const ans = S.answers[a.id] || {}; const results = {};
      Object.entries(ans).forEach(([pid, m]) => { const p = S.peers[pid]; if (!p || !p.studentId) return; if (a.kind === 'quiz') { const r = results[p.studentId] = results[p.studentId] || { score: 0, of: a.quiz.questions.length }; } });
      if (a.kind === 'quiz') { Object.entries(a.scores || {}).forEach(([pid, sc]) => { const p = S.peers[pid]; if (p && p.studentId) results[p.studentId] = { score: sc, of: a.quiz.questions.length }; }); for (const [sid, r] of Object.entries(results)) await L.award(sid, r.score * 5, 'Live quiz: ' + a.quiz.title); }
      if (a.kind === 'timed') Object.entries(ans).forEach(([pid, m]) => { const p = S.peers[pid]; if (p && p.studentId) results[p.studentId] = { text: m.text, mark: m.mark != null ? m.mark : null, of: a.marks }; });
      if (a.kind === 'confidence') Object.entries(ans).forEach(([pid, m]) => { const p = S.peers[pid]; if (p && p.studentId) results[p.studentId] = m.v; });
      if (a.kind === 'poll') results._counts = a.opts.map((_, i) => Object.values(ans).filter((m) => m.v === i).length);
      if (!Object.keys(results).length && a.kind !== 'poll') return;
      const l = DB.get('lessons', id); await DB.patch('lessons', id, { activities: (l.activities || []).concat({ id: a.id, kind: a.kind, title: a.kind === 'quiz' ? a.quiz.title : a.q || a.kind, results, at: new Date().toISOString() }) });
    }
    function overlay(html) { const st = $('#stage', el); if (!st) return null; let o = $('.overlay-act', st); if (!html) { o && o.remove(); return null; } if (!o) { o = document.createElement('div'); o.className = 'overlay-act'; st.appendChild(o); } o.innerHTML = `<div>${html}</div>`; return o; }
    function leaderboard(a) {
      const rows = Object.entries(a.scores || {}).map(([pid, sc]) => ({ name: pid === 'me' ? me.info.name : (S.peers[pid] || {}).name || 'Guest', sc, t: (a.times || {})[pid] || 0 })).sort((x, y) => y.sc - x.sc || x.t - y.t).slice(0, 10);
      return `<div class="lb">${rows.map((r, i) => `<div class="lb-row" style="--i:${i}"><span class="pos">${i + 1}</span><span class="grow">${esc(r.name)}</span><b>${r.sc}</b></div>`).join('') || '<p class="muted">No answers yet.</p>'}</div>`;
    }
    function showAct() {
      const a = S.act;
      if (!a || a.kind === 'none') { S.act = null; overlay(null); return; }
      const mine = a._mine;
      if (a.kind === 'quiz') {
        const q = a.quiz.questions[a.i]; if (!q) { overlay(`<h2 style="color:#fff">Final leaderboard</h2>${leaderboard(a)}${host ? '<button class="btn btn-sun" data-endact style="margin-top:14px">Close</button>' : ''}`); return; }
        const ans = S.answers[a.id] || {}; const n = Object.values(ans).filter((m) => m.i === a.i).length; const total = Object.keys(S.peers).filter((p) => S.peers[p].role !== 'host').length;
        const left = a.ends ? Math.max(0, Math.ceil((a.ends - Date.now()) / 1000)) : 0;
        overlay(`<div class="row" style="justify-content:space-between"><span class="pill" style="background:rgba(255,255,255,.1);padding:5px 10px;border-radius:99px">Question ${a.i + 1} of ${a.quiz.questions.length}</span>${!a.reveal ? `<span class="pill" style="background:var(--sun);color:var(--plum);padding:5px 12px;border-radius:99px;font-weight:800" id="qLeft">${left}s</span>` : ''}</div><p class="act-q" style="color:#fff">${esc(q.q)}</p><div class="act-opts">${q.opts.map((o, k) => { const cnt = Object.values(ans).filter((m) => m.i === a.i && m.k === k).length; return `<button class="c${k} ${a.reveal ? (k === q.a ? 'right' : 'dim') : (a._pick === k ? 'pick' : '')}" data-qa="${k}" ${host || a.reveal || a._pick != null ? 'disabled' : ''}><span class="k">${'ABCD'[k]}</span><span style="flex:1">${esc(o)}</span>${host || a.reveal ? `<b>${cnt}</b>` : ''}</button>`; }).join('')}</div>
          ${a.reveal && q.explain ? `<p style="margin-top:12px">${esc(q.explain)}</p>` : ''}${host ? `<div class="row" style="margin-top:14px"><span class="muted">${n} of ${total} answered</span><span style="flex:1"></span>${!a.reveal ? '<button class="btn btn-sm btn-sun" data-qnext="reveal">Show answer</button>' : `<button class="btn btn-sm btn-sun" data-qnext="next">${a.i + 1 < a.quiz.questions.length ? 'Next question' : 'Leaderboard'}</button>`}<button class="btn btn-sm btn-ghost" data-endact>End quiz</button></div>${a.reveal ? `<h3 style="color:#fff;margin-top:16px">Leaderboard</h3>${leaderboard(a)}` : ''}` : a.reveal ? `<p style="margin-top:12px;font-weight:700">${a._pick === q.a ? 'Correct. Points added.' : a._pick != null ? 'Not this time.' : 'Time ran out.'}</p>` : a._pick != null ? '<p class="muted" style="margin-top:12px">Answer locked in.</p>' : ''}`);
        clearInterval(S._qiv); if (!a.reveal) S._qiv = setInterval(() => { const x = $('#qLeft', el); if (!x || !S.act || S.act.reveal) return clearInterval(S._qiv); const lft = Math.max(0, Math.ceil((a.ends - Date.now()) / 1000)); x.textContent = lft + 's'; if (lft <= 0 && host) { clearInterval(S._qiv); quizStep('reveal'); } }, 300);
        return;
      }
      if (a.kind === 'timed') {
        const ans = S.answers[a.id] || {}; const left = Math.max(0, a.ends - Date.now());
        if (host) overlay(`<h2 style="color:#fff">${esc(a.q)}</h2><p class="muted">${a.marks} marks · ${Math.ceil(left / 60e3)} min left · ${Object.keys(ans).length} handed in</p>${Object.entries(ans).map(([pid, m]) => `<div class="panel" style="margin-bottom:8px"><b>${esc((S.peers[pid] || {}).name || 'Guest')}</b><p style="white-space:pre-wrap;margin:6px 0">${esc(m.text)}</p><label class="small">Mark <select data-mk="${pid}" style="width:auto;min-height:36px">${['', ...Array.from({ length: a.marks + 1 }, (_, i) => i)].map((v) => `<option ${m.mark === v ? 'selected' : ''}>${v}</option>`).join('')}</select> / ${a.marks}</label></div>`).join('')}<button class="btn btn-sm btn-sun" data-endact>Finish and save marks</button>`);
        else overlay(`<h2 style="color:#fff">${esc(a.q)}</h2><p class="muted">${a.marks} marks · <span id="tLeft">${Math.ceil(left / 60e3)} min left</span></p>${a._sent ? `<div class="panel">Handed in. ${a._mark != null ? `Your mark: <b>${a._mark}/${a.marks}</b>` : 'Your tutor is marking it.'}</div>` : `<textarea id="tAns" style="min-height:180px;background:#fff;color:var(--ink)" placeholder="Write your answer. Show your working."></textarea><button class="btn btn-sun" data-tsend style="margin-top:10px">Hand in</button>`}`);
        return;
      }
      if (a.kind === 'poll') { const ans = S.answers[a.id] || {}; const tot = Math.max(1, Object.keys(ans).length); overlay(`<p class="act-q" style="color:#fff">${esc(a.q)}</p><div style="display:grid;gap:8px">${a.opts.map((o, k) => { const c = Object.values(ans).filter((m) => m.v === k).length; return host ? `<div><div class="row" style="justify-content:space-between"><span>${esc(o)}</span><b>${c}</b></div><div class="meter" style="background:rgba(255,255,255,.1)"><i style="width:${c / tot * 100}%;background:var(--sun)"></i></div></div>` : `<button class="btn ${a._pick === k ? 'btn-sun' : 'btn-outline-light'}" data-pv="${k}">${esc(o)}</button>`; }).join('')}</div>${host ? '<button class="btn btn-sm btn-ghost" data-endact style="margin-top:12px">Close poll</button>' : ''}`); return; }
      if (a.kind === 'confidence') { const ans = S.answers[a.id] || {}; const c = (v) => Object.values(ans).filter((m) => m.v === v).length; overlay(host ? `<h2 style="color:#fff">How is everyone doing?</h2><div class="kpis"><div class="kpi" style="background:var(--rose);color:#fff;border:0"><span style="color:#fff">Stuck</span><b>${c('stuck')}</b></div><div class="kpi sun"><span>Not sure</span><b>${c('unsure')}</b></div><div class="kpi" style="background:var(--ok);color:#fff;border:0"><span style="color:#fff">Got it</span><b>${c('got')}</b></div></div><p class="muted">${Object.entries(ans).filter(([, m]) => m.v === 'stuck').map(([pid]) => esc((S.peers[pid] || {}).name)).join(', ')}</p><button class="btn btn-sm btn-ghost" data-endact>Close</button>` : `<h2 style="color:#fff">How are you finding this?</h2><div class="conf">${[['stuck', "I'm stuck", 'var(--rose)', '#fff'], ['unsure', 'Not sure', 'var(--sun)', 'var(--plum)'], ['got', 'Got it', 'var(--ok)', '#fff']].map(([k2, l, bg, col]) => `<button data-cv="${k2}" style="background:${bg};color:${col};${a._pick === k2 ? 'box-shadow:0 0 0 4px #fff' : ''}">${l}</button>`).join('')}</div>`); return; }
      if (a.kind === 'spinner') { const names = a.names; const seg = 360 / names.length; overlay(`<div class="spin-wrap"><span class="ptr"></span><svg viewBox="-110 -110 220 220" style="transform:rotate(${a.angle || 0}deg)">${names.map((n, i) => { const a0 = (i * seg - 90) * Math.PI / 180, a1 = ((i + 1) * seg - 90) * Math.PI / 180; const mid = (a0 + a1) / 2; return `<path d="M0 0L${100 * Math.cos(a0)} ${100 * Math.sin(a0)}A100 100 0 ${seg > 180 ? 1 : 0} 1 ${100 * Math.cos(a1)} ${100 * Math.sin(a1)}Z" fill="${['#6A03B4', '#F5217F', '#F2C14E', '#1E7F5C', '#1565C0', '#E07B00'][i % 6]}"/><text x="${62 * Math.cos(mid)}" y="${62 * Math.sin(mid)}" fill="#fff" font-size="${Math.max(7, 13 - names.length / 3)}" font-weight="700" text-anchor="middle" dominant-baseline="middle" transform="rotate(${(mid * 180 / Math.PI)} ${62 * Math.cos(mid)} ${62 * Math.sin(mid)})">${esc(short(n).split(' ')[0])}</text>`; }).join('')}<circle r="14" fill="#fff"/></svg></div><h2 style="color:#fff;text-align:center;min-height:1.3em" id="spinRes">${a.done ? esc(a.pick) : ''}</h2>${host ? '<div class="row c"><button class="btn btn-sun" data-spin>Spin</button><button class="btn btn-ghost" data-endact>Close</button></div>' : ''}`); if (!a.done && a.angle) setTimeout(() => { a.done = true; const r = $('#spinRes', el); if (r) { r.textContent = a.pick; r.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 500, easing: 'cubic-bezier(.34,1.4,.64,1)' }); } }, 4300); return; }
      if (a.kind === 'flash') { const d = a.deck; const c = d.cards[a.i]; overlay(`<p class="muted" style="text-align:center">${esc(d.title)} · card ${a.i + 1} of ${d.cards.length}</p><div class="flash ${a.flip ? 'flip' : ''}" ${host ? 'data-fflip' : ''}><div class="flash-in"><div class="flash-face">${esc(c.f)}</div><div class="flash-face back">${esc(c.b)}</div></div></div>${host ? `<div class="row c" style="margin-top:16px"><button class="btn btn-ghost" data-fnav="-1">${icon('back')}</button><button class="btn btn-sun" data-fflip>Turn over</button><button class="btn btn-ghost" data-fnav="1">${icon('arrow')}</button><button class="btn btn-ghost" data-endact>Close</button></div>` : ''}`); return; }
      if (a.kind === 'editor' || a.kind === 'code') { overlay(`<div class="row" style="justify-content:space-between;margin-bottom:8px"><b>${a.kind === 'code' ? 'Shared code' : 'Shared document'}</b>${host ? `<span><button class="btn btn-xs btn-ghost" data-edsave>${icon('download')}Save</button> ${a.kind === 'code' ? `<button class="btn btn-xs btn-sun" data-run>${icon('play')}Run</button> ` : ''}<button class="btn btn-xs btn-ghost" data-endact>Close</button></span>` : ''}</div><textarea id="edText" class="editor" spellcheck="${a.kind !== 'code'}" style="${a.kind === 'code' ? '' : 'font-family:var(--f-b);font-size:17px'}">${esc(a.text || '')}</textarea>${a.kind === 'code' ? '<pre id="runOut" style="background:#000;color:#9FE;padding:10px;border-radius:10px;min-height:40px;white-space:pre-wrap;font:13px var(--f-m)"></pre>' : ''}`); return; }
    }
    function quizStep(op) {
      const a = S.act; if (!a || a.kind !== 'quiz') return;
      if (op === 'reveal') { a.reveal = true; const q = a.quiz.questions[a.i]; const ans = S.answers[a.id] || {}; a.scores = a.scores || {}; a.times = a.times || {}; Object.entries(ans).filter(([, m]) => m.i === a.i).forEach(([pid, m]) => { if (!(pid in a.scores)) a.scores[pid] = 0; if (m.k === q.a) { a.scores[pid]++; a.times[pid] = (a.times[pid] || 0) + m.ms; } }); }
      if (op === 'next') { a.i++; a.reveal = false; a.ends = Date.now() + (a.secs || 20) * 1000; }
      send(Object.assign({}, a, { _pick: undefined })); showAct();
      if (a.i >= a.quiz.questions.length) saveAct(a);
    }

    /* ---------- Click handling ---------- */
    async function roomClick(e) {
      const r = e.target.closest('[data-rb]');
      if (r) {
        const k = r.dataset.rb;
        if (k === 'mic' || k === 'cam') toggle(k);
        if (k === 'share') share();
        if (k === 'hand') { S.hand = !S.hand; broadcastState(); bar(); renderTiles(); if (S.hand && me.info.studentId) L.award(me.info.studentId, 2, 'Asked a question'); }
        if (k === 'board') setBoard(!S.board);
        if (k === 'react') { const m = modal({ title: 'Send a reaction', body: `<div class="row c">${[['heart', 'Love it'], ['star', 'Great'], ['check', 'Agree'], ['smile', 'Ha'], ['bulb', 'Idea'], ['trophy', 'Well done']].map(([ic, l]) => `<button class="btn btn-ghost" data-r="${ic}" aria-label="${l}">${icon(ic)}${l}</button>`).join('')}</div>` }); m.el.addEventListener('click', (ev) => { const b = ev.target.closest('[data-r]'); if (!b) return; send({ t: 'react', r: b.dataset.r, name: me.info.name }); flyReact(b.dataset.r, 'You'); m.close(); }); }
        if (['chat', 'people', 'acts', 'more'].includes(k)) drawer(k, 'toggle');
        if (k === 'leave') leave();
        return;
      }
      if (e.target.closest('[data-close-d]')) closeDrawer();
      const tile = e.target.closest('[data-tile]'); if (tile) { const tid = tile.dataset.tile; const p = tid === 'me' ? me.info : S.peers[tid]; const m = modal({ title: p.name || 'Participant', body: `<div class="list">${[['pin', S.pin === tid ? 'Unpin' : 'Pin for me'], host ? ['spot', S.spotlight === tid ? 'Remove spotlight' : 'Spotlight for everyone'] : null, host && tid !== 'me' ? ['mute', 'Mute'] : null, host && tid !== 'me' ? ['camoff', 'Turn camera off'] : null, host && tid !== 'me' ? ['remove', 'Remove from lesson'] : null].filter(Boolean).map(([k2, l]) => `<button class="btn btn-ghost btn-block" style="margin-bottom:6px" data-tm="${k2}">${l}</button>`).join('')}</div>` }); m.el.addEventListener('click', (ev) => { const b = ev.target.closest('[data-tm]'); if (!b) return; const k2 = b.dataset.tm; if (k2 === 'pin') S.pin = S.pin === tid ? null : tid; if (k2 === 'spot') { S.spotlight = S.spotlight === tid ? null : tid; send({ t: 'room', spotlight: S.spotlight === 'me' ? me.id : S.spotlight, board: S.board, groups: S.groups, timer: S.timer, rec: S.rec }); } if (['mute', 'camoff', 'remove'].includes(k2)) { send({ t: 'ctl', op: k2, to: tid }, tid); T.muteOther && k2 !== 'remove' && T.muteOther(tid, k2 === 'mute' ? 'audio' : 'video'); } m.close(); renderTiles(); }); }
      const ad = e.target.closest('[data-admit]'); if (ad) { (ad.dataset.admit === 'all' ? S.lobby.map((x) => x.id) : [ad.dataset.admit]).forEach(admit); drawer('people'); }
      const h = e.target.closest('[data-h]'); if (h) { send({ t: 'ctl', op: h.dataset.h }); if (h.dataset.h === 'lowerhands') Object.values(S.peers).forEach((p) => { p.hand = false; p.flag = null; }); if (T.muteOther && h.dataset.h !== 'lowerhands') Object.keys(S.peers).forEach((pid) => S.peers[pid].role !== 'host' && T.muteOther(pid, h.dataset.h === 'mute' ? 'audio' : 'video')); toast({ mute: 'Everyone muted', camoff: 'Cameras off', lowerhands: 'Hands lowered' }[h.dataset.h]); renderTiles(); }
      const pm = e.target.closest('[data-pm]'); if (pm) { const tiles = $(`.tile[data-id="${pm.dataset.pm}"] [data-tile]`, el); tiles && tiles.click(); }
      if (e.target.closest('[data-sample]')) { const names = DB.all('students').filter((s) => !(lesson && lesson.studentIds.includes(s.id))).slice(0, 7).map((s) => s.name); const extra = ['Sample Student A', 'Sample Student B', 'Sample Student C', 'Sample Student D', 'Sample Student E', 'Sample Student F', 'Sample Student G', 'Sample Student H', 'Sample Student I', 'Sample Student J', 'Sample Student K', 'Sample Student L']; names.concat(extra).slice(0, 19 - Object.keys(S.peers).length).forEach((n, i) => { const pid = 'sample-' + i; S.peers[pid] = { name: short(n), role: 'student', sample: true, mic: i % 3 !== 0, cam: false, hand: i === 2, flag: i === 5 ? 'stuck' : null, joined: Date.now() }; }); toast('Sample students added. They are not real and only exist on your screen.'); renderTiles(); }
      const fl = e.target.closest('[data-flag]'); if (fl) { S.flag = fl.dataset.flag || null; broadcastState(); renderTiles(); drawer('acts'); }
      const tl = e.target.closest('[data-tool]'); if (tl) tool(tl.dataset.tool);
      if (e.target.closest('[data-endact]')) { if (S.act && S.act.kind === 'timed') { const a = S.act; Object.entries(S.answers[a.id] || {}).forEach(([pid, m]) => { if (m.mark == null) return; send({ t: 'mark', q: a.q, mark: m.mark, of: a.marks }, pid); const p = S.peers[pid]; if (p && p.studentId && m.mark) L.award(p.studentId, m.mark * 2, 'Exam question marks'); }); S.timer = null; sendRoom(); } endAct(); }
      const qn = e.target.closest('[data-qnext]'); if (qn) quizStep(qn.dataset.qnext);
      const qa = e.target.closest('[data-qa]'); if (qa && S.act && !host) { const a = S.act; a._pick = +qa.dataset.qa; const hostId = Object.keys(S.peers).find((p) => S.peers[p].role === 'host'); send({ t: 'ans', id: a.id, i: a.i, k: a._pick, ms: Date.now() - (a.ends - (a.secs || 20) * 1000) }, hostId); showAct(); }
      if (e.target.closest('[data-tsend]')) { const a = S.act; const text = $('#tAns', el).value.trim(); if (!text) return toast('Write your answer first.', 'err'); a._sent = true; send({ t: 'ans', id: a.id, text }, Object.keys(S.peers).find((p) => S.peers[p].role === 'host')); showAct(); toast('Handed in'); }
      const pv = e.target.closest('[data-pv]'); if (pv) { S.act._pick = +pv.dataset.pv; send({ t: 'ans', id: S.act.id, v: +pv.dataset.pv }, Object.keys(S.peers).find((p) => S.peers[p].role === 'host')); showAct(); }
      const cv = e.target.closest('[data-cv]'); if (cv) { S.act._pick = cv.dataset.cv; S.flag = cv.dataset.cv; broadcastState(); send({ t: 'ans', id: S.act.id, v: cv.dataset.cv }, Object.keys(S.peers).find((p) => S.peers[p].role === 'host')); showAct(); renderTiles(); }
      if (e.target.closest('[data-spin]')) { const a = S.act; const n = a.names.length; const pickI = Math.floor(Math.random() * n); const seg = 360 / n; a.angle = (a.angle || 0) - ((a.angle || 0) % 360) + 360 * 6 + (360 - (pickI * seg + seg / 2)); a.pick = a.names[pickI]; a.done = false; send(a); showAct(); }
      if (e.target.closest('[data-fflip]')) { S.act.flip = !S.act.flip; send(S.act); showAct(); }
      const fn = e.target.closest('[data-fnav]'); if (fn) { const a = S.act; a.i = Math.max(0, Math.min(a.deck.cards.length - 1, a.i + +fn.dataset.fnav)); a.flip = false; send(a); showAct(); }
      if (e.target.closest('[data-run]')) { const out = $('#runOut', el); const logs = []; try { const res = new Function('console', $('#edText', el).value)({ log: (...a) => logs.push(a.map(String).join(' ')) }); if (res !== undefined) logs.push(String(res)); } catch (er) { logs.push('Error: ' + er.message); } out.textContent = logs.join('\n') || '(no output)'; }
      if (e.target.closest('[data-edsave]')) { download((S.act.kind === 'code' ? 'code' : 'document') + '-' + TB.isoDay(new Date()) + (S.act.kind === 'code' ? '.js' : '.txt'), $('#edText', el).value); }
      if (e.target.closest('[data-savepreset]') && group) { await DB.patch('groups', group.id, { presetTools: S.tools }); toast('Saved for ' + L.groupName(group)); }
      const mo = e.target.closest('[data-more]'); if (mo) more(mo.dataset.more);
    }
    el.addEventListener('submit', (e) => {
      if (e.target.id !== 'cForm') return; e.preventDefault(); const ta = $('#cIn', el); const text = ta.value.trim(); if (!text) return; ta.value = '';
      S.chat.push({ from: me.info.name, text, at: Date.now(), seen: true }); send({ t: 'chat', name: me.info.name, text }); drawer('chat');
    });
    el.addEventListener('keydown', (e) => { if (e.target.id === 'cIn' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#cForm', el).requestSubmit(); } });
    el.addEventListener('change', async (e) => {
      if (e.target.id === 'cFile') { const f = e.target.files[0]; if (!f) return; if (f.size > 8e6) return toast('Files up to 8 MB.', 'err'); const url = await shareFile(f); const file = { name: f.name, url }; S.chat.push({ from: me.info.name, text: '', file, at: Date.now(), seen: true }); send({ t: 'chat', name: me.info.name, text: '', file }); drawer('chat'); }
      if (e.target.dataset.tt) { const k = e.target.dataset.tt; S.tools = e.target.checked ? [...new Set(S.tools.concat(k))] : S.tools.filter((x) => x !== k); drawer('acts'); }
      if (e.target.dataset.h2 === 'waiting') { S.waitingOn = e.target.checked; sendRoom(); }
      if (e.target.dataset.h2 === 'lock') { S.locked = e.target.checked; sendRoom(); toast(S.locked ? 'Room locked. Nobody new can join.' : 'Room unlocked'); }
      const mk = e.target.dataset.mk; if (mk && S.act) { S.answers[S.act.id][mk].mark = e.target.value === '' ? null : +e.target.value; }
    });
    el.addEventListener('input', (e) => {
      if (e.target.id === 'edText' && S.act) { S.act.text = e.target.value; clearTimeout(S._edt); S._edt = setTimeout(() => send({ t: 'ed', kind: S.act.kind, text: S.act.text }), 120); }
      if (e.target.id === 'notesTa') S.notes = e.target.value;
    });

    function tool(k) {
      const names = () => [me.info.name, ...Object.values(S.peers).filter((p) => p.role !== 'host').map((p) => p.name)].filter((n, i) => i > 0 || !host);
      if (k === 'whiteboard') { setBoard(true); return; }
      if (k === 'graph') { setBoard(true); return; }
      if (k === 'quiz') { const qs = DB.all('quizzes').filter((q) => subject === 'Staff' || q.subject === subject).concat(DB.all('quizzes').filter((q) => q.subject !== subject)); const m = modal({ title: 'Start a live quiz', body: `<form class="form" style="grid-template-columns:1fr">${field({ name: 'q', label: 'Quiz', type: 'select', opts: qs.map((q) => [q.id, `${q.title} (${q.questions.length})`]) })}${field({ name: 'secs', label: 'Seconds per question', type: 'select', opts: [10, 20, 30, 45, 60], value: 20 })}<button class="btn">Start</button><a class="link small" href="#/staff/library" target="_blank">Write a new quiz</a></form>` }); m.body.addEventListener('submit', (ev) => { ev.preventDefault(); const f = formData(ev.target); m.close(); startAct({ kind: 'quiz', quiz: DB.get('quizzes', f.q), i: 0, secs: +f.secs, ends: Date.now() + f.secs * 1000, scores: {}, times: {} }); }); }
      if (k === 'timed') { const m = modal({ title: 'Timed exam question', body: `<form class="form">${field({ name: 'q', label: 'Question', type: 'textarea', req: true, full: true })}${field({ name: 'marks', label: 'Marks', type: 'select', opts: [1, 2, 3, 4, 5, 6, 8, 9, 12], value: 4 })}${field({ name: 'mins', label: 'Minutes', type: 'select', opts: [2, 3, 5, 8, 10, 15, 20], value: 5 })}<div class="actions"><button class="btn">Start the clock</button></div></form>` }); m.body.addEventListener('submit', (ev) => { ev.preventDefault(); const f = formData(ev.target); m.close(); startAct({ kind: 'timed', q: f.q, marks: +f.marks, ends: Date.now() + f.mins * 60e3 }); S.timer = Date.now() + f.mins * 60e3; sendRoom(); }); }
      if (k === 'poll') { const m = modal({ title: 'Quick poll', body: `<form class="form" style="grid-template-columns:1fr">${field({ name: 'q', label: 'Question', req: true })}${field({ name: 'o', label: 'Options, one per line', type: 'textarea', value: 'Yes\nNo\nNot sure', req: true })}<button class="btn">Ask</button></form>` }); m.body.addEventListener('submit', (ev) => { ev.preventDefault(); const f = formData(ev.target); m.close(); startAct({ kind: 'poll', q: f.q, opts: f.o.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 6) }); }); }
      if (k === 'confidence') startAct({ kind: 'confidence' });
      if (k === 'spinner') { const n = names(); if (n.length < 2) { toast('The spinner needs at least two students in the room.', 'info'); } startAct({ kind: 'spinner', names: n.length >= 2 ? n : ['Student 1', 'Student 2', 'Student 3'], angle: 0 }); }
      if (k === 'flashcards') { const m = modal({ title: 'Flashcards', body: `<form class="form" style="grid-template-columns:1fr">${field({ name: 'd', label: 'Deck', type: 'select', opts: DB.all('decks').map((d) => [d.id, d.title]) })}<button class="btn">Show</button></form>` }); m.body.addEventListener('submit', (ev) => { ev.preventDefault(); m.close(); startAct({ kind: 'flash', deck: DB.get('decks', formData(ev.target).d), i: 0, flip: false }); }); }
      if (k === 'editor' || k === 'code') startAct({ kind: k, text: k === 'code' ? '// Write JavaScript here, then press Run\nconsole.log(2 + 2);' : '' });
      if (k === 'timer') { const m = modal({ title: 'Timer', body: `<div class="row c">${[1, 2, 3, 5, 10, 15, 20].map((n) => `<button class="btn btn-ghost" data-tm="${n}">${n} min</button>`).join('')}</div>` }); m.el.addEventListener('click', (ev) => { const b = ev.target.closest('[data-tm]'); if (!b) return; S.timer = Date.now() + b.dataset.tm * 60e3; sendRoom(); topbar(); m.close(); }); }
      if (k === 'annotate') annotate();
      if (k === 'breakout') breakouts();
    }
    async function annotate() {
      const m = modal({ title: 'Open a worksheet', body: `<p class="small muted">Choose a PDF or an image. It opens on the board so everyone can write on it.</p><input type="file" accept="application/pdf,image/*" id="wsF"><div id="wsPages" class="row" style="margin-top:12px"></div>` });
      $('#wsF', m.el).addEventListener('change', async (ev) => {
        const f = ev.target.files[0]; if (!f) return;
        setBoard(true);
        if (f.type.startsWith('image/')) { const src = await shareFile(f); wb.setImage(src, !wb.isEmpty()); m.close(); return; }
        try {
          await window.loadScript(PDFJS + 'pdf.min.js'); window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js';
          const pdf = await window.pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise;
          $('#wsPages', m.el).innerHTML = Array.from({ length: Math.min(pdf.numPages, 30) }, (_, i) => `<button class="btn btn-xs btn-ghost" data-pp="${i + 1}">Page ${i + 1}</button>`).join('');
          m.el.addEventListener('click', async (e2) => { const b = e2.target.closest('[data-pp]'); if (!b) return; b.disabled = true; const page = await pdf.getPage(+b.dataset.pp); const vp = page.getViewport({ scale: 1.6 }); const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', .82)); const src = await shareFile(new File([blob], 'page.jpg', { type: 'image/jpeg' })); wb.setImage(src, !wb.isEmpty()); toast(`Page ${b.dataset.pp} is on the board`); });
        } catch (er) { toast('That PDF could not be opened.', 'err'); }
      });
    }
    function breakouts() {
      const studs = Object.entries(S.peers).filter(([, p]) => p.role !== 'host');
      if (S.groups) { const m = modal({ title: 'Breakout rooms', body: `<p>Breakouts are running. ${S.visiting ? 'You are visiting group ' + S.visiting + '.' : ''}</p><div class="row">${[...new Set(Object.values(S.groups))].sort().map((g) => `<button class="btn btn-ghost btn-sm" data-visit="${g}">Visit group ${g}</button>`).join('')}<button class="btn btn-ghost btn-sm" data-visit="">See everyone</button></div><button class="btn btn-danger btn-block" data-closebo style="margin-top:14px">Bring everyone back</button>` }); m.el.addEventListener('click', (ev) => { const v = ev.target.closest('[data-visit]'); if (v) { S.visiting = v.dataset.visit || null; me.info.visiting = S.visiting; send({ t: 'st', name: me.info.name, role: 'host', visiting: S.visiting, mic: S.mic, cam: S.cam }); m.close(); renderTiles(); } if (ev.target.closest('[data-closebo]')) { S.groups = null; S.visiting = null; sendRoom(); m.close(); renderTiles(); topbar(); toast('Everyone is back together'); } }); return; }
      if (studs.length < 2) { toast('Breakouts need at least two students in the room.', 'info'); return; }
      const m = modal({ title: 'Breakout rooms', body: `<form class="form" style="grid-template-columns:1fr">${field({ name: 'n', label: 'Number of groups', type: 'select', opts: [2, 3, 4, 5].filter((n) => n <= studs.length), value: 2 })}${field({ name: 'how', label: 'Split', type: 'select', opts: [['auto', 'Randomly'], ['manual', 'Let me choose']] })}<div id="boMan"></div>${field({ name: 'mins', label: 'Time limit', type: 'select', opts: [[0, 'No limit'], [5, '5 minutes'], [10, '10 minutes'], [15, '15 minutes']] })}<button class="btn">Open breakout rooms</button></form>` });
      const man = () => { const f = formData(m.body.querySelector('form')); $('#boMan', m.el).innerHTML = f.how === 'manual' ? studs.map(([pid, p]) => `<div class="row" style="justify-content:space-between"><span>${esc(p.name)}</span><select name="g_${pid}" style="width:auto;min-height:36px">${Array.from({ length: +f.n }, (_, i) => `<option>${i + 1}</option>`).join('')}</select></div>`).join('') : ''; };
      m.body.addEventListener('change', man);
      m.body.addEventListener('submit', (ev) => { ev.preventDefault(); const f = formData(ev.target); const groups = {}; const sh = studs.map((x) => x).sort(() => Math.random() - .5); sh.forEach(([pid, p], i) => { groups[p.studentId || p.userId || pid] = f.how === 'manual' ? +f['g_' + pid] : (i % +f.n) + 1; }); S.groups = groups; if (+f.mins) S.timer = Date.now() + f.mins * 60e3; sendRoom(); m.close(); renderTiles(); topbar(); toast(`${f.n} breakout rooms open`); });
    }
    async function more(k) {
      if (k === 'captions') captions(!S.captions);
      if (k === 'record') record();
      if (k === 'share') share();
      if (k === 'react') $('[data-rb=react]', el).click();
      if (k === 'mirror') { S.mirror = !S.mirror; renderTiles(); }
      if (k === 'hideself') { S.hideSelf = !S.hideSelf; renderTiles(); }
      if (k === 'notes') { drawer('notes'); return; }
      if (k === 'transcript') { if (!S.transcript.length) toast('No transcript yet. Turn on live captions first.', 'info'); else download('transcript-' + TB.isoDay(new Date()) + '.txt', `${title}\n${new Date().toLocaleString('en-GB')}\n\n${S.transcript.join('\n')}`); }
      if (k === 'invite') { const link = location.origin + location.pathname + '#/' + (lesson ? 'class/' : 'meet/') + id; navigator.clipboard.writeText(link).then(() => toast('Link copied'), () => toast(link, 'info', 8000)); }
      if (k === 'full') { if (document.fullscreenElement) document.exitFullscreen(); else el.requestFullscreen && el.requestFullscreen().catch(() => toast('Full screen is not available here.', 'info')); }
      if (k === 'effects') { const m = modal({ title: 'Background and effects', body: `<div class="bg-opts">${[['none', 'None'], ['blur', 'Blur']].map(([k2, l]) => `<button data-fx="${k2}" aria-pressed="${S.effect === k2}" style="background:#2B1048;color:#fff">${l}</button>`).join('')}${brandBackgrounds().map(([l, src]) => `<button data-fx="image" data-src="${src}" aria-label="${l}" aria-pressed="${S.bgSrc === src}" style="background-image:url('${src}')"></button>`).join('')}</div><label class="row" style="margin-top:14px"><input type="checkbox" id="fxNoise" ${S.noise ? 'checked' : ''} style="width:20px;height:20px"> Reduce background noise</label>` }); m.el.addEventListener('click', (ev) => { const b = ev.target.closest('[data-fx]'); if (!b) return; $$('[data-fx]', m.el).forEach((x) => x.setAttribute('aria-pressed', x === b)); applyEffect(b.dataset.fx, b.dataset.src); }); m.el.addEventListener('change', (ev) => { if (ev.target.id === 'fxNoise') { S.noise = ev.target.checked; local.getAudioTracks().forEach((t) => t.applyConstraints({ noiseSuppression: S.noise }).catch(() => {})); T.noise && T.noise(S.noise).catch(() => {}); } }); }
      if (S.drawer === 'more') drawer('more');
    }
    const ro = new ResizeObserver(() => renderTiles()); setTimeout(() => { const st = $('#stage', el); st && ro.observe(st); }, 500);
    window.addEventListener('hashchange', function h() { if (!el.isConnected || !location.hash.startsWith('#/' + (lesson ? 'class' : 'meet'))) { window.removeEventListener('hashchange', h); if (T) { try { finish(); } catch (e) {} } } });
    return el;
  }

  async function shareFile(f) {
    if (DB.mode === 'live') { const data = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); }); const res = await DB.call('upload', { name: f.name, data }); return res.url; }
    return new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
  }

  route('/class/:id', ({ params }) => openRoom({ kind: 'lesson', id: params.id }), { area: 'room', title: 'Classroom' });
  route('/meet/:id', ({ params }) => openRoom({ kind: 'meet', id: params.id }), { area: 'room', title: 'Meeting' });
  window.Classroom = { shareFile };
})();
