const cars = [
  {brand:"Porsche",model:"911 Carrera",year:2025,power:388,engine:"3.0 л",type:"Купе",drive:"Задний",image:"https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=900&q=80",tag:"ЛЕГЕНДА"},
  {brand:"BMW",model:"M4 Competition",year:2024,power:510,engine:"3.0 л",type:"Купе",drive:"Полный",image:"https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=900&q=80",tag:"M PERFORMANCE"},
  {brand:"Mercedes-Benz",model:"AMG GT",year:2024,power:585,engine:"4.0 л",type:"Купе",drive:"Полный",image:"https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=900&q=80",tag:"AMG"},
  {brand:"Toyota",model:"Land Cruiser 300",year:2025,power:415,engine:"3.5 л",type:"Внедорожник",drive:"Полный",image:"https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=900&q=80",tag:"OFF-ROAD"},
  {brand:"Audi",model:"RS 6 Avant",year:2024,power:600,engine:"4.0 л",type:"Универсал",drive:"Полный",image:"https://images.unsplash.com/photo-1603584173870-7f23f283f6c7?auto=format&fit=crop&w=900&q=80",tag:"RS"},
  {brand:"LADA",model:"Vesta Sportline",year:2024,power:118,engine:"1.6 л",type:"Седан",drive:"Передний",image:"https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=900&q=80",tag:"RUSSIA"}
];
const grid=document.querySelector("#carGrid");
const search=document.querySelector("#searchInput");
const brand=document.querySelector("#brandFilter");
const type=document.querySelector("#typeFilter");
const sort=document.querySelector("#sortFilter");
const count=document.querySelector("#resultsCount");
const empty=document.querySelector("#emptyState");
const dialog=document.querySelector("#carDialog");
const dialogTitle=document.querySelector("#dialogTitle");
const dialogSpecs=document.querySelector("#dialogSpecs");
[...new Set(cars.map(car=>car.brand))].sort().forEach(name=>{const option=document.createElement("option");option.value=name;option.textContent=name;brand.append(option)});
function render(){
  const query=search.value.trim().toLowerCase();
  let filtered=cars.filter(car=>(!query||`${car.brand} ${car.model}`.toLowerCase().includes(query))&&(!brand.value||car.brand===brand.value)&&(!type.value||car.type===type.value));
  if(sort.value==="power")filtered.sort((a,b)=>b.power-a.power);
  if(sort.value==="year")filtered.sort((a,b)=>b.year-a.year);
  count.textContent=`${filtered.length} ${filtered.length===1?"автомобиль":"автомобилей"}`;
  empty.hidden=filtered.length>0;
  grid.innerHTML=filtered.map(car=>`<article class="car-card">
    <div class="car-photo" style="background-image:url('${car.image}')"><span class="car-year">${car.year}</span></div>
    <div class="car-info"><div class="car-make">${car.brand.toUpperCase()} · ${car.tag}</div><h3 class="car-name">${car.model}</h3>
      <div class="specs"><div class="spec"><strong>${car.power} л.с.</strong><span>МОЩНОСТЬ</span></div><div class="spec"><strong>${car.engine}</strong><span>ДВИГАТЕЛЬ</span></div><div class="spec"><strong>${car.drive}</strong><span>ПРИВОД</span></div></div>
      <div class="card-bottom"><span class="car-type">${car.type}</span><button class="details-btn" data-model="${car.brand} ${car.model}">ХАРАКТЕРИСТИКИ ↗</button></div>
    </div></article>`).join("");
}
[search,brand,type,sort].forEach(el=>el.addEventListener(el===search?"input":"change",render));
document.querySelectorAll(".brand-list button").forEach(button=>button.addEventListener("click",()=>{brand.value=button.dataset.brand;document.querySelector("#catalog").scrollIntoView({behavior:"smooth"});render()}));
grid.addEventListener("click",event=>{const button=event.target.closest("[data-model]");if(!button)return;const car=cars.find(item=>item.brand+" "+item.model===button.dataset.model);if(!car)return;dialogTitle.textContent=car.brand+" "+car.model;const details=[["Год выпуска",car.year],["Мощность",car.power+" л.с."],["Двигатель",car.engine],["Тип кузова",car.type],["Привод",car.drive],["Марка",car.brand]];dialogSpecs.innerHTML=details.map(([label,value])=>"<div class=\"dialog-spec\"><strong>"+value+"</strong><span>"+label.toUpperCase()+"</span></div>").join("");dialog.showModal()});
document.querySelector("#dialogClose").addEventListener("click",()=>dialog.close());
dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close()});
render();