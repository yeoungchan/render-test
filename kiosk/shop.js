const el = id => document.getElementById(id);
const won = value => value.toLocaleString('ko-KR')+'원';
let catalog = [], selected, revision = -1, loading;
function draw() {
  const product = catalog.find(p=>p.id===selected);
  el('products').replaceChildren(...catalog.map(p=>{
    const button = document.createElement('button');
    button.className='card';
    button.setAttribute('aria-pressed', String(p.id===selected));
    button.innerHTML='<div class="caption"><b></b><span></span></div>';
    const photo=document.createElement(p.image?'img':'span');
    photo.className='photo'+(p.image?'':' blank');
    if(p.image){photo.src=p.image;photo.alt=''}else photo.textContent='사진 준비 중';
    button.prepend(photo);
    button.querySelector('b').textContent=p.name;
    button.querySelector('.caption span').textContent=won(p.price);
    button.onclick=()=>{selected=p.id;draw();el('products').querySelector('[aria-pressed=true]').focus()};
    return button;
  }));
  el('selection').textContent=product?product.name:catalog.length?'상품을 선택해 주세요.':'등록된 상품이 없습니다.';
  el('total').textContent=won(product?.price??0);
  el('next').disabled=!product;
  if(product){el('item').textContent=product.name;el('amount').textContent=won(product.price);el('preview').hidden=!product.image;if(product.image)el('preview').src=product.image}
  else {selected=null;el('menu').hidden=false;el('payment').hidden=true}
}
async function refresh(){
  if(loading)return loading;
  loading=(async()=>{
    try{
      const r=await fetch('/api/products?revision='+revision,{cache:'no-store'});
      if(!r.ok)throw Error();
      if(r.status!==204){const data=await r.json();catalog=data.products;revision=data.revision;draw()}
      el('notice').textContent='';return true;
    }catch{el('notice').textContent='상품 정보를 불러올 수 없습니다. 연결을 확인해 주세요.';return false}
  })();
  try{return await loading}finally{loading=null}
}
el('next').onclick=async()=>{
  const before=catalog.find(p=>p.id===selected);
  if(!await refresh()||!before)return;
  const current=catalog.find(p=>p.id===selected);
  if(!current||current.price!==before.price||current.name!==before.name){el('notice').textContent='상품 정보가 변경되었습니다. 다시 확인해 주세요.';return}
  el('reader').hidden=true;
  el('readCard').textContent='카드 읽기 →';
  el('payTitle').textContent='카드 결제';
  el('menu').hidden=true;el('payment').hidden=false;el('payTitle').focus();
};
el('readCard').onclick=()=>{
  if(!el('reader').hidden){
    selected=null;draw();el('products').querySelector('button')?.focus();return;
  }
  el('reader').hidden=false;el('payTitle').textContent='카드 읽기';
  el('readCard').textContent='상품 선택으로';el('payTitle').focus();
};
el('back').onclick=()=>{el('payment').hidden=true;el('menu').hidden=false;el('next').focus();refresh()};
refresh();setInterval(()=>{if(!document.hidden)refresh()},10000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
