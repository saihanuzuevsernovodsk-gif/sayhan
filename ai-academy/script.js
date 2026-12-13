const courses = {
  "ai-start": { name: "AI с нуля", price: 4900 },
  "ai-visual": { name: "AI-дизайн и визуал", price: 5900 },
  "ai-code": { name: "Разработка с AI", price: 7900 },
  "ai-auto": { name: "AI-автоматизация", price: 6900 }
};
const cart = new Map();
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const cartDrawer = $("#cartDrawer");
const cartOverlay = $("#cartOverlay");
const toast = $("#toast");
let toastTimer;

$("#year").textContent = new Date().getFullYear();

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2300);
}

function openCart() {
  cartDrawer.classList.add("open");
  cartOverlay.classList.add("open");
  cartDrawer.setAttribute("aria-hidden", "false");
  document.body.classList.add("locked");
}
function closeCart() {
  cartDrawer.classList.remove("open");
  cartOverlay.classList.remove("open");
  cartDrawer.setAttribute("aria-hidden", "true");
  document.body.classList.remove("locked");
}
$("#cartOpen").addEventListener("click", openCart);
$("#cartClose").addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);

function renderCart() {
  const count = [...cart.values()].reduce((sum, item) => sum + item.qty, 0);
  const total = [...cart.values()].reduce((sum, item) => sum + item.price * item.qty, 0);
  $("#cartCount").textContent = count;
  $("#drawerCount").textContent = count;
  $("#cartTotal").textContent = total.toLocaleString("ru-RU") + " ₽";
  $("#checkoutButton").disabled = count === 0;
  const items = $("#cartItems");
  if (!cart.size) {
    items.innerHTML = '<div class="cart-empty">Здесь пока пусто.<br>Самое время выбрать первый курс.</div>';
    return;
  }
  items.innerHTML = [...cart.entries()].map(([id, item]) => `
    <div class="cart-item">
      <div><h3>${item.name}</h3><p>${item.price.toLocaleString("ru-RU")} ₽ · Количество: ${item.qty}</p></div>
      <button class="remove-item" data-remove="${id}" aria-label="Удалить ${item.name}">Удалить ×</button>
    </div>`).join("");
  $$("[data-remove]", items).forEach(button => button.addEventListener("click", () => {
    cart.delete(button.dataset.remove);
    renderCart();
  }));
}

$$("[data-add]").forEach(button => button.addEventListener("click", () => {
  const id = button.dataset.add;
  const course = courses[id];
  if (!course) return;
  const current = cart.get(id);
  cart.set(id, { ...course, qty: current ? current.qty + 1 : 1 });
  renderCart();
  showToast("Курс добавлен в корзину");
}));

$$("[data-filter]").forEach(button => button.addEventListener("click", () => {
  $$("[data-filter]").forEach(item => item.classList.toggle("active", item === button));
  const filter = button.dataset.filter;
  $$(".course-card").forEach(card => {
    card.hidden = filter !== "all" && !card.dataset.category.split(" ").includes(filter);
  });
}));

const menuToggle = $("#menuToggle");
const mainNav = $("#mainNav");
menuToggle.addEventListener("click", () => {
  const isOpen = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});
$$(".main-nav a").forEach(link => link.addEventListener("click", () => {
  mainNav.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
}));

const leadModal = $("#leadModal");
function openModal() {
  leadModal.classList.add("open");
  leadModal.setAttribute("aria-hidden", "false");
  document.body.classList.add("locked");
}
function closeModal() {
  leadModal.classList.remove("open");
  leadModal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("locked");
}
$("#checkoutButton").addEventListener("click", () => {
  if (!cart.size) return;
  closeCart();
  openModal();
});
$("#modalClose").addEventListener("click", closeModal);
leadModal.addEventListener("click", event => {
  if (event.target === leadModal) closeModal();
});
$("#leadForm").addEventListener("submit", event => {
  event.preventDefault();
  $("#formSuccess").hidden = false;
  $("#leadForm").reset();
  cart.clear();
  renderCart();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeCart();
    closeModal();
  }
});
renderCart();