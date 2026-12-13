const demoCourses=[
{id:"ai-start",name:"AI с нуля",tag:"БАЗОВЫЙ УРОВЕНЬ",description:"Освой основы работы с нейросетями и научись формулировать точные запросы.",lessons:["Как устроен искусственный интеллект","Первый диалог с AI","Структура сильного промпта","Проверка и улучшение ответа"]},
{id:"ai-code",name:"Разработка с AI",tag:"СОЗДАНИЕ ПРОЕКТОВ",description:"Создавай сайты с помощью AI, разбирай код и публикуй свои проекты.",lessons:["Из чего состоит веб-сайт","HTML: структура страницы","CSS: оформление интерфейса","JavaScript: интерактивность"]}
];
const storageKey="neuralAcademyDemoProgressV1";
const progress=JSON.parse(localStorage.getItem(storageKey)||"{}");
const $=s=>document.querySelector(s);
function render(){
let total=0,done=0;
$("#enrolledCourses").innerHTML=demoCourses.map(course=>{
const checks=course.lessons.map((_,i)=>Boolean(progress[course.id]?.[i]));
const completed=checks.filter(Boolean).length;total+=checks.length;done+=completed;
return '<article class="enrolled-card"><div class="enrolled-top"><small>'+course.tag+'</small><small>'+completed+'/'+course.lessons.length+' УРОКА</small></div><h3>'+course.name+'</h3><p>'+course.description+'</p><div class="progress-track"><div class="progress-fill" style="width:'+(completed/course.lessons.length*100)+'%"></div></div><div class="progress-meta"><span>Прогресс обучения</span><strong>'+(Math.round(completed/course.lessons.length*100))+'%</strong></div><div class="lesson-list">'+course.lessons.map((lesson,i)=>'<label class="lesson-row"><input type="checkbox" data-course="'+course.id+'" data-lesson="'+i+'" '+(checks[i]?"checked":"")+'> <span>'+lesson+'</span></label>').join("")+'</div></article>';
}).join("");
$("#courseCount").textContent=demoCourses.length;
$("#lessonCount").textContent=done;
$("#overallProgress").textContent=Math.round(done/total*100)+"%";
document.querySelectorAll("[data-course][data-lesson]").forEach(input=>input.addEventListener("change",()=>{
const id=input.dataset.course,index=Number(input.dataset.lesson);
progress[id]=progress[id]||[];progress[id][index]=input.checked;
localStorage.setItem(storageKey,JSON.stringify(progress));render();
}));
}
$("#year").textContent=new Date().getFullYear();
$("#resetProgress").addEventListener("click",()=>{Object.keys(progress).forEach(key=>delete progress[key]);localStorage.removeItem(storageKey);render();});
render();