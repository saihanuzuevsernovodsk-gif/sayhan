(() => {
  const API_BASE = String(window.MONO_API_URL || "").replace(/\/+$/, "");
  const apiStatus = document.querySelector("#api-status");
  const money = value => new Intl.NumberFormat("ru-RU").format(value) + " ₽";

  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".navigation");
  const closeNav = () => {
    if (!toggle || !nav) return;
    nav.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Открыть меню");
  };
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    });
    nav.querySelectorAll("a").forEach(link => link.addEventListener("click", closeNav));
    document.addEventListener("keydown", event => { if (event.key === "Escape") closeNav(); });
    document.addEventListener("click", event => {
      if (toggle.getAttribute("aria-expanded") === "true" && !nav.contains(event.target) && !toggle.contains(event.target)) closeNav();
    });
  }

  const filters = document.querySelectorAll(".filter-button");
  const cards = document.querySelectorAll(".menu-card");
  filters.forEach(button => button.addEventListener("click", () => {
    filters.forEach(item => {
      const active = item === button;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    cards.forEach(card => { card.hidden = button.dataset.filter !== "all" && card.dataset.category !== button.dataset.filter; });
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
  const orderButton = document.querySelector(".order-demo");

  const showCart = () => {
    cartPanel.classList.add("is-open");
    cartOverlay.classList.add("is-visible");
    cartPanel.setAttribute("aria-hidden", "false");
    document.body.classList.add("panel-open");
  };
  const hideCart = () => {
    cartPanel.classList.remove("is-open");
    cartOverlay.classList.remove("is-visible");
    cartPanel.setAttribute("aria-hidden", "true");
    document.body.classList.remove("panel-open");
  };
  function renderCart() {
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    cartCount.textContent = count;
    cartCount.hidden = count === 0;
    cartTotal.textContent = money(total);
    cartEmpty.hidden = cart.length > 0;
    cartItems.replaceChildren();

    cart.forEach(item => {
      const row = document.createElement("div");
      row.className = "cart-row";
      const info = document.createElement("div");
      info.className = "cart-row-info";
      const name = document.createElement("strong");
      name.textContent = item.name;
      const price = document.createElement("span");
      price.textContent = money(item.price);
      info.append(name, price);

      const controls = document.createElement("div");
      controls.className = "quantity-controls";
      const minus = document.createElement("button");
      minus.type = "button";
      minus.textContent = "−";
      minus.setAttribute("aria-label", "Уменьшить количество");
      const quantity = document.createElement("span");
      quantity.textContent = item.qty;
      const plus = document.createElement("button");
      plus.type = "button";
      plus.textContent = "+";
      plus.setAttribute("aria-label", "Увеличить количество");
      minus.addEventListener("click", () => changeQty(item.id, -1));
      plus.addEventListener("click", () => changeQty(item.id, 1));
      controls.append(minus, quantity, plus);
      row.append(info, controls);
      cartItems.append(row);
    });
  }
  function changeQty(id, delta) {
    const item = cart.find(entry => entry.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) cart.splice(cart.indexOf(item), 1);
    renderCart();
  }

  document.querySelectorAll(".add-to-cart").forEach(button => {
    button.addEventListener("click", () => {
      const id = button.dataset.productId;
      const name = button.dataset.name;
      const price = Number(button.dataset.price);
      const item = cart.find(entry => entry.id === id);
      if (item) item.qty += 1;
      else cart.push({ id, name, price, qty: 1 });
      renderCart();
      button.classList.add("added");
      button.textContent = "Добавлено ✓";
      window.setTimeout(() => {
        button.classList.remove("added");
        button.textContent = "Добавить в заказ +";
      }, 1100);
    });
  });

  cartOpen.addEventListener("click", showCart);
  cartClose.addEventListener("click", hideCart);
  cartOverlay.addEventListener("click", hideCart);
  document.addEventListener("keydown", event => { if (event.key === "Escape") hideCart(); });

  orderButton.addEventListener("click", async () => {
    if (!cart.length) {
      alert("Сначала добавь напиток или десерт в заказ.");
      return;
    }
    if (!API_BASE) {
      alert("Серверный API уже подготовлен в GitHub, но ещё не опубликован. После размещения на Render добавим его адрес в api-config.js.");
      return;
    }

    orderButton.disabled = true;
    const originalText = orderButton.textContent;
    orderButton.textContent = "Отправляем...";
    try {
      const response = await fetch(API_BASE + "/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: cart.map(item => ({ id: item.id, quantity: item.qty })) })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Сервер не принял заказ.");
      const shortId = result.order.id.slice(0, 8).toUpperCase();
      alert("Сервер принял демонстрационный заказ №" + shortId + ". Сумма: " + money(result.order.total) + ". Заказ хранится только в памяти сервера.");
      cart.length = 0;
      renderCart();
      hideCart();
    } catch (error) {
      alert("Не удалось отправить заказ: " + error.message);
    } finally {
      orderButton.disabled = false;
      orderButton.innerHTML = originalText;
    }
  });
  renderCart();

  async function loadServerMenu() {
    if (!API_BASE) {
      if (apiStatus) apiStatus.textContent = "API подготовлен. После публикации сервера меню будет загружаться с него.";
      return;
    }
    try {
      const response = await fetch(API_BASE + "/api/menu");
      if (!response.ok) throw new Error("HTTP " + response.status);
      const result = await response.json();
      if (!Array.isArray(result.items)) throw new Error("Неверный формат меню");
      result.items.forEach(product => {
        const button = document.querySelector('.add-to-cart[data-product-id="' + product.id + '"]');
        if (!button) return;
        button.dataset.name = product.name;
        button.dataset.price = String(product.price);
        const card = button.closest(".menu-card");
        if (!card) return;
        const title = card.querySelector(".menu-card-info h3");
        const description = card.querySelector(".menu-card-info p");
        const price = card.querySelector(".menu-card-info strong");
        if (title) title.textContent = product.name;
        if (description) description.textContent = product.description;
        if (price) price.textContent = money(product.price);
      });
      if (apiStatus) apiStatus.textContent = "Меню успешно загружено с сервера MONO API.";
    } catch (error) {
      if (apiStatus) apiStatus.textContent = "Сервер пока недоступен. Показано локальное демо-меню.";
      console.error("MONO API menu error:", error);
    }
  }
  loadServerMenu();

  const galleryDialog = document.querySelector(".gallery-dialog");
  document.querySelectorAll(".gallery-item").forEach(item => item.addEventListener("click", () => {
    const image = galleryDialog.querySelector("img");
    image.src = item.querySelector("img").src;
    image.alt = item.querySelector("img").alt;
    if (typeof galleryDialog.showModal === "function") galleryDialog.showModal();
  }));
  galleryDialog.querySelector(".dialog-close").addEventListener("click", () => galleryDialog.close());
  galleryDialog.addEventListener("click", event => { if (event.target === galleryDialog) galleryDialog.close(); });

  const reviews = [...document.querySelectorAll(".review-card")];
  let reviewIndex = 0;
  function showReview(index) {
    reviews.forEach((card, i) => card.classList.toggle("is-current", i === index));
    document.querySelector(".review-counter").textContent =
      String(index + 1).padStart(2, "0") + " / " + String(reviews.length).padStart(2, "0");
  }
  document.querySelector(".review-prev").addEventListener("click", () => {
    reviewIndex = (reviewIndex - 1 + reviews.length) % reviews.length;
    showReview(reviewIndex);
  });
  document.querySelector(".review-next").addEventListener("click", () => {
    reviewIndex = (reviewIndex + 1) % reviews.length;
    showReview(reviewIndex);
  });
  showReview(0);

  const year = document.querySelector("#current-year");
  if (year) year.textContent = new Date().getFullYear();
})();
