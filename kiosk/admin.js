const editor=document.getElementById('editor'), rows=document.getElementById('rows'), statusText=document.getElementById('status');
let revision, pending=0;
function lock(){editor.querySelector('[type=submit],.primary').disabled=pending>0}
function add(item){
  const row=document.createElement('fieldset');
  row.innerHTML='<legend>판매 상품</legend><img alt="상품 미리보기"><label>상품명<input name="name" maxlength="64" required></label><label>메뉴 분류<input name="category" maxlength="20" placeholder="예: 음료"></label><label>가격 (원)<input name="price" type="number" min="1" max="99999999" step="1" required></label><label>상품 사진<input name="photo" type="file" accept="image/jpeg,image/png,image/webp"></label><button type="button" class="secondary">목록에서 제거</button>';
  row.querySelector('[name=category]').value=item.category||'';row.dataset.id=item.id;row.dataset.image=item.image;
  const img=row.querySelector('img');
  img.hidden=!item.image;if(item.image)img.src=item.image;
  row.querySelector('[name=name]').value=item.name;
  row.querySelector('[name=price]').value=item.price;
  row.querySelector('button').onclick=()=>row.remove();
  const fileInput=row.querySelector('[name=photo]');
  fileInput.onchange=async()=>{
    const file=fileInput.files[0];if(!file)return;
    pending++;lock();fileInput.disabled=true;
    try{
      if(file.size>12000000)throw Error('12MB 이하의 사진을 선택해 주세요.');
      const bitmap=await createImageBitmap(file);
      const scale=Math.min(1,640/Math.max(bitmap.width,bitmap.height));
      const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
      const image=canvas.toDataURL('image/jpeg',0.72);
      if(image.length>200000)throw Error('더 작은 사진을 선택해 주세요.');
      row.dataset.image=image;img.src=image;img.hidden=false;statusText.textContent='사진이 준비되었습니다. 저장하면 반영됩니다.';
    }catch(e){fileInput.value='';statusText.textContent=e.message||'사진을 읽을 수 없습니다.'}finally{pending--;fileInput.disabled=false;lock()}
  };
  rows.append(row);
}
document.getElementById('add').onclick=()=>{if(rows.children.length>=40){statusText.textContent='최대 40개까지 등록할 수 있습니다.';return}add({id:crypto.randomUUID(),name:'',price:'',image:''});rows.lastChild.querySelector('input').focus()};
editor.onsubmit=async e=>{
  e.preventDefault();if(pending)return;
  const products=Array.from(rows.children,r=>({id:r.dataset.id,category:r.querySelector('[name=category]').value.trim(),image:r.dataset.image,name:r.querySelector('[name=name]').value.trim(),price:Number(r.querySelector('[name=price]').value)}));
  editor.inert=true;
  try{const r=await fetch('/api/products',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({products,revision})});const data=await r.json();if(!r.ok)throw Error(data.error);revision=data.revision;statusText.textContent='저장했습니다. 스마트 오더에 10초 이내에 반영됩니다.'}
  catch(e){statusText.textContent=e.message}finally{editor.inert=false}
};
(async()=>{try{const r=await fetch('/api/products');if(!r.ok)throw Error();const data=await r.json();revision=data.revision;data.products.forEach(add);editor.hidden=false}catch{statusText.textContent='상품을 불러올 수 없습니다. 새로고침해 주세요.'}})();
