const el = id => document.getElementById(id);
const screenButton = el('fullscreen');
if (document.fullscreenEnabled && !matchMedia('(display-mode: standalone)').matches) {
  screenButton.hidden = false;
  document.addEventListener('fullscreenchange', () => {
    screenButton.textContent = document.fullscreenElement ? '원래 크기로' : '화면 확대';
  });
  screenButton.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      el('notice').textContent = '화면을 확대할 수 없습니다. Chrome에서 스마트 오더 앱을 설치해 주세요.';
    }
  };
}
const won = value => value.toLocaleString('ko-KR') + '원';
const cart = new Map();
let catalog = [], revision = -1, loading;
let currentCategory = '';

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function change(id, delta) {
  const qty = Math.min(99, (cart.get(id) || 0) + delta);
  if (qty > 0) cart.set(id, qty);
  else cart.delete(id);
  renderCart();
  if (!cart.size) showMenu();
}
function drawMenu() {
  const groupOf = p => p.category?.trim() || '기타';
  const groups = [...new Set(catalog.map(groupOf))];
  if (!groups.includes(currentCategory)) currentCategory = '';
  el('categories').replaceChildren(...['', ...groups].map(group => {
    const tab = element('button', group || '전체');
    tab.setAttribute('aria-pressed', String(group === currentCategory));
    tab.onclick = () => {
      currentCategory = group;
      drawMenu();
      renderCart();
      el('categories').querySelector('[aria-pressed=true]').focus();
    };
    return tab;
  }));
  const visible = catalog.filter(p => !currentCategory || groupOf(p) === currentCategory);
  el('products').replaceChildren(...visible.map(p => {
    const button = element('button', undefined, 'tile');
    button.dataset.id = p.id;
    button.setAttribute('aria-label', p.name + ' ' + won(p.price) + ' 담기');
    const photo = p.image ? element('img') : element('span', '사진 준비 중', 'placeholder');
    if (p.image) {photo.src = p.image; photo.alt = '';}
    const info = element('span', undefined, 'tile-info');
    info.append(element('b', p.name), element('strong', won(p.price)));
    button.append(photo, info, element('span', '+', 'plus'));
    button.onclick = () => change(p.id, 1);
    return button;
  }));
  el('emptyMenu').hidden = catalog.length > 0;
  el('emptyMenu').textContent = '등록된 메뉴가 없습니다.';
}
function renderCart() {
  const active = document.activeElement;
  const focusKey = active?.dataset.step;
  const lines = [], receipt = [], quickItems = [];
  let count = 0, total = 0;
  for (const p of catalog) {
    const qty = cart.get(p.id);
    if (!qty) continue;
    count += qty;
    const subtotal = p.price * qty;
    total += subtotal;
    const row = element('div', undefined, 'basket-row');
    const top = element('div', undefined, 'basket-top');
    top.append(element('b', p.name), element('strong', won(subtotal)));
    if (p.image) {
      const thumb = element('img');
      thumb.src = p.image;
      thumb.alt = '';
      row.append(thumb);
    }
    const controls = element('div', undefined, 'controls');
    for (const delta of [-1, 1]) {
      const button = element('button', delta < 0 ? '−' : '+');
      button.setAttribute('aria-label', p.name + (delta < 0 ? ' 수량 줄이기' : ' 수량 늘리기'));
      button.dataset.step = p.id + ':' + delta;
      button.disabled = delta > 0 && qty === 99;
      button.onclick = () => change(p.id, delta);
      if (delta > 0) controls.append(element('span', qty));
      controls.append(button);
    }
    row.append(top, controls);
    lines.push(row);
    const quickItem = element('button', p.name + ' × ' + qty);
    quickItem.onclick = () => {
      showStep(1);
      row.scrollIntoView({block:'center'});
    };
    quickItems.push(quickItem);
    const line = element('div', undefined, 'receipt-line');
    line.append(element('span', p.name + ' × ' + qty), element('b', won(subtotal)));
    receipt.push(line);
  }
  el('lines').replaceChildren(...lines);
  el('quickCart').replaceChildren(...quickItems);
  el('quickCart').hidden = !count || el('menu').hidden;
  el('receipt').replaceChildren(...receipt);
  for (const tile of el('products').children) {
    const qty = cart.get(tile.dataset.id) || 0;
    tile.classList.toggle('chosen', qty > 0);
    tile.lastElementChild.textContent = qty || '+';
    tile.disabled = qty === 99;
  }
  if (focusKey) el('lines').querySelector('[data-step="'+focusKey+'"]')?.focus();
  el('reset').disabled = el('openCart').disabled = !count;
  el('checkout').disabled = !count;
  el('count').textContent = count + '개';
  el('total').textContent = el('amount').textContent = won(total);
}
function showStep(step) {
  el('quickCart').hidden = step !== 0 || !cart.size;
  document.querySelectorAll('.steps li').forEach((item, index) => {
    if (index === step) item.setAttribute('aria-current', 'step');
    else item.removeAttribute('aria-current');
  });
  el('ordering').hidden = step === 2;
  el('payment').hidden = step !== 2;
  for (const id of ['menu','reset','openCart']) el(id).hidden = step !== 0;
  for (const id of ['basket','closeCart','checkout']) el(id).hidden = step !== 1;
  window.scrollTo(0, 0);
  el(['menuTitle','basketTitle','payTitle'][step]).focus({preventScroll:true});
}
function showMenu() { showStep(0); }
async function refresh() {
  if (loading) return loading;
  loading = (async () => {
    try {
      const r = await fetch('/api/products?revision=' + revision, {cache:'no-store'});
      if (!r.ok) throw Error();
      if (r.status === 204) return true;
      const data = await r.json();
      const changed = catalog.some(p => {
        if (!cart.has(p.id)) return false;
        const next = data.products.find(n => n.id === p.id);
        return !next || next.price !== p.price || next.name !== p.name;
      });
      catalog = data.products;
      revision = data.revision;
      for (const id of cart.keys()) if (!catalog.some(p => p.id === id)) cart.delete(id);
      drawMenu();
      renderCart();
      if (changed) {
        showMenu();
        el('notice').textContent = '담은 메뉴가 변경되었습니다. 수량과 금액을 확인해 주세요.';
      }
      return !changed;
    } catch {
      el('notice').textContent = '메뉴를 불러올 수 없습니다. 연결을 확인해 주세요.';
      return false;
    }
  })();
  try {return await loading;} finally {loading = null;}
}
el('openCart').onclick = () => showStep(1);
el('reset').onclick = () => {
  cart.clear();
  currentCategory = '';
  drawMenu();
  renderCart();
  showMenu();
};
el('closeCart').onclick = showMenu;
el('checkout').onclick = async () => {
  el('notice').textContent = '';
  if (!await refresh() || !cart.size || el('basket').hidden) return;
  el('reader').hidden = true;
  el('orderDetails').open = false;
  el('terminalStatus').textContent = '결제 대기';
  el('readCard').hidden = false;
  showStep(2);
};
el('back').onclick = () => showStep(1);
el('readCard').onclick = async () => {
  if (!await refresh() || el('payment').hidden) return;
  el('reader').hidden = false;
  el('terminalStatus').textContent = '카드 입력 대기';
  el('readCard').hidden = true;
  el('reader').focus();
};
refresh();
setInterval(() => {if (!document.hidden) refresh();}, 10000);
document.addEventListener('visibilitychange', () => {if (!document.hidden) refresh();});
