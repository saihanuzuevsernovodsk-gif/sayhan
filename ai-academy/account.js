const demoCourses = [
  { id: "ai-start", name: "AI с нуля", tag: "БАЗОВЫЙ УРОВЕНЬ", description: "Освой основы работы с нейросетями и научись формулировать точные запросы.", lessons: ["Знакомство с искусственным интеллектом", "Основы промптинга", "AI в повседневных задачах", "Практический мини-проект"] },
  { id: "ai-visual", name: "AI-дизайн и визуал", tag: "КРЕАТИВНОЕ НАПРАВЛЕНИЕ", description: "Создавай изображения и визуальные концепции с помощью генеративных инструментов.", lessons: ["Визуальный язык", "Промпты для изображений", "Итерации и редактирование", "Итоговая серия"] },
  { id: "ai-code", name: "Разработка с AI", tag: "СОЗДАНИЕ ПРОЕКТОВ", description: "Создавай сайты с помощью AI, разбирай код и публикуй свои проекты.", lessons: ["Как работает веб", "Постановка задач для AI", "Создание интерфейса", "Отладка и улучшение", "Git и GitHub", "Публикация проекта"] },
  { id: "ai-auto", name: "AI-автоматизация", tag: "РАБОЧИЕ ПРОЦЕССЫ", description: "Соединяй сервисы, автоматизируй повторяющиеся задачи и проверяй результат.", lessons: ["Основы автоматизации", "Карта рабочего процесса", "AI внутри процесса", "Сборка и тестирование"] }
];
const API = String(window.NEURAL_API_URL || "").replace(/\/$/, "");
const TOKEN_KEY = "neuralAcademyAccessToken";
const $ = selector => document.querySelector(selector);
let mode = "login";
let account = null;
let progress = {};

function setStatus(message, type = "") {
  const node = $("#statusMessage");
  node.textContent = message;
  node.className = "account-status" + (type ? " " + type : "");
}
function setMode(nextMode) {
  mode = nextMode;
  document.querySelectorAll(".auth-tab").forEach(button => button.classList.toggle("active", button.dataset.mode === mode));
  $("#authName").hidden = mode !== "register";
  $("#authName").required = mode === "register";
  $("#authPassword").autocomplete = mode === "register" ? "new-password" : "current-password";
  $("#authSubmit").innerHTML = mode === "register" ? "Создать аккаунт <span>↗</span>" : "Войти <span>↗</span>";
}
function getToken() { return sessionStorage.getItem(TOKEN_KEY); }
function authHeaders() {
  const token = getToken();
  return token ? { Authorization: "Bearer " + token, "Content-Type": "application/json" } : { "Content-Type": "application/json" };
}
async function api(path, options = {}) {
  if (!API) throw new Error("Сервер ещё не подключён. После развёртывания backend укажи его адрес в api-config.js.");
  const response = await fetch(API + path, { ...options, headers: { ...authHeaders(), ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Ошибка сервера. Попробуй позже.");
  return data;
}
function showAuth() {
  account = null; progress = {};
  $("#authPanel").hidden = false;
  $("#accountContent").hidden = true;
  setStatus(API ? "Войди в аккаунт или создай новый." : "Backend пока не развёрнут. Настройка сервера требуется перед регистрацией.", API ? "" : "warning");
}
function renderAccount() {
  $("#authPanel").hidden = true;
  $("#accountContent").hidden = false;
  $("#profileName").textContent = account.name;
  $("#profileEmail").textContent = account.email;
  let total = 0, done = 0;
  const cards = demoCourses.filter(course => account.courseIds.includes(course.id));
  $("#enrolledCourses").innerHTML = cards.map(course => {
    const checks = course.lessons.map((_, index) => Boolean(progress[course.id]?.includes(index)));
    const completed = checks.filter(Boolean).length;
    total += checks.length; done += completed;
    return '<article class="enrolled-card"><div class="enrolled-top"><small>' + course.tag + '</small><small>' + completed + '/' + course.lessons.length + ' УРОКА</small></div><h3>' + course.name + '</h3><p>' + course.description + '</p><div class="progress-track"><div class="progress-fill" style="width:' + (completed / course.lessons.length * 100) + '%"></div></div><div class="progress-meta"><span>Прогресс обучения</span><strong>' + Math.round(completed / course.lessons.length * 100) + '%</strong></div><div class="lesson-list">' + course.lessons.map((lesson, index) => '<label class="lesson-row"><input type="checkbox" data-course="' + course.id + '" data-lesson="' + index + '" ' + (checks[index] ? "checked" : "") + '> <span>' + lesson + '</span></label>').join("") + '</div></article>';
  }).join("");
  if (!cards.length) $("#enrolledCourses").innerHTML = '<div class="empty-courses"><strong>Пока нет доступных курсов</strong><p>Когда администратор подключит выдачу доступа после оплаты, купленные программы появятся здесь.</p><a class="text-link" href="index.html#courses">Посмотреть каталог ↗</a></div>';
  $("#courseCount").textContent = cards.length;
  $("#lessonCount").textContent = done;
  $("#overallProgress").textContent = total ? Math.round(done / total * 100) + "%" : "0%";
  document.querySelectorAll("[data-course][data-lesson]").forEach(input => input.addEventListener("change", async () => {
    input.disabled = true;
    try {
      const courseId = input.dataset.course;
      const lessonIndex = Number(input.dataset.lesson);
      const data = await api("/api/progress", { method: "PUT", body: JSON.stringify({ courseId, lessonIndex, completed: input.checked }) });
      progress = data.progress;
      renderAccount();
      setStatus("Прогресс сохранён в аккаунте.", "success");
    } catch (error) {
      input.checked = !input.checked;
      input.disabled = false;
      setStatus(error.message, "error");
    }
  }));
}
async function loadAccount() {
  try {
    const data = await api("/api/account");
    account = data.user;
    progress = data.progress || {};
    renderAccount();
    setStatus("Ты вошёл в аккаунт. Прогресс синхронизируется с сервером.", "success");
  } catch (error) {
    sessionStorage.removeItem(TOKEN_KEY);
    showAuth();
    if (API) setStatus(error.message, "error");
  }
}
document.querySelectorAll(".auth-tab").forEach(button => button.addEventListener("click", () => setMode(button.dataset.mode)));
$("#authForm").addEventListener("submit", async event => {
  event.preventDefault();
  const submit = $("#authSubmit");
  submit.disabled = true;
  setStatus(mode === "register" ? "Создаём аккаунт…" : "Выполняем вход…");
  try {
    const payload = { email: $("#authEmail").value.trim(), password: $("#authPassword").value };
    if (mode === "register") payload.name = $("#authName").value.trim();
    const data = await api("/api/auth/" + mode, { method: "POST", body: JSON.stringify(payload) });
    sessionStorage.setItem(TOKEN_KEY, data.token);
    $("#authForm").reset();
    await loadAccount();
  } catch (error) {
    setStatus(error.message, "error");
  } finally { submit.disabled = false; }
});
$("#logoutButton").addEventListener("click", () => {
  sessionStorage.removeItem(TOKEN_KEY);
  showAuth();
  setMode("login");
  setStatus("Ты вышел из аккаунта.");
});
$("#year").textContent = new Date().getFullYear();
setMode("login");
if (getToken()) loadAccount(); else showAuth();