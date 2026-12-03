export const initialProducts = [
  {id:'coffee',name:'카페 라테',category:'음료',price:4500,image:'/kiosk/coffee.jpg'},
  {id:'croissant',name:'버터 크루아상',category:'베이커리',price:3800,image:'/kiosk/croissant.jpg'},
  {id:'tea',name:'오늘의 티',category:'음료',price:4000,image:'/kiosk/tea.jpg'}
];
export function validCatalog(items) {
  if (!Array.isArray(items) || items.length > 40) return false;
  const ids = new Set();
  for (const p of items) {
    if (!p || typeof p.id !== 'string' || !/^[a-zA-Z0-9-]{1,48}$/.test(p.id) || ids.has(p.id)) return false;
    ids.add(p.id);
    if (p.category !== undefined && (typeof p.category !== 'string' || p.category.length > 20)) return false;
    if (typeof p.name !== 'string' || !p.name.trim() || p.name.length > 64 ||
        !Number.isSafeInteger(p.price) || p.price < 1 || p.price > 99999999) return false;
    if (typeof p.image !== 'string' || p.image.length > 200000 ||
        !(initialProducts.some(item => item.image === p.image) || p.image === '' || /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(p.image))) return false;
  }
  return true;
}
