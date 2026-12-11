// Elorik Beauty — Admin
const LS_PRODUCTS='elorik_products_v1', LS_SETTINGS='elorik_settings_v1', LS_ORDERS='elorik_orders_v1';
let DATA=null, SETTINGS={upiId:'',upiName:'Elorik Beauty',qrImage:'',whatsapp:'',deliveryCharge:0,freeDeliveryAbove:499,adminPin:'1234'};
const $=s=>document.querySelector(s);
function loadAll(){
  try{Object.assign(SETTINGS,JSON.parse(localStorage.getItem(LS_SETTINGS)||'{}'))}catch(e){}
  const saved=localStorage.getItem(LS_PRODUCTS);
  if(saved){DATA=JSON.parse(saved);}
  return fetch('products.json').then(r=>r.json()).then(base=>{ if(!DATA) DATA=base; fillForms(); renderInv(); renderOrders(); });
}
function saveProducts(){localStorage.setItem(LS_PRODUCTS,JSON.stringify(DATA));}
function saveSettings(){localStorage.setItem(LS_SETTINGS,JSON.stringify(SETTINGS));}
function fillForms(){
  $('#upiId').value=SETTINGS.upiId||''; $('#upiName').value=SETTINGS.upiName||'Elorik Beauty'; $('#waNum').value=SETTINGS.whatsapp||'';
  $('#delCharge').value=SETTINGS.deliveryCharge??0; $('#freeAbove').value=SETTINGS.freeDeliveryAbove??499; $('#newPin').value=SETTINGS.adminPin||'1234';
  $('#qrPreview').innerHTML=SETTINGS.qrImage?`<img src="${SETTINGS.qrImage}" style="width:180px;border:1px solid #ddd;border-radius:12px"><p class="small">Uploaded QR — this is what customers will see at checkout.</p>`:'<p class="small">No QR uploaded yet — a QR will be generated automatically from the UPI ID.</p>';
}
function renderInv(){
  $('#invList').innerHTML=DATA.products.map((p,pi)=>`
  <div class="card2"><div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
    <img src="${p.image}" style="width:72px;height:72px;object-fit:cover;border-radius:10px" onerror="this.style.display='none'">
    <div style="flex:1;min-width:200px"><b>${p.name}</b><br><span class="small">${p.category||''} • ${p.active===false?'HIDDEN':'Visible on store'}</span><br>
    <label style="display:inline-flex;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" data-active="${pi}" ${p.active!==false?'checked':''} style="width:auto"> Show on store</label>
    <button data-del-prod="${pi}" style="background:none;border:0;color:#c00;cursor:pointer">🗑 Delete product</button></div>
    <div><label>Base Price ₹</label><input type="number" data-pprice="${pi}" value="${p.price}"></div>
    <div><label>MRP ₹</label><input type="number" data-pmrp="${pi}" value="${p.mrp||''}"></div>
  </div>
  <table style="margin-top:10px"><tr><th>Shade / Variant</th><th>Price ₹</th><th>Stock</th><th></th></tr>
  ${p.variants.map((v,vi)=>`<tr><td><input data-vname="${pi}:${vi}" value="${v.name}" style="min-width:160px"></td><td><input type="number" data-vprice="${pi}:${vi}" value="${v.price}"></td><td><input type="number" data-vstock="${pi}:${vi}" value="${v.stock}"></td><td><button data-del-var="${pi}:${vi}" style="background:none;border:0;color:#c00;cursor:pointer">Delete</button></td></tr>`).join('')}
  </table><button data-add-var="${pi}" style="margin-top:8px;background:#fff;border:1px solid #ddd;border-radius:999px;padding:7px 12px;cursor:pointer">+ Add Shade / Variant</button></div>`).join('');
  document.querySelectorAll('[data-add-var]').forEach(b=>b.onclick=()=>{DATA.products[+b.dataset.addVar].variants.push({name:'New Shade',price:DATA.products[+b.dataset.addVar].price,stock:10});renderInv();});
  document.querySelectorAll('[data-del-var]').forEach(b=>b.onclick=()=>{const [pi,vi]=b.dataset.delVar.split(':').map(Number); if(confirm('Remove this shade?')){DATA.products[pi].variants.splice(vi,1);renderInv();}});
  document.querySelectorAll('[data-del-prod]').forEach(b=>b.onclick=()=>{const pi=+b.dataset.delProd; if(confirm('Delete this entire product?')){DATA.products.splice(pi,1);renderInv();}});
}
function collectInv(){
  DATA.products.forEach((p,pi)=>{
    p.active=document.querySelector(`[data-active="${pi}"]`)?.checked;
    p.price=+document.querySelector(`[data-pprice="${pi}"]`)?.value||p.price;
    p.mrp=+document.querySelector(`[data-pmrp="${pi}"]`)?.value||p.mrp;
    p.variants.forEach((v,vi)=>{
      v.name=document.querySelector(`[data-vname="${pi}:${vi}"]`)?.value||v.name;
      v.price=+document.querySelector(`[data-vprice="${pi}:${vi}"]`)?.value||v.price;
      v.stock=Math.max(0,+document.querySelector(`[data-vstock="${pi}:${vi}"]`)?.value||0);
    });
  });
  saveProducts();
}
function renderOrders(){
  const orders=JSON.parse(localStorage.getItem(LS_ORDERS)||'[]');
  $('#ordersList').innerHTML=orders.length?orders.map((o,i)=>`<div class="card2">
    <b>${o.id}</b> • ${o.date} • <b style="color:#e91e63">₹${o.total}</b> • Status: <b>${o.status}</b><br>
    <span class="small">${o.name} • ${o.phone} • ${o.address}, ${o.pincode}<br>UTR: <b>${o.utr}</b> • Payment: ${o.payment}<br>Items: ${o.items.map(x=>`${x.name} (${x.variant}) × ${x.qty}`).join(', ')}</span><br>
    <select data-ostatus="${i}" style="max-width:260px;margin-top:8px"><option ${o.status.includes('New')?'selected':''}>New — Payment to verify</option><option ${o.status==='Confirmed'?'selected':''}>Confirmed</option><option ${o.status==='Packed'?'selected':''}>Packed</option><option ${o.status==='Shipped'?'selected':''}>Shipped</option><option ${o.status==='Delivered'?'selected':''}>Delivered</option><option ${o.status==='Cancelled'?'selected':''}>Cancelled</option></select>
  </div>`).join(''):'<p class="small">No orders yet.</p>';
  document.querySelectorAll('[data-ostatus]').forEach(s=>s.onchange=()=>{const orders2=JSON.parse(localStorage.getItem(LS_ORDERS)||'[]'); orders2[+s.dataset.ostatus].status=s.value; localStorage.setItem(LS_ORDERS,JSON.stringify(orders2)); renderOrders();});
}
function fileToDataURL(f){return new Promise((res,rej)=>{const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(f);});}
document.addEventListener('DOMContentLoaded',()=>{
  const logged=sessionStorage.getItem('elorik_admin')==='1';
  if(logged){$('#loginBox').style.display='none';$('#adminBox').style.display='block'; loadAll();}
  $('#loginBtn').onclick=()=>{
    const pin=$('#pinInput').value.trim();
    let savedPin='1234'; try{savedPin=(JSON.parse(localStorage.getItem(LS_SETTINGS)||'{}').adminPin)||'1234';}catch(e){}
    if(pin===savedPin){sessionStorage.setItem('elorik_admin','1'); $('#loginBox').style.display='none';$('#adminBox').style.display='block'; loadAll();}
    else $('#loginErr').textContent='Wrong PIN. The default PIN is 1234.';
  };
  $('#pinInput').addEventListener('keydown',e=>{if(e.key==='Enter')$('#loginBtn').click();});
  $('#logoutBtn').onclick=()=>{sessionStorage.removeItem('elorik_admin'); location.reload();};
  document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{
    document.querySelectorAll('.tabs button').forEach(x=>x.classList.remove('on')); b.classList.add('on');
    document.querySelectorAll('.panel').forEach(p=>p.classList.remove('on')); $('#tab-'+b.dataset.tab).classList.add('on');
  });
  $('#saveInvBtn').onclick=()=>{collectInv(); renderInv(); alert('✅ Inventory & prices saved. They are live on the store now.');};
  $('#resetBtn').onclick=async()=>{if(!confirm('Restore the default products? Your changes will be lost.'))return; localStorage.removeItem(LS_PRODUCTS); const base=await (await fetch('products.json')).json(); DATA=base; renderInv(); alert('Reset done.');};
  $('#savePayBtn').onclick=()=>{SETTINGS.upiId=$('#upiId').value.trim(); SETTINGS.upiName=$('#upiName').value.trim()||'Elorik Beauty'; SETTINGS.whatsapp=$('#waNum').value.trim(); saveSettings(); alert(SETTINGS.upiId?'✅ Payment settings saved. Your QR / UPI will now appear at checkout.':'⚠️ UPI ID is empty — please enter a UPI ID first, otherwise customers cannot pay.');};
  $('#qrFile').onchange=async e=>{const f=e.target.files[0]; if(!f)return; SETTINGS.qrImage=await fileToDataURL(f); saveSettings(); fillForms(); alert('✅ QR uploaded.');};
  $('#removeQrBtn').onclick=()=>{SETTINGS.qrImage=''; saveSettings(); fillForms();};
  $('#saveSetBtn').onclick=()=>{SETTINGS.deliveryCharge=+$('#delCharge').value||0; SETTINGS.freeDeliveryAbove=+$('#freeAbove').value||499; const np=$('#newPin').value.trim(); if(np) SETTINGS.adminPin=np; saveSettings(); alert('✅ Settings saved.');};
  $('#addProductBtn').onclick=async()=>{
    const name=$('#npName').value.trim(), price=+$('#npPrice').value;
    if(!name||!price){alert('Product name and price are required.');return;}
    let img=$('#npImg').value.trim()||'images/shimmer-highlighter.jpg';
    const f=$('#npFile').files[0]; if(f) img=await fileToDataURL(f);
    DATA.products.push({id:'p'+Date.now(), name, category:$('#npCat').value.trim()||'Beauty', description:$('#npDesc').value.trim(), price, mrp:+$('#npMrp').value||price, image:img, badge:'', active:true, variants:[{name:$('#npVar').value.trim()||'Default', price, stock:+$('#npStock').value||10}]});
    saveProducts(); renderInv(); alert('✅ Product added — it will appear in the Inventory tab.'); document.querySelector('[data-tab="inv"]').click();
  };
  $('#exportBtn').onclick=()=>{
    const blob=new Blob([JSON.stringify({products:DATA,settings:SETTINGS,orders:JSON.parse(localStorage.getItem(LS_ORDERS)||'[]')},null,2)],{type:'application/json'});
    const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='elorik-backup.json'; a.click();
  };
  $('#exportOrdersBtn').onclick=()=>{
    const orders=JSON.parse(localStorage.getItem(LS_ORDERS)||'[]');
    const csv=['Order ID,Date,Name,Phone,Address,Pincode,UTR,Items,Total,Status'].concat(orders.map(o=>[o.id,o.date,o.name,o.phone,'"'+o.address.replace(/"/g,'')+'"',o.pincode,o.utr,'"'+o.items.map(x=>x.name+' ('+x.variant+') x'+x.qty).join('; ')+'"',o.total,o.status].join(','))).join('\n');
    const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'})); a.download='elorik-orders.csv'; a.click();
  };
  $('#clearOrdersBtn').onclick=()=>{if(confirm('Delete all orders?')){localStorage.removeItem(LS_ORDERS); renderOrders();}};
  $('#importFile').onchange=async e=>{
    const f=e.target.files[0]; if(!f)return;
    try{const j=JSON.parse(await f.text()); if(j.products){DATA=j.products; saveProducts();} if(j.settings){SETTINGS={...SETTINGS,...j.settings}; saveSettings();} if(j.orders){localStorage.setItem(LS_ORDERS,JSON.stringify(j.orders));} fillForms(); renderInv(); renderOrders(); alert('✅ Import complete.');}
    catch(err){alert('Import failed — the file is not valid JSON.');}
  };
});
