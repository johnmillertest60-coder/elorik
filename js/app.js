// Elorik Beauty — storefront
// Data: products.json (default) + localStorage override from Admin (elorik_products_v1)
// Settings: elorik_settings_v1 { upiId, upiName, qrImage, whatsapp, deliveryCharge, freeDeliveryAbove }
// Orders: elorik_orders_v1 | Cart: elorik_cart_v1
const LS_PRODUCTS='elorik_products_v1', LS_SETTINGS='elorik_settings_v1', LS_CART='elorik_cart_v1', LS_ORDERS='elorik_orders_v1';
let DATA=null, SETTINGS={upiId:'',upiName:'Elorik Beauty',qrImage:'',whatsapp:'',deliveryCharge:0,freeDeliveryAbove:499};
let cart=JSON.parse(localStorage.getItem(LS_CART)||'[]');
const $=s=>document.querySelector(s); const $$=s=>[...document.querySelectorAll(s)];
const rs=n=>'₹'+Number(n||0).toLocaleString('en-IN');
function saveCart(){localStorage.setItem(LS_CART,JSON.stringify(cart));renderCart();}
function getSettings(){try{Object.assign(SETTINGS,JSON.parse(localStorage.getItem(LS_SETTINGS)||'{}'))}catch(e){} return SETTINGS;}
async function loadData(){
  const res=await fetch('products.json'); const base=await res.json();
  getSettings();
  // Admin override wins if present
  const saved=localStorage.getItem(LS_PRODUCTS);
  DATA = saved ? JSON.parse(saved) : base;
  // settings fallback from products.json defaults
  if(!SETTINGS.upiId && base.upiId) SETTINGS.upiId=base.upiId;
  if(!SETTINGS.upiName && base.upiName) SETTINGS.upiName=base.upiName;
  if(!SETTINGS.whatsapp && base.whatsapp) SETTINGS.whatsapp=base.whatsapp;
  if(SETTINGS.deliveryCharge==null) SETTINGS.deliveryCharge=base.deliveryCharge||0;
  if(SETTINGS.freeDeliveryAbove==null) SETTINGS.freeDeliveryAbove=base.freeDeliveryAbove||499;
  $$('[data-delivery-text]').forEach(el=>el.textContent=deliveryText());
  renderCategories(); renderProducts(); renderCart(); updateWishBtn();
}
function stockOf(p,v){return v? v.stock : (p.variants||[]).reduce((a,x)=>a+x.stock,0);}
// ---- Store UI state: filters, sort, wishlist ----
const LS_WISH='elorik_wish_v1';
let FILTER={cat:'all',q:'',wish:false,sort:'featured'};
let WISH=JSON.parse(localStorage.getItem(LS_WISH)||'[]');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const HEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-9-9a4.9 4.9 0 0 1 9-3.6A4.9 4.9 0 0 1 21 11c-2 4.6-9 9-9 9z"/></svg>';
function activeProducts(){return (DATA&&DATA.products||[]).filter(p=>p.active!==false);}
function categories(){
  const map=new Map();
  activeProducts().forEach(p=>{const c=p.category||'Other'; if(!map.has(c)) map.set(c,{name:c,image:p.image,count:0}); map.get(c).count++;});
  return [...map.values()];
}
function renderCategories(){
  const cats=categories();
  const nav=$('#catNav');
  if(nav) nav.innerHTML=`<a href="#shop" data-cat="all">Shop All</a>`+cats.map(c=>`<a href="#shop" data-cat="${esc(c.name)}">${esc(c.name)}</a>`).join('')+`<a href="#how">How to Order</a><a href="#wholesale" class="promo">Wholesale</a>`;
  const bub=$('#catBubbles');
  if(bub) bub.innerHTML=cats.map(c=>`<button type="button" class="bubble" data-cat="${esc(c.name)}"><span class="bubble-img"><img src="${esc(c.image)}" alt="" loading="lazy" onerror="this.src='images/shimmer-highlighter.jpg'"></span><b>${esc(c.name)}</b><small>${c.count} product${c.count>1?'s':''}</small></button>`).join('');
  const fc=$('#footerCats');
  if(fc) fc.innerHTML=`<li><a href="#shop" data-cat="all">All Products</a></li>`+cats.map(c=>`<li><a href="#shop" data-cat="${esc(c.name)}">${esc(c.name)}</a></li>`).join('');
  markActiveCat();
}
function markActiveCat(){$$('[data-cat]').forEach(el=>el.classList.toggle('on',el.dataset.cat===FILTER.cat && !FILTER.wish));}
function setCat(cat,scroll=true){
  FILTER.cat=cat||'all'; FILTER.wish=false; updateWishBtn();
  renderProducts(); markActiveCat();
  if(scroll) $('#shop')?.scrollIntoView({behavior:'smooth',block:'start'});
}
function priceOf(p){const v=(p.variants||[])[0]; return v?v.price:(p.price||0);}
function filteredProducts(){
  let list=activeProducts();
  if(FILTER.wish) list=list.filter(p=>WISH.includes(p.id));
  if(FILTER.cat!=='all') list=list.filter(p=>(p.category||'Other')===FILTER.cat);
  const q=FILTER.q.trim().toLowerCase();
  if(q) list=list.filter(p=>[p.name,p.category,p.description,p.badge,...(p.variants||[]).map(v=>v.name)].join(' ').toLowerCase().includes(q));
  if(FILTER.sort==='low') list=[...list].sort((a,b)=>priceOf(a)-priceOf(b));
  if(FILTER.sort==='high') list=[...list].sort((a,b)=>priceOf(b)-priceOf(a));
  return list;
}
function renderFilterInfo(n){
  const title= FILTER.wish?'My Wishlist': FILTER.cat!=='all'?FILTER.cat:'Shop All Products';
  const t=$('#shopTitle'); if(t) t.textContent=title;
  const rc=$('#resultCount'); if(rc) rc.textContent=`${n} item${n===1?'':'s'}`+(FILTER.q?` for “${FILTER.q}”`:'');
  const chips=[];
  if(FILTER.q) chips.push(`<button type="button" class="chip" data-clear="q">Search: ${esc(FILTER.q)} ✕</button>`);
  if(FILTER.cat!=='all') chips.push(`<button type="button" class="chip" data-clear="cat">${esc(FILTER.cat)} ✕</button>`);
  if(FILTER.wish) chips.push(`<button type="button" class="chip" data-clear="wish">Wishlist ✕</button>`);
  if(chips.length>1) chips.push(`<button type="button" class="chip" data-clear="all">Clear all</button>`);
  const box=$('#activeFilters'); if(!box) return;
  box.hidden=!chips.length; box.innerHTML=chips.join('');
  box.querySelectorAll('[data-clear]').forEach(b=>b.addEventListener('click',()=>{
    const k=b.dataset.clear;
    if(k==='q'||k==='all'){FILTER.q=''; const si=$('#searchInput'); if(si) si.value='';}
    if(k==='cat'||k==='all') FILTER.cat='all';
    if(k==='wish'||k==='all'){FILTER.wish=false; updateWishBtn();}
    renderProducts(); markActiveCat();
  }));
}
function saveWish(){localStorage.setItem(LS_WISH,JSON.stringify(WISH)); updateWishBtn();}
function updateWishBtn(){
  const ids=new Set(activeProducts().map(p=>p.id)); const n=WISH.filter(id=>ids.has(id)).length;
  const c=$('#wishCount'); if(c){c.textContent=n; c.toggleAttribute('data-zero',n===0);}
  const b=$('#wishBtn'); if(b) b.setAttribute('aria-pressed',FILTER.wish?'true':'false');
}
function renderProducts(){
  const grid=$('#products'); if(!grid) return;
  const list=filteredProducts();
  renderFilterInfo(list.length);
  grid.innerHTML=list.map(p=>{
    const vars=p.variants||[{name:'Default',price:p.price,stock:p.stock||0}];
    const first=vars[0];
    const totalStock=vars.reduce((a,x)=>a+x.stock,0);
    const stockCls= totalStock<=0?'out': totalStock<=5?'low':'ok';
    const stockTxt= totalStock<=0?'Out of Stock': totalStock<=5?`Only ${totalStock} left`:'In Stock';
    const wished=WISH.includes(p.id);
    return `<article class="card" data-id="${esc(p.id)}">
      <div class="card-media">
        <img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" onerror="this.src='images/shimmer-highlighter.jpg'">
        ${p.badge?`<span class="badge">${esc(p.badge)}</span>`:''}
        <button type="button" class="heart" data-wish aria-pressed="${wished}" aria-label="${wished?'Remove from':'Add to'} wishlist: ${esc(p.name)}">${HEART}</button>
      </div>
      <div class="card-body">
        ${vars.length>1?`<span class="card-label">${vars.length} shades</span>`:''}
        <span class="brand">Elorik Beauty</span>
        <h3>${esc(p.name)}</h3>
        <p class="desc">${esc(p.description||'')}</p>
        <div class="price-row"><span class="price" data-price>${rs(first.price)}</span>${p.mrp&&p.mrp>first.price?`<span class="mrp">${rs(p.mrp)}</span><span class="off">${Math.round((1-first.price/p.mrp)*100)}% OFF</span>`:''}</div>
        ${vars.length>1?`<select data-variant aria-label="Choose shade for ${esc(p.name)}">${vars.map((v,i)=>`<option value="${i}">${esc(v.name)} — ${rs(v.price)}${v.stock<=0?' (out of stock)':''}</option>`).join('')}</select>`:`<div class="variant-name">${esc(vars[0].name)}</div>`}
        <div class="stock ${stockCls}" data-stock>${stockTxt}</div>
        <div class="buy-row">
          <div class="qty"><button type="button" data-dec aria-label="Decrease quantity">−</button><span data-qty>1</span><button type="button" data-inc aria-label="Increase quantity">+</button></div>
          <button class="btn pill" data-add ${totalStock<=0?'disabled':''}>${totalStock<=0?'Out of Stock':'Add to bag'}</button>
        </div>
      </div></article>`;
  }).join('') || `<div class="empty"><b>${FILTER.wish?'Your wishlist is empty':'No products found'}</b>${FILTER.wish?'Tap the ♡ on any product to save it here.':'Try a different search or category.'}</div>`;
  // wire events
  grid.querySelectorAll('.card').forEach(card=>{
    const p=DATA.products.find(x=>x.id===card.dataset.id); if(!p) return;
    const vars=p.variants||[]; let vi=0, qty=1;
    const sel=card.querySelector('[data-variant]'), priceEl=card.querySelector('[data-price]'), qtyEl=card.querySelector('[data-qty]');
    const updatePrice=()=>{ if(vars[vi]) priceEl.textContent=rs(vars[vi].price); };
    if(sel) sel.addEventListener('change',e=>{vi=+e.target.value; qty=1; qtyEl.textContent=qty; updatePrice();});
    card.querySelector('[data-inc]').addEventListener('click',()=>{ const max=vars[vi]?vars[vi].stock:99; if(qty<max) qty++; qtyEl.textContent=qty;});
    card.querySelector('[data-dec]').addEventListener('click',()=>{ if(qty>1) qty--; qtyEl.textContent=qty;});
    card.querySelector('[data-wish]').addEventListener('click',e=>{
      const b=e.currentTarget; const on=!WISH.includes(p.id);
      WISH= on?[...WISH,p.id]:WISH.filter(id=>id!==p.id); saveWish();
      b.setAttribute('aria-pressed',on); b.setAttribute('aria-label',`${on?'Remove from':'Add to'} wishlist: ${p.name}`);
      toast(on?'Saved to wishlist ♥':'Removed from wishlist');
      if(FILTER.wish && !on) renderProducts();
    });
    card.querySelector('[data-add]').addEventListener('click',()=>{
      const v=vars[vi]||{name:'Default',price:p.price};
      if(v.stock<=0){alert('This shade is currently out of stock.');return;}
      const key=p.id+'||'+v.name;
      const ex=cart.find(c=>c.key===key);
      const inCart=ex?ex.qty:0;
      if(inCart+qty>v.stock){alert(`Only ${v.stock} available. ${inCart} already in your bag.`);return;}
      if(ex) ex.qty+=qty; else cart.push({key,id:p.id,name:p.name,variant:v.name,price:v.price,image:p.image,qty});
      saveCart(); openCart(); toast('Added to bag ✓');
    });
  });
}
function deliveryText(){
  const s=getSettings();
  if(!s.deliveryCharge) return 'Free delivery on every order';
  if(s.freeDeliveryAbove) return `Free delivery on orders ${rs(s.freeDeliveryAbove)}+`;
  return `Delivery ${rs(s.deliveryCharge)} per order`;
}
// ---- Hero carousel ----
function initHero(){
  const slides=$$('.slide'); if(slides.length<2) return;
  const dots=$('#heroDots'); let i=0, timer=null;
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  dots.innerHTML=slides.map((_,n)=>`<button type="button" aria-label="Go to slide ${n+1}"></button>`).join('');
  const show=n=>{ i=(n+slides.length)%slides.length;
    slides.forEach((s,k)=>{s.classList.toggle('on',k===i); s.setAttribute('aria-hidden',k===i?'false':'true'); s.inert=k!==i;});
    dots.querySelectorAll('button').forEach((d,k)=>{d.classList.toggle('on',k===i); d.setAttribute('aria-current',k===i?'true':'false');}); };
  const start=()=>{ if(reduce) return; stop(); timer=setInterval(()=>show(i+1),6000); };
  const stop=()=>{ if(timer) clearInterval(timer); timer=null; };
  dots.querySelectorAll('button').forEach((d,k)=>d.addEventListener('click',()=>{show(k);start();}));
  $('#heroPrev')?.addEventListener('click',()=>{show(i-1);start();});
  $('#heroNext')?.addEventListener('click',()=>{show(i+1);start();});
  const hero=$('.hero'); hero.addEventListener('mouseenter',stop); hero.addEventListener('mouseleave',start);
  hero.addEventListener('focusin',stop); hero.addEventListener('focusout',start);
  show(0); start();
}
function cartTotal(){return cart.reduce((a,c)=>a+c.price*c.qty,0);}
function deliveryFee(){ const t=cartTotal(); const s=getSettings(); if(t===0) return 0; if(s.freeDeliveryAbove && t>=s.freeDeliveryAbove) return 0; return s.deliveryCharge||0; }
function renderCart(){
  const count=cart.reduce((a,c)=>a+c.qty,0);
  const cc=$('#cartCount'); if(cc){ cc.textContent=count; cc.toggleAttribute('data-zero',count===0); }
  const box=$('#cartItems'); if(!box) return;
  if(!cart.length){ box.innerHTML='<p class="muted">Your bag is empty. Add a product to get started.</p>'; }
  else box.innerHTML=cart.map((c,i)=>`<div class="cart-item"><img src="${c.image}"><div style="flex:1"><h4>${c.name}</h4><p>${c.variant} • ${rs(c.price)} each</p><div class="qty-row"><button data-ci="${i}" data-d="-1">−</button><span style="min-width:20px;text-align:center">${c.qty}</span><button data-ci="${i}" data-d="1">+</button><button data-rm="${i}" style="margin-left:auto;background:none;border:0;color:#c00;cursor:pointer;font-size:13px">Remove</button></div></div><b>${rs(c.price*c.qty)}</b></div>`).join('');
  box.querySelectorAll('[data-ci]').forEach(b=>b.addEventListener('click',()=>{ const i=+b.dataset.ci; cart[i].qty+=+b.dataset.d; if(cart[i].qty<=0) cart.splice(i,1); saveCart(); }));
  box.querySelectorAll('[data-rm]').forEach(b=>b.addEventListener('click',()=>{ cart.splice(+b.dataset.rm,1); saveCart(); }));
  const t=cartTotal(), d=deliveryFee();
  const set=(id,v)=>{const e=$(id); if(e) e.textContent=v;};
  set('#subTotal',rs(t)); set('#delFee', d===0?'FREE':rs(d)); set('#grandTotal',rs(t+d));
}
function openCart(){$('#overlay').classList.add('open');$('#drawer').classList.add('open');}
function closeCart(){$('#overlay').classList.remove('open');$('#drawer').classList.remove('open');}
function toast(m){ $$('.toast').forEach(x=>x.remove()); const t=document.createElement('div'); t.className='toast'; t.setAttribute('role','status'); t.textContent=m; document.body.appendChild(t); setTimeout(()=>t.remove(),2200); }
// Checkout
function openCheckout(){
  if(!cart.length){alert('Please add something to your cart first.');return;}
  closeCart();
  const s=getSettings(); const t=cartTotal()+deliveryFee();
  $('#coTotal').textContent=rs(t);
  $('#coItems').textContent=cart.map(c=>`${c.name} (${c.variant}) × ${c.qty}`).join(', ');
  // QR
  const qrImg=$('#qrImg'), qrWrap=$('#qrWrap');
  const upi=`upi://pay?pa=${encodeURIComponent(s.upiId||'')}&pn=${encodeURIComponent(s.upiName||'Elorik Beauty')}&am=${t}&cu=INR&tn=${encodeURIComponent('Elorik Beauty Order')}`;
  if(s.qrImage){ qrImg.src=s.qrImage; qrWrap.style.display='block'; $('#qrNote').textContent='Scan the QR code below — this is your Google Pay scanner.'; }
  else if(s.upiId){ qrImg.src='https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=10&data='+encodeURIComponent(upi); qrWrap.style.display='block'; $('#qrNote').textContent='This QR was generated automatically from the UPI ID. If the admin uploads your real GPay QR, that one will be shown instead.'; }
  else { qrWrap.style.display='none'; $('#qrNote').textContent='⚠️ UPI ID / QR is not set yet. Please set your Google Pay UPI ID or upload a QR in Admin Panel → Payment Settings, otherwise customers cannot pay.'; }
  $('#upiIdText').textContent=s.upiId||'— UPI ID not set —';
  $('#payUpiBtn').href=s.upiId?upi:'#';
  $('#payUpiBtn').style.display=s.upiId?'block':'none';
  $('#checkoutModal').classList.add('open');
}
function closeCheckout(){$('#checkoutModal').classList.remove('open');}
function placeOrder(e){
  e.preventDefault();
  const s=getSettings();
  const name=$('#fName').value.trim(), phone=$('#fPhone').value.trim(), addr=$('#fAddr').value.trim(), pin=$('#fPin').value.trim(), utr=$('#fUtr').value.trim();
  if(!name||!phone||!addr||!pin){alert('Name, phone, address and pincode are required.');return;}
  if(!utr){ if(!confirm('You have not entered a UTR / Transaction ID. Place the order without a UTR? It will be difficult to verify the payment.')) return; }
  if(!s.upiId && !s.qrImage){ if(!confirm('UPI ID / QR is not set yet — place the order anyway?')) return; }
  const t=cartTotal(), d=deliveryFee();
  const order={id:'EL'+Date.now().toString().slice(-8), date:new Date().toLocaleString('en-IN'), name, phone, address:addr, pincode:pin, utr:utr||'—', items:cart.map(c=>({...c})), subtotal:t, delivery:d, total:t+d, status:'New — Payment to verify', payment:'Google Pay (UPI)'};
  const orders=JSON.parse(localStorage.getItem(LS_ORDERS)||'[]'); orders.unshift(order); localStorage.setItem(LS_ORDERS,JSON.stringify(orders));
  // decrement stock in DATA + save override
  order.items.forEach(it=>{ const p=DATA.products.find(x=>x.id===it.id); if(!p) return; const v=(p.variants||[]).find(x=>x.name===it.variant); if(v) v.stock=Math.max(0,v.stock-it.qty); });
  localStorage.setItem(LS_PRODUCTS,JSON.stringify(DATA));
  cart=[]; saveCart(); renderProducts();
  closeCheckout();
  $('#orderIdText').textContent=order.id; $('#orderTotalText').textContent=rs(order.total);
  const wa=s.whatsapp?`https://wa.me/${s.whatsapp.replace(/\D/g,'')}?text=${encodeURIComponent('Hello Elorik Beauty! My order '+order.id+' — total '+rs(order.total)+'. UTR: '+(utr||'-'))}`:null;
  const waBtn=$('#waBtn'); if(wa){waBtn.href=wa; waBtn.style.display='block';} else waBtn.style.display='none';
  $('#successModal').classList.add('open');
}
document.addEventListener('DOMContentLoaded',()=>{
  loadData();
  $('#cartBtn')?.addEventListener('click',openCart);
  $('#closeDrawer')?.addEventListener('click',closeCart);
  $('#overlay')?.addEventListener('click',closeCart);
  $('#checkoutBtn')?.addEventListener('click',openCheckout);
  $('#closeCheckout')?.addEventListener('click',closeCheckout);
  $('#orderForm')?.addEventListener('submit',placeOrder);
  $('#closeSuccess')?.addEventListener('click',()=>$('#successModal').classList.remove('open'));
  $('#year').textContent=new Date().getFullYear();
  // Category links (nav, bubbles, footer, hero buttons)
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-cat],[data-cat-link]'); if(!el) return;
    e.preventDefault(); setCat(el.dataset.cat||el.dataset.catLink);
  });
  // Search
  let st; const si=$('#searchInput');
  si?.addEventListener('input',()=>{ clearTimeout(st); st=setTimeout(()=>{FILTER.q=si.value; renderProducts();},150); });
  $('#searchForm')?.addEventListener('submit',e=>{ e.preventDefault(); FILTER.q=si.value; renderProducts(); $('#shop').scrollIntoView({behavior:'smooth'}); });
  // Sort
  $('#sortSelect')?.addEventListener('change',e=>{FILTER.sort=e.target.value; renderProducts();});
  // Wishlist view
  $('#wishBtn')?.addEventListener('click',()=>{ FILTER.wish=!FILTER.wish; if(FILTER.wish) FILTER.cat='all'; updateWishBtn(); renderProducts(); markActiveCat(); $('#shop').scrollIntoView({behavior:'smooth'}); });
  initHero();
});
