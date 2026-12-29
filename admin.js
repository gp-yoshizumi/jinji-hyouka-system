/* 紹介コードの管理ページ。パスワードの確認と登録は、すべて受付側（Apps Script）で行う */
const ENDPOINT = 'https://script.google.com/macros/s/AKfycbzjKkMyyA4I-zQTaKUBMhtFb-taD4z_k7wHKIdLqPu-eh5SpuMcVXsEJmDfBfisOaoG/exec';
const RETRY = '通信できませんでした。時間をおいて再度お試しください。';
const KEY = 'jinji-hyouka-admin'; // 合い鍵の置き場所（タブを閉じると消える）

const $ = id => document.getElementById(id);
const form = $('codeForm');
let codes = [], editing = '';

const say = (el, text, bad) => { el.textContent = text; el.className = 'msg' + (bad ? ' bad' : ''); el.hidden = !text; };
const today = () => new Date().toLocaleDateString('sv-SE'); // 2026-12-29 の形

async function call(action, data = {}) {
  try {
    const res = await (await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...data, action, token: sessionStorage.getItem(KEY) || '' }) })).json();
    if (res.login) showLogin(res.message);
    return res;
  } catch { return { ok: false, message: RETRY }; }
}
// 処理が終わるまで、二重に押せないようにする
async function busy(fn) {
  const all = [...document.querySelectorAll('button')];
  all.forEach(b => b.disabled = true);
  try { await fn(); } finally { document.querySelectorAll('button').forEach(b => b.disabled = false); }
}

function showLogin(text = '') {
  sessionStorage.removeItem(KEY);
  codes = []; render(); reset();
  $('login').hidden = false; $('manage').hidden = $('logout').hidden = true;
  say($('loginMsg'), text, true); $('password').focus();
}
function showManage(list) {
  codes = list; render(); reset();
  $('login').hidden = true; $('manage').hidden = $('logout').hidden = false;
}

function reset() {
  editing = ''; form.reset(); form.elements.date.value = today();
  $('formTitle').textContent = '新しく登録する'; $('save').textContent = '登録する'; $('cancel').hidden = true;
}

function render() {
  $('count').textContent = codes.length ? codes.length + '件' : '';
  $('empty').hidden = !!codes.length; $('table').hidden = !codes.length;
  $('rows').replaceChildren(...[...codes].sort((a, b) => b.date.localeCompare(a.date)).map(c => {
    const tr = document.createElement('tr');
    for (const [label, v] of [['設定日', c.date.replaceAll('-', '/')], ['会社名', c.company], ['担当者名', c.person], ['メールアドレス', c.email], ['紹介コード', c.code]]) {
      const td = document.createElement('td'); td.dataset.l = label; td.textContent = v;
      if (label === '紹介コード') td.className = 'code';
      tr.append(td);
    }
    const td = document.createElement('td'); td.className = 'ops';
    for (const [text, fn] of [['直す', () => edit(c)], ['削除', () => remove(c)]]) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.setAttribute('aria-label', c.code + 'を' + (text === '削除' ? '削除する' : '直す')); b.onclick = fn; td.append(b);
    }
    tr.append(td); return tr;
  }));
}

function edit(c) {
  editing = c.id;
  for (const k of ['date', 'company', 'person', 'email', 'code']) form.elements[k].value = c[k];
  $('formTitle').textContent = '登録内容を直す'; $('save').textContent = '直した内容で保存する'; $('cancel').hidden = false;
  say($('codeMsg'), ''); form.scrollIntoView(); form.elements.company.focus({ preventScroll: true });
}

const remove = c => confirm(`${c.company}の紹介コード「${c.code}」を削除しますか。\n削除すると、このコードは申請フォームで使えなくなります。`) && busy(async () => {
  const res = await call('remove', { id: c.id });
  if (res.ok) { codes = res.codes; render(); if (editing === c.id) reset(); }
  if (!res.login) say($('codeMsg'), res.ok ? `紹介コード「${c.code}」を削除しました。` : res.message, !res.ok);
});

$('loginForm').addEventListener('submit', e => {
  e.preventDefault();
  busy(async () => {
    say($('loginMsg'), '確認しています。');
    const res = await call('login', { password: $('password').value });
    $('password').value = '';
    if (!res.ok) { say($('loginMsg'), res.message || RETRY, true); return; }
    sessionStorage.setItem(KEY, res.token); say($('loginMsg'), ''); say($('codeMsg'), ''); showManage(res.codes);
  });
});

form.addEventListener('submit', e => {
  e.preventDefault();
  const v = Object.fromEntries([...new FormData(form)].map(([k, x]) => [k, x.trim()]));
  const lack = [['date', '設定日'], ['company', '会社名'], ['person', '担当者名'], ['email', 'メールアドレス'], ['code', '紹介コード']].find(([k]) => !v[k]);
  if (lack) { say($('codeMsg'), `「${lack[1]}」をご記入ください。`, true); form.elements[lack[0]].focus(); return; }
  busy(async () => {
    say($('codeMsg'), '保存しています。');
    const res = await call('save', { ...v, id: editing });
    if (res.login) return;
    if (!res.ok) { say($('codeMsg'), res.message || RETRY, true); return; }
    const was = editing; codes = res.codes; render(); reset();
    say($('codeMsg'), was ? '直した内容を保存しました。' : '紹介コードを登録しました。申請フォームですぐに使えます。');
  });
});

// 読みまちがえやすい 0・O・1・I・L は使わない
$('make').onclick = () => {
  const s = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', max = 256 - 256 % s.length; let t = '';
  while (t.length < 8) { const n = crypto.getRandomValues(new Uint8Array(1))[0]; if (n < max) t += s[n % s.length]; }
  form.elements.code.value = t.slice(0, 4) + '-' + t.slice(4);
};
$('cancel').onclick = () => { reset(); say($('codeMsg'), ''); };
$('logout').onclick = () => busy(async () => { await call('logout'); showLogin(); });

reset();
if (sessionStorage.getItem(KEY)) busy(async () => { const res = await call('list'); if (res.ok) showManage(res.codes); else if (!res.login) say($('loginMsg'), res.message, true); });
