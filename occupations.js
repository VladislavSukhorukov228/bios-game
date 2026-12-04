'use strict';
// The walking anchor stays in the aisle; furniture supplies a separate drawing anchor.
let occupation=null;
const bedKeys=['bed','bed1','bed2'];
const workKeys=['wheat','vegetables','lab','panel','water'];
const poseNames={read:'Читает',rest:'Отдыхает',sit:'За столом',work:'Ведёт наблюдения'};
function visitPose(key,kind){
 const p=spots[key];occupation=null;
 const approach=kind==='sit'?[{x:1034,y:570},{x:907,y:738},{x:1046,y:911}][state.role]:p;
 travel(p.room,()=>planTo(approach,()=>{
   occupation={key,kind,i:state.role,room:p.room,x:state.x,y:state.y,start:lifeClock};
   if(kind==='rest'){changeNeed('energy',30);time(40);}
   if(kind==='read'){state.booksRead++;changeNeed('energy',10);time(20);}
   save();toast(kind==='read'?'Книга открыта. Чтобы встать, коснись свободного пола.':'Чтобы закончить, начни движение.');
 }));
}
const interactOrdinary=interact;
interact=function(key){
 const p=spots[key];if(!p)return;
 if(state.room!==p.room||!clearSegment(p.room,state,p)||Math.hypot(state.x-p.x,state.y-p.y)>125){go(key);return;}
 occupation=null;interactOrdinary(key);
 if(!$('modal').open)return;
 let opts=bedKeys[state.role]===key?[['Почитать лёжа','read']]:key==='table'?[['Сесть за стол','sit']]:workKeys.includes(key)?[['Поработать у станции','work']]:[];
 const group=$('modalBody').querySelector('.choices');
 if(group)for(const [title,kind] of opts){const b=document.createElement('button');b.textContent=title;b.onclick=()=>{close();visitPose(key,kind);};group.append(b);}
};
const planOrdinary=planTo;
planTo=function(p,after){occupation=null;planOrdinary(p,after);};
const manualOrdinary=movePlayerManual;
movePlayerManual=function(x,y){occupation=null;manualOrdinary(x,y);};
function poseFor(i,x,y){
 if(i===state.role)return occupation?.i===i&&occupation.room===state.room&&Math.hypot(x-occupation.x,y-occupation.y)<2?occupation:null;
 const n=npcs[i],p=spots[n.goal];
 if(!p||p.room!==n.room||n.route?.length||Math.hypot(x-p.x,y-p.y)>12)return null;
 const kind=bedKeys[i]===n.goal?'read':n.goal==='table'?'sit':workKeys.includes(n.goal)?'work':null;
 return kind?{kind,key:n.goal}:null;
}
function poseShape(points,color,edge='#394338'){
 ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=1.8;ctx.stroke();
}
function poseHand(x,y){
 ctx.fillStyle='#e5ae7f';ctx.strokeStyle='#644d39';ctx.lineWidth=1.4;ctx.beginPath();ctx.ellipse(x,y,4,3.5,-.25,0,Math.PI*2);ctx.fill();ctx.stroke();
}
function openBook(t){
 const leaf=(1+Math.cos(t*1.5))/2;
 poseShape([[-15,-5],[0,-2],[15,-7],[15,6],[1,11],[-15,7]],'#97613e');
 poseShape([[-13,-6],[0,-2],[13,-7],[13,4],[0,8],[-13,5]],'#f1dca6');
 poseShape([[0,-2],[12-24*leaf,-8],[12-24*leaf,4],[0,8]],'#f8e9c2','#9b8864');
 poseHand(-14,4);poseHand(14,2);
}
function paintOccupation(i,x,y){
 const a=poseFor(i,x,y),img=faceFor(i,lifeClock);if(!a||!img)return false;
 const t=reducedMotion?0:lifeClock+i,breath=Math.sin(t*1.7)*.9;
 const mix=a.start===undefined||reducedMotion?1:clamp((lifeClock-a.start)/.32,0,1);
 if(mix<1){ctx.save();ctx.globalAlpha=1-mix;characterBeforeDepth(i,x,y,false,false,lifeClock);ctx.restore();}
 let px=x,py=y,top=y-145;
 ctx.save();ctx.globalAlpha=mix;
 if(a.kind==='read'||a.kind==='rest'){
   px=[369,740,1095][i];py=153;top=py-36;
   ctx.translate(px,py);ctx.rotate([.09,0,-.05][i]);ctx.translate(0,breath);
   ctx.drawImage(img,0,0,img.width,img.height*.60,-28,-22,56,91);
   poseShape([[-31,53],[30,54],[38,115],[-42,115]],['#92945d','#b57851','#60817e'][i]);
   if(a.kind==='read'){ctx.translate(0,38);openBook(t);}
 }else if(a.kind==='sit'){
   [px,py]=[[1035,666],[949,753],[1041,815]][i];
   const art=images.seated;
   if(!art){ctx.restore();return false;}
   const src=[[131,21,437,696],[878,13,397,696],[1614,19,388,686]][i];
   const h=[135,144,147][i],w=h*src[2]/src[3],left=px-w*[.27,.18,.23][i];
   top=py-h*.69;const y0=top+breath*.4;
   // Mask only the actor: redrawing the entire table would erase another crew member.
   const tabletop=[[960,633],[1200,631],[1210,644],[1226,746],[1223,762],[973,770],[963,756]];
   const chairBack=[[1005,791],[1010,777],[1018,771],[1077,769],[1085,776],[1087,789],[1084,806],[1079,808],[1079,828],[1074,830],[1073,803],[1020,805],[1016,832],[1011,832],[1013,803]];
   function mask(poly){ctx.beginPath();ctx.rect(0,0,1536,1024);poly.forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip('evenodd');}
   ctx.save();mask(i===2?chairBack:tabletop);
   ctx.drawImage(art,...src,left,y0,w,h);ctx.restore();
   // Sleeves and hands rest above the tabletop while the thighs remain beneath.
   if(i<2){const fraction=i===0?.55:.53;
     ctx.drawImage(art,src[0],src[1],src[2],src[3]*fraction,left,y0,w,h*fraction);}
 }else{
   ctx.translate(x,y);const h=166*perspectiveSize(y),w=h*img.width/img.height;
   top=y-h;drawWalkingBody(img,i,w,h,0,0,t,ctx,1);
   ctx.translate(0,-h*.41+breath);ctx.rotate(-.12);
   poseShape([[-13,-6],[10,-6],[10,14],[-13,14]],'#705642');
   poseShape([[-11,-5],[8,-5],[8,12],[-11,12]],'#f1dfaf');
   const hand=4*Math.sin(t*3);ctx.strokeStyle='#38382d';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(hand,-1);ctx.lineTo(hand+7,-10);ctx.stroke();poseHand(hand+5,-6);poseHand(-12,6);
 }
 ctx.restore();
 ctx.save();ctx.globalAlpha=mix;ctx.font='bold 14px Trebuchet MS';ctx.textAlign='center';const label=(i===state.role?state.name:people[i].name)+' · '+poseNames[a.kind];const width=ctx.measureText(label).width+16;
 ctx.fillStyle='#fff3d9ec';ctx.beginPath();ctx.roundRect(px-width/2,top-27,width,20,6);ctx.fill();ctx.fillStyle='#30483b';ctx.fillText(label,px,top-12);ctx.restore();return true;
}
