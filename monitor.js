'use strict';

// The perimeter is a schematic view; observers never enter the sealed rooms.
const patrolStops=[[.13,.17],[.87,.17],[.87,.83],[.13,.83]];
function patrolPosition(seconds,offset=0){
 const phase=((seconds+offset)%32+32)%32/8;
 const index=Math.floor(phase),progress=phase-index;
 const a=patrolStops[index],b=patrolStops[(index+1)%4],u=Math.min(1,progress/.72);
 return {x:a[0]+(b[0]-a[0])*u,y:a[1]+(b[1]-a[1])*u,walking:u<1,station:(index+1)%4,direction:b[0]<a[0]?-1:1};
}
function monitoringReadings(){
 return {light:state.light?'Восстановлен':'Лампы отключены',water:Math.round(clamp(state.water,0,100)),crew:Math.round(clamp(state.energy,0,100))};
}
let monitorView=null,monitorClock=0;
function openMonitoring(){
 if(!started)return;
 show('Пост наблюдения','<p>За герметичным контуром дежурят лаборант и техник. Они обходят установку, сверяют показания и передают записи экипажу.</p>',[{text:'К плану БИОСа',fn:openMap},{text:'Вернуться в отсек',primary:true,fn:close}],'БИОС · ВНЕШНИЙ КОНТУР');
 const board=document.createElement('section');board.className='monitor-board';
 board.innerHTML=`<div class="monitor-plate"><b>БИОС · КОНТУР № 03</b><span>ВНЕШНИЙ ОБХОД</span></div>
 <div class="monitor-map"><div class="monitor-route"></div><div class="monitor-rooms">${rooms.map((r,i)=>'<div class="monitor-room" data-monitor-room="'+i+'"><img alt="" src="assets/'+(r.image==='living'?'living-v12':r.image)+'.png"><span>'+['Пшеница','Овощи','Хлорелла','Экипаж'][i]+'</span></div>').join('')}</div><canvas id="monitorPatrol" width="600" height="340" aria-hidden="true"></canvas></div>
 <p class="monitor-duty" id="monitorDuty"></p>
 <div class="monitor-readings"><div><small>СВЕТ В КУЛЬТИВАТОРЕ</small><b id="monitorLight"></b></div><div><small>ЗАПАС ВОДЫ</small><b id="monitorWater"></b></div><div><small>БОДРОСТЬ ГЕРОЯ</small><b id="monitorCrew"></b></div></div>
 <p class="monitor-note">Вода и бодрость показаны по игровой шкале. Пост наблюдения не меняет эти показатели.</p>`;
 $('modalBody').insertBefore(board,$('modalBody').lastElementChild);
 monitorView=board;paintMonitoring(0);
}
function paintMonitoring(dt){
 if(!monitorView)return;
 if(!$('modal').open||monitorView.parentElement!==$('modalBody')){monitorView=null;return;}
 const c=$('monitorPatrol'),p=c.getContext('2d');
 if(!document.hidden&&!reducedMotion&&!paused)monitorClock+=Math.max(0,dt||0);
 p.clearRect(0,0,600,340);
 const readings=monitoringReadings(),set=(id,value)=>{const el=$(id);if(el.textContent!==value)el.textContent=value;};
 set('monitorLight',readings.light);set('monitorWater',readings.water+'%');set('monitorCrew',readings.crew+'%');
 const duties=['свет в фитотронах','запас воды','бодрость экипажа','состояние культиватора'];
 const staff=[['Лаборант','#e7d9ac',0],['Техник','#bd8754',16]];
 const status=staff.map(([name,coat,offset],i)=>{
  const a=patrolPosition(reducedMotion?7:monitorClock,offset);
  const swing=a.walking&&!reducedMotion?Math.sin(monitorClock*10+i)*5:0;
  p.save();p.translate(a.x*600,a.y*340);
  p.fillStyle='#101b19aa';p.beginPath();p.ellipse(0,1,13,4,0,0,7);p.fill();
  p.strokeStyle='#182c29';p.lineWidth=5;p.lineCap='round';
  p.beginPath();p.moveTo(-5,-12);p.lineTo(-5+swing,0);p.moveTo(5,-12);p.lineTo(5-swing,0);p.stroke();
  p.fillStyle=coat;p.strokeStyle='#172521';p.lineWidth=2;
  p.beginPath();p.roundRect(-10,-30,20,21,5);p.fill();p.stroke();
  p.fillStyle='#e3b28a';p.beginPath();p.arc(0,-36,7,0,7);p.fill();
  p.fillStyle=i?'#334347':'#624739';p.beginPath();p.arc(0,-38,7,Math.PI,2*Math.PI);p.fill();
  p.fillStyle='#2b4b43';p.fillRect(a.direction*6-4,-23,8,10);
  p.fillStyle='#fff0c8';p.font='bold 13px sans-serif';p.textAlign='center';p.fillText(name,0,17);p.restore();
  return name+(a.walking?' идёт к посту':' сверяет '+duties[a.station]);
 });
 set('monitorDuty',status.join(' · '));
}
const mapBeforeMonitoring=openMap;
openMap=function(){
 mapBeforeMonitoring();if(!started)return;
 const button=document.createElement('button');button.className='monitor-entry';button.textContent='Пост наблюдения · внешний обход';button.onclick=openMonitoring;
 $('modalBody').append(button);
};
$('mapButton').onclick=openMap;
const drawBeforeMonitoring=draw;
draw=function(t,dt){drawBeforeMonitoring(t,dt);paintMonitoring(dt);};

// Draw the lighting change on the actual tanks, behind crew and interaction markers.
function drawCultivatorActivity(t){
 const lit=!!state.light;
 ctx.save();
 for(const x of [540,756,976]){
  ctx.save();ctx.beginPath();ctx.roundRect(x-61,116,122,181,22);ctx.clip();
  ctx.fillStyle=lit?'#dbff7726':'#112725a8';ctx.fillRect(x-62,115,124,185);
  if(lit&&!reducedMotion)for(let n=0;n<9;n++){
   const y=284-((t*(14+n%4*3)+n*29+x)%149);
   const px=x+((n*47)%92)-46+Math.sin(t*1.7+n)*3;
   ctx.strokeStyle='rgba(239,255,186,'+(.15+n%3*.13)+')';
   ctx.beginPath();ctx.arc(px,y,2+n%3,0,7);ctx.stroke();
  }
  ctx.restore();
  if(lit){const glow=ctx.createRadialGradient(x,363,4,x,363,128);glow.addColorStop(0,'#e3ff7960');glow.addColorStop(1,'#e3ff7900');ctx.fillStyle=glow;ctx.fillRect(x-128,332,256,105);}
 }
 ctx.fillStyle=lit?'#c9fd83':'#e5975f';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=lit?12:4;
 ctx.beginPath();ctx.arc(1181,248,5,0,7);ctx.fill();ctx.restore();
}
