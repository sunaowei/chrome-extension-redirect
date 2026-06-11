const api = typeof browser !== 'undefined' ? browser : chrome;
let rules = [];

async function loadRules() {
  const { rules: stored } = await api.storage.local.get('rules');
  rules = stored || [];
  renderRules();
}

async function saveRules() {
  await api.storage.local.set({ rules });
  renderRules();
}

function renderRules() {
  const list = document.getElementById('rule-list');

  if (rules.length === 0) {
    list.innerHTML = '<div class="empty-state">暂无规则，请在下方添加</div>';
    return;
  }

  list.innerHTML = rules.map((r, i) => `
    <div class="rule-item" data-index="${i}">
      <div class="rule-info">
        <div class="rule-source">${r.sourceIP}</div>
        <div class="rule-target">${r.proxyType.toUpperCase()} → ${r.proxyHost}:${r.proxyPort}</div>
      </div>
      <div class="rule-actions">
        <label class="toggle">
          <input type="checkbox" ${r.enabled ? 'checked' : ''} data-index="${i}" class="toggle-input">
          <span class="toggle-slider"></span>
        </label>
        <button class="btn-delete" data-index="${i}" title="删除">✕</button>
      </div>
    </div>
  `).join('');

  // Bind toggle events
  list.querySelectorAll('.toggle-input').forEach(el => {
    el.addEventListener('change', (e) => {
      const idx = parseInt(e.target.dataset.index);
      rules[idx].enabled = e.target.checked;
      saveRules();
    });
  });

  // Bind delete events
  list.querySelectorAll('.btn-delete').forEach(el => {
    el.addEventListener('click', (e) => {
      const idx = parseInt(e.target.dataset.index);
      rules.splice(idx, 1);
      saveRules();
    });
  });
}

function addRule() {
  const sourceIP = document.getElementById('source-ip').value.trim();
  const proxyType = document.getElementById('proxy-type').value;
  const proxyHost = document.getElementById('proxy-host').value.trim();
  const proxyPort = document.getElementById('proxy-port').value.trim();

  if (!sourceIP || !proxyHost || !proxyPort) {
    alert('请填写所有字段');
    return;
  }

  rules.push({
    id: Date.now().toString(),
    sourceIP,
    proxyType,
    proxyHost,
    proxyPort,
    enabled: true,
  });

  saveRules();

  // Clear form
  document.getElementById('source-ip').value = '';
  document.getElementById('proxy-host').value = '';
  document.getElementById('proxy-port').value = '';
}

document.getElementById('add-btn').addEventListener('click', addRule);

loadRules();
