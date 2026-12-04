'use strict';
let waterPanel=null;
const waterControls=[
 ['inlet','Подача','Закрыта','Открыта'],
 ['filter','Маршрут','В обход','Через фильтр'],
 ['drain','Слив','Закрыт','Открыт']
];
function waterFault(s){
 if(!s.inlet)return 'Поток не дошёл до установки. Проверь подачу.';
 if(s.drain)return 'Вода уходит в слив. Перекрой его и повтори проверку.';
 if(!s.filter)return 'Вода миновала фильтр. Направь её на очистку.';
 return '';
}
function openWaterPanel(task){
 waterPanel={task,inlet:false,filter:false,drain:true,checked:false,timer:null};
 show('Вода в контуре','<p>Подай конденсат через очистку, проверь пробу и пополни бак.</p>',[],'БИОС · ВОДОСНАБЖЕНИЕ');
 const panel=document.createElement('section');panel.className='water-panel';
 panel.innerHTML=`<div class="water-plate"><span>БИОС · СХЕМА № 02</span><b>ВОДЯНОЙ КОНТУР</b></div>
 <svg viewBox="0 0 500 188" class="water-diagram" role="img" aria-label="Схема труб: конденсат, фильтр, проба, бак и ответвление в слив">
 <path data-pipe="inlet" d="M46 88H145"/>
 <path data-pipe="filter" d="M145 88V51H248V88"/>
 <path data-pipe="bypass" d="M145 88V119H248V88"/>
 <path data-pipe="sample" d="M248 88H354"/>
 <path data-pipe="drain" d="M277 88V151H325"/>
 <path data-pipe="tank" d="M354 88H427"/>
 <rect x="19" y="65" width="55" height="47" rx="7" class="water-unit"/>
 <path class="water-icon" d="M47 75c-2 8-12 15-12 22a12 12 0 0 0 24 0c0-7-10-14-12-22z"/>
 <rect x="166" y="33" width="62" height="36" rx="5" class="water-unit"/>
 <rect x="323" y="70" width="61" height="36" rx="5" class="water-unit"/>
 <rect x="424" y="54" width="57" height="74" rx="6" class="water-unit"/>
 <rect id="tankLiquid" x="431" y="118" width="43" height="0" rx="3" class="water-liquid"/>
 <g><text x="46" y="135">СБОР</text><text x="196" y="56">ФИЛЬТР</text><text x="196" y="145">ОБХОД</text><text x="354" y="94">ПРОБА</text><text x="452" y="149">БАК</text><text x="323" y="177">СЛИВ</text></g>
 </svg>
 <div class="water-valves">${waterControls.map(([key,label])=>'<button type="button" id="water-'+key+'"><i aria-hidden="true"></i><span>'+label+'</span><b></b></button>').join('')}</div>
 <div class="water-gauges"><span>Поток <b id="waterFlow"></b></span><span>Бак <b id="waterLevel"></b></span></div>
 <p class="water-feedback" id="waterFeedback" role="status">Сверь положение вентилей со схемой. Слив открыт, подача закрыта.</p>
 <div class="water-actions"><button type="button" id="waterCheck">Проверить пробу</button><button type="button" class="primary" id="waterFill">Наполнить бак</button></div>
 <p class="water-note">Учебная схема. Прозрачность воды сама по себе не подтверждает её безопасность.</p>`;
 $('modalBody').append(panel);
 const s=waterPanel;s.panel=panel;
 for(const [key] of waterControls)$('water-'+key).onclick=()=>{
  if(s!==waterPanel||s.timer!==null)return;
  s[key]=!s[key];s.checked=false;soundEffect('tap');
  refreshWater('Положение изменилось. Проверь пробу перед подачей в бак.');
 };
 $('waterCheck').onclick=()=>{
  if(s!==waterPanel||s.timer!==null)return;
  const fault=waterFault(s);s.checked=!fault;soundEffect(fault?'tap':'success');
  refreshWater(fault||'Проба прошла учебную проверку. Теперь можно наполнить бак.');
 };
 $('waterFill').onclick=()=>fillWater(s);
 refreshWater();
}
function refreshWater(message){
 const s=waterPanel;if(!s)return;
 const filling=s.timer!==null;
 for(const [key,,off,on] of waterControls){
  const button=$('water-'+key);button.disabled=filling;
  button.setAttribute('aria-pressed',String(s[key]));
  button.lastElementChild.textContent=s[key]?on:off;
 }
 const through=s.inlet&&!s.drain;
 const flow={inlet:s.inlet,filter:through&&s.filter,bypass:through&&!s.filter,sample:through,drain:s.inlet&&s.drain,tank:filling};
 for(const line of s.panel.querySelectorAll('[data-pipe]'))line.classList.toggle('flowing',!!flow[line.dataset.pipe]);
 const level=filling?Math.max(state.water,90):state.water;
 $('tankLiquid').setAttribute('height',String(60*level/100));
 $('tankLiquid').setAttribute('y',String(118-60*level/100));
 $('waterLevel').textContent=Math.round(level)+'%';
 $('waterFlow').textContent=!s.inlet?'Нет подачи':s.drain?'Уходит в слив':s.filter?'Через фильтр':'В обход';
 $('waterCheck').disabled=filling;
 $('waterFill').disabled=!s.checked||filling;
 if(message)$('waterFeedback').textContent=message;
}
function fillWater(s){
 if(s!==waterPanel||s.timer!==null||!s.checked||waterFault(s)||s.task!==currentTask())return;
 s.timer=setTimeout(()=>{
  if(s!==waterPanel||!$('modal').open||s.panel.parentElement!==$('modalBody')||s.task!==currentTask())return;
  waterPanel=null;soundEffect('success');completeTask(s.task);update();save();
 },1200);
 refreshWater('Проверенная вода поступает в бак…');
}
$('modal').addEventListener('close',()=>{
 if(waterPanel?.timer!=null)clearTimeout(waterPanel.timer);
 waterPanel=null;
});
