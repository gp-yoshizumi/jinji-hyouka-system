/* 見積もり依頼フォーム。受付側（Apps Script ウェブアプリ）の URL を、公開後にここへ入れる */
const ENDPOINT = 'https://script.google.com/macros/s/AKfycbzjKkMyyA4I-zQTaKUBMhtFb-taD4z_k7wHKIdLqPu-eh5SpuMcVXsEJmDfBfisOaoG/exec';

const FREE_DOMAINS = ['gmail.com', 'googlemail.com', 'yahoo.co.jp', 'yahoo.com', 'yahoo.ne.jp', 'ymail.ne.jp', 'ymail.com',
  'hotmail.com', 'hotmail.co.jp', 'outlook.com', 'outlook.jp', 'live.jp', 'live.com', 'msn.com',
  'icloud.com', 'me.com', 'mac.com', 'aol.com', 'proton.me', 'protonmail.com', 'gmx.com',
  'docomo.ne.jp', 'ezweb.ne.jp', 'au.com', 'softbank.ne.jp', 'i.softbank.jp',
  'vodafone.ne.jp', 'ymobile.ne.jp', 'rakuten.jp', 'rakumail.jp'];
const RETRY = '送信できませんでした。時間をおいて再度お試しください。';

const form = document.getElementById('estimate'), msg = document.getElementById('msg'), send = document.getElementById('send');
const show = (text, bad) => { msg.textContent = text; msg.className = 'msg' + (bad ? ' bad' : ''); msg.hidden = false; };
const mailError = v => {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'メールアドレスの形式が正しくありません。';
  const d = v.toLowerCase().split('@')[1];
  if (FREE_DOMAINS.some(x => d === x || d.endsWith('.' + x))) return 'フリーメールアドレスはお受けしておりません。勤務先のメールアドレスをご記入ください。';
  return '';
};

// 受付側の用意ができるまでは、書き始める前に知らせる
if (!ENDPOINT) document.getElementById('ready').hidden = false;

function check() {
  let first = null;
  const mark = (box, text) => {
    const e = box.querySelector('.err');
    e.textContent = text; e.hidden = !text;
    box.querySelectorAll('input,select').forEach(i => { if (text) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); });
    if (text && !first) first = box.querySelector('input,select');
  };
  form.querySelectorAll('[data-need]').forEach(box => {
    const n = box.dataset.need, el = form.elements[n], v = n === 'agree' ? (el.checked ? 'はい' : '') : el.value.trim();
    mark(box, !v ? box.dataset.say : n === 'email' ? mailError(v) : '');
  });
  return first;
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  const bad = check();
  if (bad) { show('ご記入いただきたい欄があります。赤い文字の案内をご確認ください。', true); bad.focus(); return; }
  if (!ENDPOINT) { show('入力内容に問題はありません。ただし、受付の準備中のため、まだ送信はされていません。', true); return; }
  const data = Object.fromEntries(new FormData(form));
  data.agree = form.elements.agree.checked;
  send.disabled = true; show('送信しています。そのままお待ちください。');
  try {
    // Apps Script は text/plain で送ると、別のサイトからでも受け取れる
    const res = await (await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) })).json();
    if (res.ok) { form.reset(); show('見積もり作成のご依頼を受け付けました。担当者から、秘密保持契約の締結についてご連絡します。'); }
    else show(res.message || RETRY, true);
  } catch { show(RETRY, true); }
  send.disabled = false;
});
