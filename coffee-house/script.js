(() => {
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".navigation");
  const closeNav = () => { if (!toggle || !nav) return; nav.classList.remove("is-open"); toggle.setAttribute("aria-expanded","false"); toggle.setAttribute("aria-label","Открыть меню"); };
  if (toggle && nav) {
    toggle.addEventListener("click", () => { const open = toggle.getAttribute("aria-expanded") !== "true"; nav.classList.toggle("is-open",open); toggle.setAttribute("aria-expanded",String(open)); toggle.setAttribute("aria-label",open ? "Закрыть меню" : "Открыть меню"); });
    nav.querySelectorAll("a").forEach(a => a.addEventListener("click",closeNav));
    document.addEventListener("keydown",e => { if(e.key==="Escape") closeNav(); });
    document.addEventListener("click",e => { if(toggle.getAttribute("aria-expanded")==="true" && !nav.contains(e.target) && !toggle.contains(e.target)) closeNav(); });
  }

  const filters = document.querySelectorAll(".filter-button");
  const cards = document.querySelectorAll(".menu-card");
  filters.forEach(button => button.addEventListener("click",() => {
    filters.forEach(item => { const active=item===button; item.classList.toggle("is-active",active); item.setAttribute("aria-pressed",String(active)); });
    cards.forEach(card => { card.hidden = button.dataset.filter!=="all" && card.dataset.category!==button.dataset.filter; });
  }));

  const cart = [];
  const cartPanel = document.querySelector(".cart-panel");
  const cartOverlay = document.querySelector(".cart-overlay");
  const cartOpen = document.querySelector(".cart-open");
  const cartClose = document.querySelector(".cart-close");
  const cartItems = document.querySelector(".cart-items");
  const cartCount = document.querySelector(".cart-count");
  const cartTotal = document.querySelector(".cart-total");
  const cartEmpty = document.querySelector(".cart-empty");
  const orderDemo = document.querySelector(".order-demo");
  const money = value => new Intl.NumberFormat("ru-RU").format(value) + " ₽";
  const showCart = () => { cartPanel.classList.add("is-open"); cartOverlay.classList.add("is-visible"); cartPanel.setAttribute("aria-hidden","false"); document.body.classList.add("panel-open"); };
  const hideCart = () => { cartPanel.classList.remove("is-open"); cartOverlay.classList.remove("is-visible"); cartPanel.setAttribute("aria-hidden","true"); document.body.classList.remove("panel-open"); };
  function renderCart() {
    const count=cart.reduce((sum,item)=>sum+item.qty,0);
    const total=cart.reduce((sum,item)=>sum+item.price*item.qty,0);
    cartCount.textContent=count; cartCount.hidden=count===0; cartTotal.textContent=money(total);
    cartEmpty.hidden=cart.length>0;
    cartItems.innerHTML="";
    cart.forEach(item => {
      const row=document.createElement("div"); row.className="cart-row";
      const info=document.createElement("div"); info.className="cart-row-info";
      const name=document.createElement("strong"); name.textContent=item.name;
      const price=document.createElement("span"); price.textContent=money(item.price);
      info.append(name,price);
      const controls=document.createElement("div"); controls.className="quantity-controls";
      const minus=document.createElement("button"); minus.type="button"; minus.textContent="−"; minus.setAttribute("aria-label","Уменьшить количество");
      const qty=document.createElement("span"); qty.textContent=item.qty;
      const plus=document.createElement("button"); plus.type="button"; plus.textContent="+"; plus.setAttribute("aria-label","Увеличить количество");
      minus.addEventListener("click",()=>changeQty(item.name,-1)); plus.addEventListener("click",()=>changeQty(item.name,1));
      controls.append(minus,qty,plus); row.append(info,controls); cartItems.append(row);
    });
  }
  function changeQty(name,delta) { const item=cart.find(x=>x.name===name); if(!item)return; item.qty+=delta; if(item.qty<=0)cart.splice(cart.indexOf(item),1); renderCart(); }
  document.querySelectorAll(".add-to-cart").forEach(button => button.addEventListener("click",() => {
    const name=button.dataset.name; const price=Number(button.dataset.price);
    const item=cart.find(x=>x.name===name); if(item)item.qty++; else cart.push({name,price,qty:1});
    renderCart(); button.classList.add("added"); button.textContent="Добавлено ✓"; setTimeout(()=>{button.classList.remove("added");button.textContent="Добавить в заказ +";},1100);
  }));
  cartOpen.addEventListener("click",showCart); cartClose.addEventListener("click",hideCart); cartOverlay.addEventListener("click",hideCart);
  document.addEventListener("keydown",e=>{if(e.key==="Escape")hideCart();});
  orderDemo.addEventListener("click",()=>{ alert(cart.length ? "Это демонстрационный заказ. Оплата и отправка заказа не подключены." : "Сначала добавь напиток или десерт в заказ."); });
  renderCart();

  const galleryDialog=document.querySelector(".gallery-dialog");
  document.querySelectorAll(".gallery-item").forEach(item=>item.addEventListener("click",()=>{
    const image=galleryDialog.querySelector("img"); image.src=item.querySelector("img").src; image.alt=item.querySelector("img").alt;
    if(typeof galleryDialog.showModal==="function")galleryDialog.showModal();
  }));
  galleryDialog.querySelector(".dialog-close").addEventListener("click",()=>galleryDialog.close());
  galleryDialog.addEventListener("click",e=>{if(e.target===galleryDialog)galleryDialog.close();});

  const reviews=[...document.querySelectorAll(".review-card")]; let reviewIndex=0;
  function showReview(index){reviews.forEach((card,i)=>card.classList.toggle("is-current",i===index));document.querySelector(".review-counter").textContent=String(index+1).padStart(2,"0")+" / "+String(reviews.length).padStart(2,"0");}
  document.querySelector(".review-prev").addEventListener("click",()=>{reviewIndex=(reviewIndex-1+reviews.length)%reviews.length;showReview(reviewIndex);});
  document.querySelector(".review-next").addEventListener("click",()=>{reviewIndex=(reviewIndex+1)%reviews.length;showReview(reviewIndex);});
  showReview(0);

  const year=document.querySelector("#current-year"); if(year)year.textContent=new Date().getFullYear();
})();