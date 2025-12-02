const elMessages = document.getElementById('messages');
const elForm = document.getElementById('form');
const elText = document.getElementById('text');
const elSend = document.getElementById('send');
const elSession = document.getElementById('session');

function genId() {
  const s = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  return 'sess-' + s;
}

const sessionId = localStorage.getItem('chat_session_id') || (function(){ const v = genId(); localStorage.setItem('chat_session_id', v); return v; })();
elSession.textContent = sessionId;

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
}

function renderMessage(role, text) {
  const div = document.createElement('div');
  div.className = 'msg ' + role;
  div.innerHTML = '<div class="bubble">' + escapeHtml(text) + '</div>';
  elMessages.appendChild(div);
  elMessages.scrollTop = elMessages.scrollHeight;
}

function setLoading(loading) {
  elSend.disabled = loading;
  elSend.textContent = loading ? '...' : 'Enviar';
}

function extractText(data) {
  if (!data) return '';
  if (typeof data === 'string') return data;
  if (data.output) return String(data.output);
  if (data.text) return String(data.text);
  if (data.result) return String(data.result);
  if (data.raw) return String(data.raw);
  try { return JSON.stringify(data); } catch { return ''; }
}

elForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const t = elText.value.trim();
  if (!t) return;
  renderMessage('user', t);
  elText.value = '';
  setLoading(true);
  try {
    const resp = await fetch('/api/message', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: t, session_id: sessionId }) });
    const json = await resp.json();
    const m = extractText(json && json.data);
    renderMessage('agent', m || 'Sem resposta');
  } catch (err) {
    renderMessage('agent', 'Erro ao enviar mensagem');
  } finally {
    setLoading(false);
  }
});

renderMessage('agent', 'Olá! Como posso ajudar você hoje?');

