function sanitizeInput(value) {
  return value.replace(/\D/g, '');
}

function validateBase(base12) {
  if (base12.length < 12) return { valid: false, message: 'Digite exatamente 12 números para gerar um EAN-13.' };
  if (base12.length > 12) return { valid: false, message: 'Use apenas os 12 primeiros dígitos. O 13º será calculado automaticamente.' };
  return { valid: true };
}

function calculateEAN13CheckDigit(base12) {
  const digits = base12.split('').map(Number);
  const sum = digits.reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 1 : 3), 0);
  return (10 - (sum % 10)) % 10;
}

function generateEAN13(base12) {
  return base12 + calculateEAN13CheckDigit(base12);
}

function incrementBase(base12) {
  const result = (BigInt(base12) + 1n).toString();
  if (result.length > 12) return null;
  return result.padStart(12, '0');
}

function generateSequence(base12, quantity) {
  const codes = [];
  let current = base12;
  for (let i = 0; i < quantity; i++) {
    if (!current) return { error: 'A sequência ultrapassou o limite de 12 dígitos.' };
    codes.push(generateEAN13(current));
    if (i < quantity - 1) current = incrementBase(current);
  }
  return { codes };
}

function formatPlainText(codes) { return codes.join('\n'); }
function formatExcel(codes)     { return codes.map(c => `="${c}"`).join('\n'); }

function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;opacity:0';
  document.body.appendChild(ta);
  ta.focus(); ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
  return Promise.resolve();
}

function downloadTxt(text) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url  = URL.createObjectURL(blob);
  const a    = Object.assign(document.createElement('a'), { href: url, download: 'codigos-ean13.txt' });
  a.click();
  URL.revokeObjectURL(url);
}

function showError(msg) {
  document.getElementById('error-text').textContent = msg;
  document.getElementById('error-box').classList.add('visible');
}

function clearError() {
  document.getElementById('error-text').textContent = '';
  document.getElementById('error-box').classList.remove('visible');
}

function updateOutput(text) {
  document.getElementById('output').value = text;
  const badge = document.getElementById('code-count');
  if (!text) { badge.style.display = 'none'; badge.textContent = ''; return; }
  const lines = text.split('\n').filter(l => l.trim()).length;
  badge.style.display = 'inline-flex';
  badge.textContent = `${lines.toLocaleString('pt-BR')} código${lines !== 1 ? 's' : ''}`;
}

let lastCodes = [];

function renderOutput() {
  if (!lastCodes.length) return;
  const format = document.querySelector('input[name="format"]:checked').value;
  updateOutput(format === 'excel' ? formatExcel(lastCodes) : formatPlainText(lastCodes));
}

document.getElementById('btn-generate').addEventListener('click', () => {
  clearError();

  const base12 = sanitizeInput(document.getElementById('base-input').value);
  document.getElementById('base-input').value = base12;

  const v = validateBase(base12);
  if (!v.valid) { showError(v.message); return; }

  const rawQty = document.getElementById('qty-input').value.trim();
  const qty    = parseInt(rawQty, 10);
  if (!rawQty || isNaN(qty) || qty < 1) { showError('Informe uma quantidade válida.'); return; }
  if (qty > 10000) { showError('O limite máximo é de 10.000 códigos por vez.'); return; }

  const result = generateSequence(base12, qty);
  if (result.error) { showError(result.error); return; }

  lastCodes = result.codes;
  renderOutput();
});

document.querySelectorAll('input[name="format"]').forEach(r => r.addEventListener('change', renderOutput));

document.getElementById('base-input').addEventListener('input', e => {
  const clean = sanitizeInput(e.target.value);
  if (e.target.value !== clean) e.target.value = clean;
});

document.getElementById('btn-copy').addEventListener('click', () => {
  const text = document.getElementById('output').value;
  if (!text) return;
  copyToClipboard(text).then(() => {
    const btn = document.getElementById('btn-copy');
    const orig = btn.textContent;
    btn.textContent = '✓ Copiado!';
    setTimeout(() => { btn.textContent = orig; }, 2000);
  });
});

document.getElementById('btn-clear').addEventListener('click', () => {
  document.getElementById('base-input').value = '';
  document.getElementById('qty-input').value  = '1';
  lastCodes = [];
  updateOutput('');
  clearError();
  document.querySelector('input[name="format"][value="plain"]').checked = true;
});

document.getElementById('btn-download').addEventListener('click', () => {
  const text = document.getElementById('output').value;
  if (text) downloadTxt(text);
});

document.getElementById('toggle-explain').addEventListener('click', () => {
  const body = document.getElementById('explain-body');
  const btn  = document.getElementById('toggle-explain');
  const open = body.classList.toggle('visible');
  btn.setAttribute('aria-expanded', open);
  btn.classList.toggle('open', open);
});
