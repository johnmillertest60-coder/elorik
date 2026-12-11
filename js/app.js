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
  renderProducts(); renderCart();
}
function stockOf(p,v){return v? v.stock : (p.variants||[]).reduce((a,x)=>a+x.stock,0);}
function renderProducts(){
  const grid=$('#products'); if(!grid) return;
  const list=(DATA.products||[]).filter(p=>p.active!==false);
  grid.innerHTML=list.map(p=>{
    const vars=p.variants||[{name:'Default',price:p.price,stock:p.stock||0}];
    const first=vars[0];
    const totalStock=vars.reduce((a,x)=>a+x.stock,0);
    const stockCls= totalStock<=0?'out': totalStock<=5?'low':'ok';
    const stockTxt= totalStock<=0?'Out of Stock': totalStock<=5?`Only ${totalStock} left`:`In Stock — ${totalStock} available`;
    return `<article class="card" data-id="${p.id}">
      <img src="${p.image}" alt="${p.name}" loading="lazy" onerror="this.src='images/shimmer-highlighter.jpg'">
      <div class="card-body">
        ${p.badge?`<span class="badge">${p.badge}</span>`:''}
        <h3>${p.name}</h3><p class="desc">${p.description||''}</p>
        <div class="price-row"><span class="price" data-price>${rs(first.price)}</span>${p.mrp&&p.mrp>first.price?`<span class="mrp">${rs(p.mrp)}</span><span class="off">${Math.round((1-first.price/p.mrp)*100)}% OFF</span>`:''}</div>
        ${vars.length>1?`<label>Shade / Variant</label><select data-variant>${vars.map((v,i)=>`<option value="${i}">${v.name} — ${rs(v.price)}</option>`).join('')}</select>`:`<div style="font-size:14px;color:#7a5a68">${vars[0].name}</div>`}
        <div class="stock ${stockCls}" data-stock>${stockTxt}</div>
        <div class="qty-row"><label style="flex:1">Qty</label><button type="button" data-dec>−</button><span data-qty style="min-width:22px;text-align:center;font-weight:800">1</span><button type="button" data-inc>+</button></div>
        <button class="btn" data-add ${totalStock<=0?'disabled':''}>${totalStock<=0?'Out of Stock':'Add to Cart'}</button>
      </div></article>`;
  }).join('') || '<p>No products yet. Add a product from the Admin Panel.</p>';
  // wire events
  $$('.card').forEach(card=>{
    const p=DATA.products.find(x=>x.id===card.dataset.id); if(!p) return;
    const vars=p.variants||[]; let vi=0, qty=1;
    const sel=card.querySelector('[data-variant]'), priceEl=card.querySelector('[data-price]'), qtyEl=card.querySelector('[data-qty]');
    const updatePrice=()=>{ if(vars[vi]) priceEl.textContent=rs(vars[vi].price); };
    if(sel) sel.addEventListener('change',e=>{vi=+e.target.value; updatePrice();});
    card.querySelector('[data-inc]').addEventListener('click',()=>{ const max=vars[vi]?vars[vi].stock:99; if(qty<max) qty++; qtyEl.textContent=qty;});
    card.querySelector('[data-dec]').addEventListener('click',()=>{ if(qty>1) qty--; qtyEl.textContent=qty;});
    card.querySelector('[data-add]').addEventListener('click',()=>{
      const v=vars[vi]||{name:'Default',price:p.price};
      if(v.stock<=0){alert('This shade is currently out of stock.');return;}
      const key=p.id+'||'+v.name;
      const ex=cart.find(c=>c.key===key);
      const inCart=ex?ex.qty:0;
      if(inCart+qty>v.stock){alert(`Only ${v.stock} available. ${inCart} already in your cart.`);return;}
      if(ex) ex.qty+=qty; else cart.push({key,id:p.id,name:p.name,variant:v.name,price:v.price,image:p.image,qty});
      saveCart(); openCart(); toast('Added to cart ✓');
    });
  });
}
function cartTotal(){return cart.reduce((a,c)=>a+c.price*c.qty,0);}
function deliveryFee(){ const t=cartTotal(); const s=getSettings(); if(t===0) return 0; if(s.freeDeliveryAbove && t>=s.freeDeliveryAbove) return 0; return s.deliveryCharge||0; }
function renderCart(){
  const count=cart.reduce((a,c)=>a+c.qty,0);
  const cc=$('#cartCount'); if(cc) cc.textContent=count;
  const box=$('#cartItems'); if(!box) return;
  if(!cart.length){ box.innerHTML='<p style="color:#7a5a68">Your cart is empty. Add a product above.</p>'; }
  else box.innerHTML=cart.map((c,i)=>`<div class="cart-item"><img src="${c.image}"><div style="flex:1"><h4>${c.name}</h4><p>${c.variant} • ${rs(c.price)} each</p><div class="qty-row"><button data-ci="${i}" data-d="-1">−</button><span style="min-width:20px;text-align:center">${c.qty}</span><button data-ci="${i}" data-d="1">+</button><button data-rm="${i}" style="margin-left:auto;background:none;border:0;color:#c00;cursor:pointer;font-size:13px">Remove</button></div></div><b>${rs(c.price*c.qty)}</b></div>`).join('');
  box.querySelectorAll('[data-ci]').forEach(b=>b.addEventListener('click',()=>{ const i=+b.dataset.ci; cart[i].qty+=+b.dataset.d; if(cart[i].qty<=0) cart.splice(i,1); saveCart(); }));
  box.querySelectorAll('[data-rm]').forEach(b=>b.addEventListener('click',()=>{ cart.splice(+b.dataset.rm,1); saveCart(); }));
  const t=cartTotal(), d=deliveryFee();
  const set=(id,v)=>{const e=$(id); if(e) e.textContent=v;};
  set('#subTotal',rs(t)); set('#delFee', d===0?'FREE':rs(d)); set('#grandTotal',rs(t+d));
}
function openCart(){$('#overlay').classList.add('open');$('#drawer').classList.add('open');}
function closeCart(){$('#overlay').classList.remove('open');$('#drawer').classList.remove('open');}
function toast(m){ const t=document.createElement('div'); t.textContent=m; t.style.cssText='position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#111;color:#fff;padding:10px 16px;border-radius:999px;z-index:99;font-size:14px'; document.body.appendChild(t); setTimeout(()=>t.remove(),2200); }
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
});
