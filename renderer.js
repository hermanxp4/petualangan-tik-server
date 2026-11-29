(() => {
  const THEMES = [
    ['#a9e4e6','#d7f3d6','#93cfb1','#65b98f','#559666','#386e59','#a96949','#e5ae62','#ffcf58'],
    ['#b5e7c6','#edf0c0','#83be8a','#3c9d78','#40885f','#305f50','#915e43','#d29b53','#ffd465'],
    ['#7ebdc6','#c9e9e3','#819f9b','#547b80','#566d6e','#354e54','#aa744f','#f2b65a','#ffda68'],
    ['#8ed4d4','#edf0c4','#a8cf8e','#77ab6e','#779953','#536d42','#bc8246','#efd16b','#ffdc63'],
    ['#88cce6','#e4f4ea','#80bfbd','#549a9f','#497f73','#345b59','#aa6848','#e6a75b','#ffd460'],
    ['#9fdaf2','#f7edd5','#9ab5ce','#748fb8','#647a9a','#40546d','#a06f64','#f0c56a','#fff077'],
    ['#91d9da','#d7f2e6','#83c5b2','#49a99d','#397e79','#2c5c61','#b77852','#f3bc63','#ffe071'],
    ['#b5c9eb','#f2e5d4','#a19ac6','#7d79a8','#665e88','#443d65','#9f705e','#eab966','#ffdf76'],
    ['#c0e1cf','#f2f0cb','#98c78f','#66a97a','#51826b','#375b4c','#a5784d','#e9ca6a','#ffd75c'],
    ['#9bd7e2','#f0e8d2','#91b7b6','#5a8d97','#426f7c','#2e5062','#a36852','#ffcc65','#ffe885']
  ].map(a => ({sky:a[0],top:a[1],far:a[2],near:a[3],ground:a[4],soil:a[5],block:a[6],blockTop:a[7],accent:a[8]}));
  const NAMES = ['LEMBAH PIXEL','HUTAN KABEL','GUA GADGET','PADANG SIRKUIT','KOTA DIGITAL','PUNCAK MONITOR','SUNGAI SINYAL','KASTIL KOMPONEN','NEGERI SOFTWARE','MENARA TIK'];
  const GROUND = 353;

  function makeWorld(level) {
    const i=level-1,width=2460+i%3*130,count=4+i%4,blockCount=level<=3?11:1;
    const obstacles=Array.from({length:count},(_,n)=>({x:300+n*(300+i%3*31),w:37+(n+i)%2*10,h:27+(n+i)%3*7,kind:(n+i)%2}));
    const platforms=[{x:190+i%2*25,y:263,w:102,h:18},{x:740+i%3*24,y:291,w:115,h:18},{x:1140+i%2*32,y:247,w:106,h:18},{x:1635+i%3*19,y:280,w:131,h:18},{x:1960,y:252,w:104,h:18}];
    const coins=Array.from({length:16},(_,n)=>({x:145+n*((width-350)/15),y:GROUND-(n%3===0?115:n%3===1?66:89),got:false,phase:n*.8}));
    const qx=510+i%4*58,questionY=GROUND-116,questionBlocks=Array.from({length:blockCount},(_,n)=>({x:blockCount===1?qx:Math.round(180+n*(width-390)/(blockCount-1)),y:questionY,answered:false}));
    return {level,width,qx:questionBlocks[0].x,questionY,questionBlocks,obstacles,platforms,coins,gateX:width-130,theme:THEMES[i%10],title:NAMES[i%10]};
  }

  function draw(ctx,game,settings,w=960,h=432) {
    const world=game.levelWorld||game.world,p=game.player;
    if(!world||!p)return;
    const t=world.theme,c=game.camera,clock=Number.isFinite(game.worldClock)?game.worldClock:(Number(game.clock)||0),level=world.level||game.level||1;
    ctx.clearRect(0,0,w,h);ctx.fillStyle=t.sky;ctx.fillRect(0,0,w,h);ctx.fillStyle=t.top;ctx.fillRect(0,h*.48,w,h*.52);
    drawSkyDetails(ctx,t,level,clock,w,h);
    ctx.save();ctx.translate(-c,0);
    drawLandscape(ctx,t,c,level,clock,w,h);
    drawPlatforms(ctx,world,t);drawGround(ctx,world,t,h);drawHazards(ctx,world,clock);drawCoins(ctx,world,clock);drawQuestion(ctx,world,t,clock);drawGate(ctx,world,game.questionDone);drawPlayer(ctx,p,game.character||settings.character,clock,game.accessory);
    ctx.restore();
  }

  function drawSkyDetails(ctx,t,level,clock,w,h) {
    if(level===3){ctx.fillStyle='rgba(32,73,80,.28)';ctx.fillRect(0,0,w,52);for(let i=0;i<8;i++){const x=(i*147+37)%w,drop=35+(i*29)%80;ctx.fillStyle='rgba(46,91,96,.45)';ctx.beginPath();ctx.moveTo(x-20,0);ctx.lineTo(x,drop);ctx.lineTo(x+19,0);ctx.fill()}return}
    for(let i=0;i<5;i++){const x=((i*237+85-clock*8)%(w+150)+w+150)%(w+150)-70,y=45+i%3*37,s=1+i%2*.25;ctx.fillStyle='rgba(255,255,255,.54)';ctx.fillRect(x+11*s,y,31*s,10*s);ctx.fillRect(x+4*s,y+8*s,46*s,9*s);ctx.fillRect(x+17*s,y-6*s,19*s,10*s)}
    if(level===6){ctx.fillStyle='rgba(255,255,255,.76)';for(let i=0;i<18;i++){const x=(i*93+22)%w,y=(i*43+24+clock*7)%190;ctx.fillRect(x,y,2+(i%2),2+(i%2))}}
    if(level===7){ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=3;for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(w-128,98,31+i*13,Math.PI*1.15,Math.PI*1.85);ctx.stroke()}}
    if(level===10){ctx.fillStyle='rgba(255,244,198,.85)';ctx.beginPath();ctx.arc(w-120,72,24,0,Math.PI*2);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.42)';ctx.lineWidth=2;for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(w-120,72,34+i*13,Math.PI*1.15,Math.PI*1.85);ctx.stroke()}return}
    ctx.fillStyle='rgba(255,222,124,.82)';ctx.beginPath();ctx.arc(w-120,72,28,0,Math.PI*2);ctx.fill();ctx.fillStyle='rgba(255,255,255,.3)';ctx.beginPath();ctx.arc(w-120,72,37,0,Math.PI*2);ctx.fill();
  }

  function drawLandscape(ctx,t,c,level,clock,w,h) {
    switch(level){
      case 1: drawPixelValley(ctx,t,c);break;
      case 2: drawCableForest(ctx,t,c,clock);break;
      case 3: drawGadgetCave(ctx,t,c);break;
      case 4: drawCircuitField(ctx,t,c);break;
      case 5: drawDigitalCity(ctx,t,c);break;
      case 6: drawMonitorPeaks(ctx,t,c);break;
      case 7: drawSignalRiver(ctx,t,c,clock);break;
      case 8: drawComponentCastle(ctx,t,c);break;
      case 9: drawSoftwareSky(ctx,t,c,clock);break;
      default: drawSignalTower(ctx,t,c,clock,w);
    }
  }

  function drawPixelValley(ctx,t,c){
    ctx.fillStyle=t.far;for(let i=-1;i<6;i++){const x=i*325-c*.18%325,hh=90+(i*17+7)%55;ctx.beginPath();ctx.moveTo(x-15,GROUND);ctx.lineTo(x+150,GROUND-hh);ctx.lineTo(x+305,GROUND);ctx.fill()}
    ctx.fillStyle=t.near;for(let i=-1;i<7;i++){const x=i*238-c*.34%238,hh=40+(i*23+13)%43;ctx.beginPath();ctx.moveTo(x-10,GROUND);ctx.quadraticCurveTo(x+90,GROUND-hh*1.7,x+190,GROUND);ctx.fill()}
    for(let i=0;i<12;i++){const x=i*197-c*.23%197+40,y=GROUND-35-i%3*15;ctx.fillStyle='#417f74aa';ctx.fillRect(x+10,y-42,9,46);ctx.fillRect(x,y-41,29,24);ctx.fillRect(x+4,y-54,21,16);ctx.fillStyle='#e8d99588';ctx.fillRect(x+6,y-34,4,4);ctx.fillRect(x+18,y-27,4,4)}
  }
  function drawCableForest(ctx,t,c,clock){
    ctx.fillStyle=t.far;for(let i=-1;i<9;i++){const x=i*185-c*.16%185,h=92+(i*31%65);ctx.fillRect(x+70,GROUND-h,14,h);ctx.fillRect(x+42,GROUND-h+20,68,12);ctx.fillRect(x+50,GROUND-h+7,8,18);ctx.fillRect(x+87,GROUND-h+7,8,18);ctx.fillStyle=t.near;ctx.fillRect(x+22,GROUND-h-11,112,8);ctx.fillStyle=t.far}
    ctx.strokeStyle='#387c73aa';ctx.lineWidth=5;for(let i=-1;i<8;i++){const x=i*215-c*.24%215;ctx.beginPath();ctx.moveTo(x,GROUND-160);ctx.bezierCurveTo(x+52,GROUND-115,x+94,GROUND-184,x+160,GROUND-126);ctx.stroke();ctx.fillStyle='#ffd76c';ctx.fillRect(x+76,GROUND-151+Math.sin(clock*2+i)*3,8,8)}
    ctx.fillStyle=t.near;for(let i=-1;i<10;i++){const x=i*167-c*.3%167;ctx.fillRect(x+24,GROUND-47,9,47);ctx.fillRect(x+7,GROUND-76,44,34);ctx.fillRect(x+13,GROUND-91,31,23)}
  }
  function drawGadgetCave(ctx,t,c){
    ctx.fillStyle='#456d70';for(let i=-1;i<8;i++){const x=i*205-c*.19%205,depth=62+(i*37%66);ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+205,0);ctx.lineTo(x+194,depth*.55);ctx.lineTo(x+163,depth);ctx.lineTo(x+140,depth*.55);ctx.lineTo(x+105,depth*1.05);ctx.lineTo(x+77,depth*.52);ctx.lineTo(x+49,depth*.9);ctx.lineTo(x+23,depth*.4);ctx.closePath();ctx.fill()}
    ctx.fillStyle=t.far;for(let i=-1;i<7;i++){const x=i*270-c*.22%270;ctx.fillRect(x+18,GROUND-116,22,116);ctx.fillRect(x+4,GROUND-125,51,19);ctx.fillRect(x+10,GROUND-137,37,15);ctx.fillStyle='#77dfd1';ctx.fillRect(x+24,GROUND-94,8,10);ctx.fillStyle=t.far}
    ctx.fillStyle='#a984bb';for(let i=-1;i<9;i++){const x=i*155-c*.33%155+30;ctx.beginPath();ctx.moveTo(x,GROUND);ctx.lineTo(x+14,GROUND-41-i%3*8);ctx.lineTo(x+27,GROUND);ctx.fill();ctx.fillStyle='#d6b7f3';ctx.fillRect(x+12,GROUND-28,3,12);ctx.fillStyle='#a984bb'}
  }
  function drawCircuitField(ctx,t,c){
    ctx.fillStyle=t.far;for(let i=-1;i<7;i++){const x=i*260-c*.17%260;ctx.fillRect(x,GROUND-105,210,105);ctx.fillStyle=t.near;ctx.fillRect(x+18,GROUND-121,76,16);ctx.fillRect(x+122,GROUND-78,56,8);ctx.fillRect(x+172,GROUND-116,8,40);ctx.fillStyle=t.far;ctx.strokeStyle='#d8df7c88';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x+40,GROUND-102);ctx.lineTo(x+40,GROUND-75);ctx.lineTo(x+124,GROUND-75);ctx.lineTo(x+124,GROUND-53);ctx.stroke();ctx.fillStyle='#ffdc63';ctx.beginPath();ctx.arc(x+124,GROUND-75,5,0,Math.PI*2);ctx.fill();ctx.fillStyle=t.far}
    ctx.strokeStyle='#eff2bd99';ctx.lineWidth=2;for(let i=-1;i<9;i++){const x=i*180-c*.27%180;ctx.beginPath();ctx.moveTo(x,GROUND-35);ctx.lineTo(x+55,GROUND-35);ctx.lineTo(x+55,GROUND-58);ctx.lineTo(x+135,GROUND-58);ctx.stroke()}
  }
  function drawDigitalCity(ctx,t,c){
    for(let i=-1;i<10;i++){const x=i*143-c*.2%143,bh=90+(i*47%108),bw=86+(i*17%34);ctx.fillStyle=i%2?'#679a9b':'#6698ad';ctx.fillRect(x,GROUND-bh,bw,bh);ctx.fillStyle=t.far;ctx.fillRect(x+7,GROUND-bh-12,bw-14,13);ctx.fillStyle='#ffe99b99';for(let wy=GROUND-bh+18;wy<GROUND-16;wy+=24)for(let wx=x+11;wx<x+bw-8;wx+=22)ctx.fillRect(wx,wy,8,11);ctx.fillStyle=t.near;ctx.fillRect(x+bw*.45,GROUND-bh-23,6,15)}
    ctx.fillStyle='#d7f1e7';for(let i=0;i<5;i++){const x=i*255-c*.35%255;ctx.fillRect(x+32,GROUND-59,45,24);ctx.fillRect(x+20,GROUND-40,65,7)}
  }
  function drawMonitorPeaks(ctx,t,c){
    for(let i=-1;i<7;i++){const x=i*280-c*.18%280,peak=120+(i*31%75);ctx.fillStyle=t.far;ctx.beginPath();ctx.moveTo(x,GROUND);ctx.lineTo(x+140,GROUND-peak);ctx.lineTo(x+281,GROUND);ctx.fill();ctx.fillStyle='#fff5e8';ctx.beginPath();ctx.moveTo(x+140,GROUND-peak);ctx.lineTo(x+111,GROUND-peak+42);ctx.lineTo(x+143,GROUND-peak+34);ctx.lineTo(x+163,GROUND-peak+62);ctx.closePath();ctx.fill()}
    ctx.fillStyle=t.near;for(let i=-1;i<6;i++){const x=i*310-c*.3%310;ctx.fillRect(x+38,GROUND-58,115,56);ctx.fillStyle='#dff7f7';ctx.fillRect(x+46,GROUND-51,99,36);ctx.fillStyle='#597c99';ctx.fillRect(x+53,GROUND-45,85,24);ctx.fillStyle=t.near;ctx.fillRect(x+20,GROUND-4,151,8)}
  }
  function drawSignalRiver(ctx,t,c,clock){
    ctx.fillStyle='#73bec0';ctx.beginPath();ctx.moveTo(-c*.14,GROUND-38);for(let x=-40;x<3100;x+=80){ctx.quadraticCurveTo(x+40,GROUND-70+Math.sin(clock+x*.01)*5,x+80,GROUND-38)}ctx.lineTo(3100,GROUND);ctx.lineTo(-c*.14,GROUND);ctx.fill();ctx.strokeStyle='#e6fbdeaa';ctx.lineWidth=4;for(let i=-1;i<13;i++){const x=i*155-c*.28%155,y=GROUND-51+(i%3)*12;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+18,y-9,x+36,y);ctx.stroke()}
    ctx.fillStyle=t.far;for(let i=-1;i<7;i++){const x=i*300-c*.18%300;ctx.fillRect(x+140,GROUND-154,7,116);ctx.fillRect(x+122,GROUND-143,44,5);ctx.fillRect(x+130,GROUND-127,28,5);ctx.fillStyle='#ffd26e';ctx.beginPath();ctx.arc(x+143,GROUND-158,6+Math.sin(clock*3+i)*2,0,Math.PI*2);ctx.fill();ctx.fillStyle=t.far}
  }
  function drawComponentCastle(ctx,t,c){
    ctx.fillStyle=t.far;for(let i=-1;i<7;i++){const x=i*280-c*.18%280,bw=150+(i%2)*24,bh=100+(i*31%50);ctx.fillRect(x+25,GROUND-bh,bw,bh);ctx.fillRect(x+12,GROUND-bh-18,32,22);ctx.fillRect(x+63,GROUND-bh-28,38,33);ctx.fillRect(x+118,GROUND-bh-18,34,22);ctx.fillStyle=t.near;ctx.fillRect(x+72,GROUND-bh+23,35,48);ctx.fillRect(x+44,GROUND-38,18,22);ctx.fillRect(x+117,GROUND-38,18,22);ctx.fillStyle=t.far;for(let bx=x+6;bx<x+bw+45;bx+=27)ctx.fillRect(bx,GROUND-bh-6,13,10)}
    ctx.fillStyle='#ffe5ae77';for(let i=-1;i<9;i++){const x=i*178-c*.32%178;ctx.fillRect(x+30,GROUND-85,4,5);ctx.fillRect(x+58,GROUND-66,4,5)}
  }
  function drawSoftwareSky(ctx,t,c,clock){
    for(let i=-1;i<8;i++){const x=i*200-c*.18%200,y=73+(i*57%132)+Math.sin(clock*1.1+i)*3;ctx.fillStyle='rgba(255,255,255,.68)';ctx.fillRect(x,y,122,76);ctx.fillStyle=i%2?'#559b9c':'#6fb17d';ctx.fillRect(x,y,122,13);ctx.fillStyle='#f3d87a';ctx.fillRect(x+9,y+20,27,27);ctx.fillStyle='#79b5d0';ctx.fillRect(x+44,y+22,65,5);ctx.fillRect(x+44,y+34,50,4);ctx.fillStyle='#eda27b';ctx.fillRect(x+10,y+56,91,5);ctx.fillStyle='rgba(255,255,255,.8)';ctx.fillRect(x+106,y+4,5,5)}
    ctx.fillStyle=t.near;for(let i=-1;i<7;i++){const x=i*270-c*.29%270;ctx.fillRect(x+25,GROUND-35,115,33);ctx.fillStyle='#fff8d3';ctx.fillRect(x+33,GROUND-28,31,18);ctx.fillStyle='#8cbb8d';ctx.fillRect(x+72,GROUND-26,58,5);ctx.fillRect(x+72,GROUND-16,42,4);ctx.fillStyle=t.near}
  }
  function drawSignalTower(ctx,t,c,clock,w){
    ctx.fillStyle=t.far;for(let i=-1;i<7;i++){const x=i*285-c*.16%285,base=GROUND-16,height=136+(i*29%62),cx=x+112;ctx.fillRect(cx-5,base-height,10,height);ctx.fillRect(cx-26,base-height+28,52,6);ctx.fillRect(cx-18,base-height+64,36,6);ctx.beginPath();ctx.moveTo(cx-5,base-height);ctx.lineTo(cx,base-height-30);ctx.lineTo(cx+5,base-height);ctx.fill();ctx.strokeStyle='#f5e1a699';ctx.lineWidth=2;for(let r=0;r<3;r++){ctx.beginPath();ctx.arc(cx,base-height-19,18+r*15,Math.PI*1.15,Math.PI*1.85);ctx.stroke()};ctx.fillStyle='#ffdd73';ctx.fillRect(cx-4,base-height+3+Math.sin(clock*4+i)*3,8,8);ctx.fillStyle=t.far;ctx.fillRect(cx-30,base,60,16)}
    ctx.fillStyle='rgba(255,255,255,.38)';for(let i=0;i<5;i++){const x=(i*219+80-c*.12)%(w+90);ctx.fillRect(x,GROUND-230-i%2*32,34,3);ctx.fillRect(x+19,GROUND-230-i%2*32-15,3,33)}
  }

  function drawGround(ctx,world,t,h){ctx.fillStyle=t.ground;ctx.fillRect(0,GROUND,world.width,h-GROUND);ctx.fillStyle=t.blockTop;ctx.fillRect(0,GROUND,world.width,8);ctx.fillStyle='rgba(255,255,255,.12)';ctx.fillRect(0,GROUND,world.width,2);ctx.fillStyle=t.soil;for(let x=0;x<world.width;x+=54){ctx.fillRect(x+10,GROUND+24,28,4);ctx.fillRect(x+36,GROUND+48,16,4)}ctx.fillStyle='rgba(255,255,255,.18)';for(let x=0;x<world.width;x+=83)ctx.fillRect(x+12,GROUND+13,3,3)}
  function drawPlatforms(ctx,w,t){w.platforms.forEach((p,i)=>{ctx.fillStyle=i%2?'#a96543':t.block;ctx.fillRect(p.x,p.y,p.w,p.h);ctx.fillStyle=t.blockTop;ctx.fillRect(p.x,p.y,p.w,6);for(let x=p.x+8;x<p.x+p.w-4;x+=34){ctx.fillStyle='rgba(66,55,55,.3)';ctx.fillRect(x,p.y+9,2,9)}ctx.fillStyle='rgba(255,255,255,.45)';ctx.fillRect(p.x+3,p.y+7,7,2)})}

  function drawHazards(ctx,world,clock){
    world.obstacles.forEach((z,n)=>{
      const x=z.x,y=GROUND-z.h,w=z.w,h=z.h;
      ctx.fillStyle='rgba(31,62,67,.18)';ctx.fillRect(x-3,GROUND,w+6,4);
      switch(world.level){
        case 1:
          ctx.fillStyle='#3e795d';ctx.fillRect(x+5,y+8,w-10,h-8);ctx.fillStyle='#f17968';ctx.fillRect(x,y+3,w,15);ctx.fillStyle='#fff3d2';ctx.fillRect(x+9,y+6,5,5);ctx.fillRect(x+w-15,y+6,5,5);ctx.fillStyle='#243e50';ctx.fillRect(x+11,y+7,3,4);ctx.fillRect(x+w-13,y+7,3,4);break;
        case 2:
          ctx.strokeStyle='#294d58';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(x+4,GROUND-5);ctx.bezierCurveTo(x+4,GROUND-h*.8,x+w*.9,GROUND-h*.8,x+w-4,GROUND-6);ctx.stroke();ctx.strokeStyle='#37c4b2';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+5,GROUND-h*.45);ctx.bezierCurveTo(x+w*.3,GROUND-h,x+w*.7,GROUND-h*.15,x+w-5,GROUND-h*.58);ctx.stroke();ctx.fillStyle='#ffd465';ctx.fillRect(x+w/2-4,GROUND-h*.55+Math.sin(clock*8+n)*2,8,8);break;
        case 3:
          ctx.fillStyle='#986dc3';ctx.beginPath();ctx.moveTo(x,GROUND);ctx.lineTo(x+w*.28,y+h*.35);ctx.lineTo(x+w*.42,y);ctx.lineTo(x+w*.64,y+h*.3);ctx.lineTo(x+w,GROUND);ctx.fill();ctx.fillStyle='#d8bdf5';ctx.beginPath();ctx.moveTo(x+w*.42,y+3);ctx.lineTo(x+w*.55,y+h*.55);ctx.lineTo(x+w*.26,y+h*.62);ctx.closePath();ctx.fill();break;
        case 4:
          ctx.fillStyle='#415b45';ctx.fillRect(x+6,y+6,w-12,h-6);ctx.fillStyle='#f06461';ctx.fillRect(x+11,y+10,w-22,h-15);ctx.fillStyle='#ffd95e';ctx.fillRect(x+w/2-2,y+13,5,5);for(let py=y+7;py<GROUND-4;py+=8){ctx.fillStyle='#e8cc74';ctx.fillRect(x,py,7,3);ctx.fillRect(x+w-7,py,7,3)}break;
        case 5:
          ctx.fillStyle='#3d6377';ctx.fillRect(x+3,y+h*.42,w-6,h*.48);ctx.fillStyle='#f29555';ctx.fillRect(x+8,y+h*.24,w-16,h*.25);ctx.fillStyle='#d7f4ef';ctx.fillRect(x+11,y+h*.29,8,6);ctx.fillRect(x+w-19,y+h*.29,8,6);ctx.fillStyle='#28485a';ctx.fillRect(x+7,GROUND-5,9,6);ctx.fillRect(x+w-16,GROUND-5,9,6);ctx.fillStyle='#ffdf72';ctx.fillRect(x+2,GROUND-12,4,4);ctx.fillRect(x+w-6,GROUND-12,4,4);break;
        case 6:
          ctx.fillStyle='#eefaff';ctx.beginPath();ctx.moveTo(x,GROUND);ctx.lineTo(x+w*.2,y+h*.5);ctx.lineTo(x+w*.39,GROUND);ctx.lineTo(x+w*.62,y);ctx.lineTo(x+w*.8,GROUND);ctx.lineTo(x+w*.91,y+h*.4);ctx.lineTo(x+w,GROUND);ctx.fill();ctx.fillStyle='#77badd';ctx.beginPath();ctx.moveTo(x+w*.62,y+4);ctx.lineTo(x+w*.7,y+h*.45);ctx.lineTo(x+w*.55,y+h*.48);ctx.closePath();ctx.fill();break;
        case 7:
          ctx.fillStyle='#2f8791';ctx.beginPath();ctx.moveTo(x+3,GROUND-5);ctx.quadraticCurveTo(x+w*.1,y+4,x+w*.44,y+h*.35);ctx.quadraticCurveTo(x+w*.75,y-5,x+w-2,GROUND-5);ctx.lineTo(x+w-2,GROUND);ctx.lineTo(x+3,GROUND);ctx.fill();ctx.fillStyle='#a8f2df';ctx.fillRect(x+8,y+h*.48,w*.34,3);ctx.fillRect(x+w*.55,y+h*.35,w*.27,3);break;
        case 8:
          ctx.fillStyle='#796d91';ctx.fillRect(x+4,y+8,w-8,h-8);ctx.fillRect(x,y+3,10,8);ctx.fillRect(x+w-10,y+3,10,8);ctx.fillStyle='#bf7180';ctx.fillRect(x+9,y+13,w-18,5);ctx.fillStyle='#ffe2a7';ctx.fillRect(x+w/2-3,y+14,6,7);for(let bx=x+7;bx<x+w-5;bx+=12)ctx.fillRect(bx,GROUND-12,7,3);break;
        case 9:
          ctx.fillStyle='#5d4b93';ctx.fillRect(x+w*.25,y+h*.25,w*.5,h*.55);ctx.fillStyle='#b299ee';ctx.fillRect(x+w*.36,y+h*.36,4,4);ctx.fillRect(x+w*.58,y+h*.36,4,4);ctx.fillStyle='#f3b8ec';ctx.fillRect(x+w*.43,y+h*.62,w*.16,3);ctx.strokeStyle='#5d4b93';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x+w*.3,y+h*.3);ctx.lineTo(x+2,y+1);ctx.moveTo(x+w*.7,y+h*.3);ctx.lineTo(x+w-2,y+1);ctx.moveTo(x+w*.25,y+h*.55);ctx.lineTo(x,y+h*.42);ctx.moveTo(x+w*.75,y+h*.55);ctx.lineTo(x+w,y+h*.42);ctx.stroke();break;
        default:
          ctx.fillStyle='#385d75';ctx.fillRect(x+w*.32,y+h*.24,w*.36,h*.54);ctx.fillStyle='#ffcd59';ctx.fillRect(x+w*.43,y+h*.36,w*.14,h*.2);ctx.fillStyle='#478ca2';ctx.fillRect(x,y+h*.4,w*.26,h*.35);ctx.fillRect(x+w*.74,y+h*.4,w*.26,h*.35);ctx.fillStyle='#ffe89a';ctx.fillRect(x+3,y+h*.47,w*.18,4);ctx.fillRect(x+w*.79,y+h*.47,w*.18,4);ctx.strokeStyle='#385d75';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x+w/2,y+h*.22);ctx.lineTo(x+w/2,y);ctx.stroke();ctx.fillStyle='#ee796a';ctx.fillRect(x+w/2-3,y-3,6,5);
      }
    });
  }

  function drawCoins(ctx,w,clock){w.coins.forEach(c=>{if(c.got)return;const y=c.y+Math.sin(clock*3+c.phase)*4,ww=7+Math.abs(Math.cos(clock*2+c.phase))*8;ctx.fillStyle='#e99c24';ctx.fillRect(c.x-ww/2,y-13,ww,26);ctx.fillStyle='#ffd659';ctx.fillRect(c.x-ww/2+2,y-10,Math.max(2,ww-5),20);ctx.fillStyle='rgba(255,255,255,.85)';ctx.fillRect(c.x-ww/2+3,y-7,3,6)})}
  function drawQuestion(ctx,w,t,clock){
    const blocks=w.questionBlocks||[{x:w.qx,y:w.questionY,answered:false}],colors=['#ffcf4f','#4ed4ef','#ff75b5','#8cdb63','#ae8cff','#ff8d67','#52d5ad','#ffdf68','#63aefa','#ee77e6'];
    blocks.forEach((b,n)=>{const x=b.x,y=b.y,cx=x+21.5,phase=clock*3.4+n*.73,bob=b.answered?Math.sin(phase)*.7:Math.sin(phase)*3.2,pulse=b.answered?1:1+Math.sin(phase*1.35)*.045,size=43*pulse,px=cx-size/2,py=y+bob+2;ctx.fillStyle='rgba(35,61,72,.22)';ctx.fillRect(x-5,y+44,53,6);if(!b.answered){ctx.fillStyle=`rgba(255,234,119,${.12+.08*(1+Math.sin(phase))})`;ctx.fillRect(cx-31,y+bob-7,62,59);for(let k=0;k<3;k++){const a=phase+k*Math.PI*2/3,sx=cx+Math.cos(a)*31,sy=y+bob+22+Math.sin(a)*25;ctx.globalAlpha=.56+.36*Math.sin(phase+k);ctx.fillStyle=k%2?'#fff5b3':t.accent;ctx.fillRect(sx-1,sy-5,3,11);ctx.fillRect(sx-5,sy-1,11,3)}ctx.globalAlpha=1}ctx.save();ctx.translate(cx,py+size/2);ctx.rotate(b.answered?0:Math.sin(phase*.8)*.025);ctx.fillStyle='#304b5e';ctx.fillRect(-size/2-3,-size/2+3,size+6,size+6);ctx.fillStyle=b.answered?'#55b98f':colors[n%colors.length];ctx.fillRect(-size/2,-size/2,size,size);ctx.fillStyle=b.answered?'#baf5d0':'rgba(255,255,255,.82)';ctx.fillRect(-size/2+4,-size/2+4,size-8,4);ctx.fillStyle=b.answered?'#39896e':'rgba(34,66,84,.35)';ctx.fillRect(-size/2+3,size/2-7,size-6,4);ctx.fillStyle=b.answered?'#ddffea':'#fff0a9';ctx.fillRect(-size/2+5,-size/2+9,5,5);ctx.fillRect(size/2-10,-size/2+9,5,5);ctx.fillStyle='#263f56';ctx.font='bold 25px Trebuchet MS,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=3;ctx.strokeStyle='rgba(255,255,255,.78)';ctx.strokeText(b.answered?'✓':'?',0,1);ctx.fillStyle=b.answered?'#effff4':'#fff';ctx.fillText(b.answered?'✓':'?',0,1);ctx.restore();const label=String(n+1).padStart(2,'0'),badgeX=x+29,badgeY=y+bob-9;ctx.fillStyle='#243f55';ctx.fillRect(badgeX-1,badgeY-1,22,16);ctx.fillStyle=b.answered?'#d9fbe5':'#fff2b4';ctx.fillRect(badgeX,badgeY,20,14);ctx.fillStyle='#23445a';ctx.font='bold 9px Trebuchet MS,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,badgeX+10,badgeY+7)})
  }
  function drawGate(ctx,w,answered){const x=w.gateX;ctx.fillStyle='#477577';ctx.fillRect(x+10,GROUND-88,6,88);ctx.fillStyle='#f9c44d';ctx.fillRect(x+15,GROUND-84,51,30);ctx.fillStyle='#fff4cf';ctx.fillRect(x+20,GROUND-79,37,20);ctx.fillStyle='#338c83';ctx.font='bold 9px monospace';ctx.textAlign='center';ctx.fillText(answered?'GO!':'KUNCI',x+39,GROUND-65);ctx.fillStyle='#e5bd59';ctx.fillRect(x+5,GROUND,17,6)}
  function drawPlayer(ctx,p,kind,clock,accessory){if(p.invulnerable>0&&Math.floor(clock*16)%2===0)return;const x=Math.round(p.x),y=Math.round(p.y),step=Math.sin(p.walkTime)*(p.grounded?3:0);ctx.fillStyle='rgba(35,57,62,.18)';ctx.fillRect(x-4,GROUND-3,p.w+9,5);ctx.save();if(p.facing<0){ctx.translate(x*2+p.w,0);ctx.scale(-1,1)}if(kind==='robot'){ctx.fillStyle='#2c5365';ctx.fillRect(x+4,y+1,24,15);ctx.fillStyle='#76d3c4';ctx.fillRect(x+7,y+4,18,9);ctx.fillStyle='#17384f';ctx.fillRect(x+11,y+7,3,4);ctx.fillRect(x+19,y+7,3,4);ctx.fillStyle='#58b6ae';ctx.fillRect(x+3,y+18,27,18);ctx.fillStyle='#ffcf54';ctx.fillRect(x+12,y+22,7,7);ctx.fillStyle='#24495c';ctx.fillRect(x+1,y+19,4,11);ctx.fillRect(x+28,y+19,4,11)}else if(kind==='cat'){ctx.fillStyle='#c17651';ctx.fillRect(x+4,y+8,24,14);ctx.fillRect(x+5,y+1,6,10);ctx.fillRect(x+21,y+1,6,10);ctx.fillStyle='#ffe1b2';ctx.fillRect(x+8,y+7,16,12);ctx.fillStyle='#2a4350';ctx.fillRect(x+12,y+11,3,3);ctx.fillRect(x+19,y+11,3,3);ctx.fillRect(x+15,y+15,4,2);ctx.fillStyle='#f49b58';ctx.fillRect(x+5,y+21,22,14);ctx.fillStyle='#ffd85c';ctx.fillRect(x+12,y+25,8,5)}else if(kind==='roblox'){ctx.fillStyle='#3b2d29';ctx.fillRect(x+6,y+2,20,7);ctx.fillStyle='#e6b28a';ctx.fillRect(x+7,y+7,18,16);ctx.fillStyle='#302b33';ctx.fillRect(x+10,y+13,3,3);ctx.fillRect(x+20,y+13,3,3);ctx.fillStyle='#a85156';ctx.fillRect(x+14,y+19,5,2);ctx.fillStyle='#e6b28a';ctx.fillRect(x+1,y+24+step*.35,5,12);ctx.fillRect(x+26,y+24-step*.35,5,12);ctx.fillStyle='#11a493';ctx.fillRect(x+5,y+23,22,15);ctx.fillStyle='#0d786f';ctx.fillRect(x+5,y+35,22,3);ctx.fillStyle='#354d83';ctx.fillRect(x+6,y+38,8,5);ctx.fillRect(x+18,y+38,8,5)}else if(kind==='astronaut'){ctx.fillStyle='#dcecf4';ctx.fillRect(x+3,y+4,26,27);ctx.fillStyle='#7dd6e8';ctx.fillRect(x+7,y+8,18,13);ctx.fillStyle='#24465b';ctx.fillRect(x+10,y+12,3,3);ctx.fillRect(x+19,y+12,3,3);ctx.fillStyle='#527bb3';ctx.fillRect(x+5,y+25,22,13);ctx.fillStyle='#f6c95f';ctx.fillRect(x+13,y+28,7,5);ctx.fillStyle='#edf7f8';ctx.fillRect(x+1,y+20,5,12);ctx.fillRect(x+26,y+20,5,12);ctx.fillStyle='#fff';ctx.fillRect(x+10,y+1,12,4);ctx.fillRect(x+2,y+12,4,6);ctx.fillRect(x+26,y+12,4,6)}else if(kind==='dino'){ctx.fillStyle='#45a878';ctx.fillRect(x+4,y+13,23,22);ctx.fillRect(x+8,y+5,20,17);ctx.fillRect(x+21,y+10,10,8);ctx.fillRect(x,y+26,8,5);ctx.fillStyle='#6acb8e';ctx.fillRect(x+9,y+16,15,12);ctx.fillStyle='#f7d56a';ctx.fillRect(x+24,y+12,3,3);ctx.fillRect(x+19,y+23,7,4);ctx.fillStyle='#31855f';for(let i=0;i<4;i++)ctx.fillRect(x+7+i*5,y+1+(i%2)*3,5,8);ctx.fillRect(x+5,y+34,8,6);ctx.fillRect(x+20,y+34,8,6)}else if(kind==='unicorn'){ctx.fillStyle='#f1d8ff';ctx.fillRect(x+5,y+7,23,19);ctx.fillRect(x+3,y+13,27,13);ctx.fillStyle='#ffddf0';ctx.fillRect(x+8,y+10,17,12);ctx.fillStyle='#29485c';ctx.fillRect(x+11,y+14,3,4);ctx.fillRect(x+20,y+14,3,4);ctx.fillStyle='#f2c64d';ctx.beginPath();ctx.moveTo(x+15,y+8);ctx.lineTo(x+19,y-3);ctx.lineTo(x+22,y+8);ctx.fill();ctx.fillStyle='#f28bc1';ctx.fillRect(x+2,y+5,7,14);ctx.fillRect(x+23,y+5,8,12);ctx.fillStyle='#9a79d3';ctx.fillRect(x+5,y+26,23,12);ctx.fillStyle='#70c9dc';ctx.fillRect(x+7,y+38,8,5);ctx.fillRect(x+19,y+38,8,5)}else if(kind==='ninja'){ctx.fillStyle='#313e69';ctx.fillRect(x+5,y+4,22,21);ctx.fillRect(x+4,y+24,24,15);ctx.fillStyle='#f0c99d';ctx.fillRect(x+8,y+10,17,9);ctx.fillStyle='#24344d';ctx.fillRect(x+11,y+12,3,3);ctx.fillRect(x+20,y+12,3,3);ctx.fillStyle='#e65c68';ctx.fillRect(x+2,y+8,29,4);ctx.fillRect(x+24,y+7,8,5);ctx.fillRect(x+9,y+27,14,3);ctx.fillStyle='#414f80';ctx.fillRect(x+2,y+25,5,12);ctx.fillRect(x+26,y+25,5,12);ctx.fillStyle='#e65c68';ctx.fillRect(x+6,y+38,9,5);ctx.fillRect(x+19,y+38,9,5)}else if(kind==='panda'){ctx.fillStyle='#243c4e';ctx.fillRect(x+5,y+6,22,21);ctx.fillRect(x+2,y+1,9,10);ctx.fillRect(x+21,y+1,9,10);ctx.fillStyle='#fff';ctx.fillRect(x+8,y+8,17,14);ctx.fillStyle='#23384a';ctx.fillRect(x+9,y+11,6,7);ctx.fillRect(x+19,y+11,6,7);ctx.fillStyle='#fff';ctx.fillRect(x+12,y+13,2,2);ctx.fillRect(x+21,y+13,2,2);ctx.fillStyle='#22384a';ctx.fillRect(x+16,y+17,4,3);ctx.fillStyle='#3eb48f';ctx.fillRect(x+5,y+27,22,12);ctx.fillStyle='#f4d66d';ctx.fillRect(x+13,y+30,6,5);ctx.fillStyle='#253c4e';ctx.fillRect(x+2,y+25,5,12);ctx.fillRect(x+26,y+25,5,12);ctx.fillRect(x+6,y+38,9,5);ctx.fillRect(x+19,y+38,9,5)}else if(kind==='knight'){ctx.fillStyle='#a32635';ctx.fillRect(x+4,y+22,24,17);ctx.fillStyle='#d8a52e';ctx.fillRect(x+5,y+7,22,18);ctx.fillRect(x+9,y+3,14,6);ctx.fillStyle='#e84335';ctx.fillRect(x+13,y-2,7,8);ctx.fillRect(x+10,y+10,12,7);ctx.fillStyle='#202a40';ctx.fillRect(x+9,y+15,15,4);ctx.fillStyle='#ffdb68';ctx.fillRect(x+11,y+16,3,2);ctx.fillRect(x+19,y+16,3,2);ctx.fillStyle='#f0c04a';ctx.fillRect(x+1,y+23+step*.25,6,12);ctx.fillRect(x+25,y+23-step*.25,6,12);ctx.fillStyle='#962a36';ctx.fillRect(x+8,y+27,16,6);ctx.fillStyle='#f4ca55';ctx.fillRect(x+12,y+27,8,7);ctx.fillStyle='#fff0b8';ctx.fillRect(x+15,y+28,3,5);ctx.fillStyle='#c79525';ctx.fillRect(x+5,y+38,10,5);ctx.fillRect(x+18,y+38,10,5)}else if(kind==='boxbot'){ctx.fillStyle='#a78b69';ctx.fillRect(x+5,y+5,22,20);ctx.fillRect(x+8,y+2,16,4);ctx.fillStyle='#d9c4a2';ctx.fillRect(x+8,y+8,16,11);ctx.fillStyle='#35414e';ctx.fillRect(x+10,y+12,4,4);ctx.fillRect(x+19,y+12,4,4);ctx.fillStyle='#4e5861';ctx.fillRect(x+12,y+19,9,3);ctx.fillStyle='#9da8ad';ctx.fillRect(x+9,y+20,3,2);ctx.fillRect(x+15,y+20,3,2);ctx.fillStyle='#687982';ctx.fillRect(x+14,y-3,3,6);ctx.fillRect(x+12,y-5,7,2);ctx.fillStyle='#737f88';ctx.fillRect(x+4,y+25,24,14);ctx.fillStyle='#c3d0d2';ctx.fillRect(x+9,y+28,14,8);ctx.fillStyle='#efbd4d';ctx.fillRect(x+13,y+30,3,3);ctx.fillStyle='#42515b';ctx.fillRect(x+1,y+25+step*.25,5,12);ctx.fillRect(x+26,y+25-step*.25,5,12);ctx.fillRect(x+5,y+38,9,5);ctx.fillRect(x+18,y+38,9,5)}else if(kind==='builder'){ctx.fillStyle='#f4c64c';ctx.fillRect(x+7,y+4,18,5);ctx.fillRect(x+4,y+8,25,4);ctx.fillStyle='#e9ba8e';ctx.fillRect(x+7,y+12,19,14);ctx.fillStyle='#253b4c';ctx.fillRect(x+11,y+17,3,3);ctx.fillRect(x+20,y+17,3,3);ctx.fillStyle='#a45d39';ctx.fillRect(x+15,y+22,5,2);ctx.fillStyle='#176f81';ctx.fillRect(x+4,y+26,24,13);ctx.fillStyle='#f6a63d';ctx.fillRect(x+10,y+27,4,11);ctx.fillRect(x+19,y+27,4,11);ctx.fillStyle='#eac058';ctx.fillRect(x+13,y+29,6,6);ctx.fillStyle='#e9ba8e';ctx.fillRect(x+1,y+26+step*.25,5,12);ctx.fillRect(x+26,y+26-step*.25,5,12);ctx.fillStyle='#374c68';ctx.fillRect(x+6,y+38,9,5);ctx.fillRect(x+18,y+38,9,5);ctx.fillStyle='#f5d263';ctx.fillRect(x+22,y+30,5,3)}else if(kind==='captain'){ctx.fillStyle='#bf3d48';ctx.fillRect(x+5,y+5,7,19);ctx.fillRect(x+23,y+6,6,17);ctx.fillStyle='#f0c8a0';ctx.fillRect(x+9,y+10,15,16);ctx.fillStyle='#252d43';ctx.fillRect(x+4,y+4,23,5);ctx.fillRect(x+9,y+1,14,5);ctx.fillStyle='#e2b849';ctx.fillRect(x+8,y+8,15,2);ctx.fillStyle='#273b56';ctx.fillRect(x+12,y+16,3,4);ctx.fillRect(x+20,y+16,3,4);ctx.fillStyle='#fff1dc';ctx.fillRect(x+6,y+26,20,13);ctx.fillStyle='#28354e';ctx.fillRect(x+10,y+27,13,12);ctx.fillStyle='#c7953e';ctx.fillRect(x+5,y+35,22,3);ctx.fillRect(x+14,y+35,4,4);ctx.fillStyle='#d49b65';ctx.fillRect(x+1,y+27+step*.25,5,11);ctx.fillStyle='#e4b649';ctx.fillRect(x,y+36,5,3);ctx.fillRect(x+2,y+34,3,4);ctx.fillStyle='#603e46';ctx.fillRect(x+6,y+38,9,5);ctx.fillRect(x+19,y+38,9,5)}else if(kind==='noob'){ctx.fillStyle='#ffd23f';ctx.fillRect(x+5,y+5,22,20);ctx.fillStyle='#ffdf64';ctx.fillRect(x+8,y+8,16,12);ctx.fillStyle='#28384a';ctx.fillRect(x+10,y+12,3,3);ctx.fillRect(x+20,y+12,3,3);ctx.fillStyle='#a9362f';ctx.fillRect(x+13,y+19,7,2);ctx.fillStyle='#2271d1';ctx.fillRect(x+4,y+25,24,14);ctx.fillStyle='#ffd23f';ctx.fillRect(x+1,y+25+step*.25,5,13);ctx.fillRect(x+26,y+25-step*.25,5,13);ctx.fillStyle='#31a94f';ctx.fillRect(x+5,y+37,10,6);ctx.fillRect(x+18,y+37,10,6)}else if(kind==='doraemon'){ctx.save();ctx.translate(x+16,y-3);ctx.rotate(clock*14);ctx.fillStyle='#ffd94d';ctx.fillRect(-13,-1,26,3);ctx.restore();ctx.fillStyle='#f2c230';ctx.fillRect(x+15,y-2,2,5);ctx.fillStyle='#2a9fd8';ctx.fillRect(x+4,y+2,24,17);ctx.fillStyle='#fff';ctx.fillRect(x+7,y+8,18,11);ctx.fillStyle='#1c2b33';ctx.fillRect(x+11,y+10,3,5);ctx.fillRect(x+18,y+10,3,5);ctx.fillStyle='#e8443a';ctx.fillRect(x+14,y+14,4,4);ctx.fillStyle='#8a4b3a';ctx.fillRect(x+11,y+18,10,1);ctx.fillStyle='rgba(255,255,255,.85)';ctx.fillRect(x+1,y+12,5,1);ctx.fillRect(x+1,y+16,5,1);ctx.fillRect(x+26,y+12,5,1);ctx.fillRect(x+26,y+16,5,1);ctx.fillStyle='#e8443a';ctx.fillRect(x+4,y+20,24,3);ctx.fillStyle='#ffd94d';ctx.fillRect(x+14,y+21,4,4);ctx.fillStyle='#2a9fd8';ctx.fillRect(x+5,y+24,22,14);ctx.fillStyle='#fff';ctx.fillRect(x+10,y+27,12,9);ctx.fillStyle='#2a9fd8';ctx.fillRect(x+1,y+25+step*.25,4,10);ctx.fillRect(x+27,y+25-step*.25,4,10);ctx.fillStyle='#fff';ctx.fillRect(x+1,y+34,4,4);ctx.fillRect(x+27,y+34,4,4)}else if(kind==='nobita'){ctx.fillStyle='#22252b';ctx.fillRect(x+5,y+2,22,8);ctx.fillRect(x+4,y+6,24,4);ctx.fillRect(x+4,y+8,3,6);ctx.fillRect(x+25,y+8,3,6);ctx.fillStyle='#ffd9ad';ctx.fillRect(x+7,y+9,18,13);ctx.fillStyle='#2b2b2b';ctx.fillRect(x+8,y+12,6,6);ctx.fillRect(x+18,y+12,6,6);ctx.fillRect(x+14,y+14,4,1);ctx.fillStyle='#fff';ctx.fillRect(x+9,y+13,4,4);ctx.fillRect(x+19,y+13,4,4);ctx.fillStyle='#1c2b33';ctx.fillRect(x+10,y+14,2,2);ctx.fillRect(x+20,y+14,2,2);ctx.fillStyle='#a9362f';ctx.fillRect(x+14,y+19,4,2);ctx.fillStyle='#f7c948';ctx.fillRect(x+5,y+23,22,13);ctx.fillStyle='#fff';ctx.fillRect(x+13,y+23,6,3);ctx.fillStyle='#2f6fb2';ctx.fillRect(x+5,y+36,22,4);ctx.fillStyle='#ffd9ad';ctx.fillRect(x+1,y+24+step*.25,4,11);ctx.fillRect(x+27,y+24-step*.25,4,11)}else if(kind==='shizuka'){ctx.fillStyle='#7a4a2b';ctx.fillRect(x+4,y+2,24,9);ctx.fillRect(x+3,y+8,4,16);ctx.fillRect(x+25,y+8,4,16);ctx.fillRect(x+7,y+9,18,4);ctx.fillStyle='#ff8fb5';ctx.fillRect(x+21,y+0,6,4);ctx.fillStyle='#ffe0c2';ctx.fillRect(x+8,y+11,16,11);ctx.fillStyle='#2b2b2b';ctx.fillRect(x+11,y+14,3,3);ctx.fillRect(x+18,y+14,3,3);ctx.fillStyle='#ffb3c1';ctx.fillRect(x+9,y+18,3,2);ctx.fillRect(x+20,y+18,3,2);ctx.fillStyle='#d96a7f';ctx.fillRect(x+14,y+19,4,2);ctx.fillStyle='#ff9ec4';ctx.fillRect(x+4,y+23,24,12);ctx.fillRect(x+2,y+35,28,4);ctx.fillStyle='#fff';ctx.fillRect(x+12,y+23,8,3);ctx.fillStyle='#ffe0c2';ctx.fillRect(x+1,y+24+step*.25,4,10);ctx.fillRect(x+27,y+24-step*.25,4,10)}else if(kind==='giant'){ctx.fillStyle='#1d1d22';ctx.fillRect(x+5,y+2,22,7);ctx.fillRect(x+7,y-1,4,4);ctx.fillRect(x+14,y-3,4,6);ctx.fillRect(x+21,y-1,4,4);ctx.fillStyle='#f0c08a';ctx.fillRect(x+4,y+6,24,15);ctx.fillStyle='#1d1d22';ctx.fillRect(x+9,y+10,5,2);ctx.fillRect(x+18,y+10,5,2);ctx.fillStyle='#1c2b33';ctx.fillRect(x+10,y+12,3,3);ctx.fillRect(x+19,y+12,3,3);ctx.fillStyle='#7a3b2e';ctx.fillRect(x+13,y+17,6,2);ctx.fillStyle='#f07f2e';ctx.fillRect(x+2,y+22,28,16);ctx.fillStyle='#ffd23f';ctx.fillRect(x+2,y+28,28,3);ctx.fillStyle='#f07f2e';ctx.fillRect(x+0,y+23+step*.25,4,12);ctx.fillRect(x+28,y+23-step*.25,4,12);ctx.fillStyle='#f0c08a';ctx.fillRect(x+0,y+33,4,4);ctx.fillRect(x+28,y+33,4,4);ctx.fillStyle='#5a3a28';ctx.fillRect(x+4,y+37,24,3)}else if(kind==='suneo'){ctx.fillStyle='#23201d';ctx.fillRect(x+6,y-2,4,7);ctx.fillRect(x+12,y-5,4,9);ctx.fillRect(x+18,y-4,4,8);ctx.fillRect(x+23,y-1,4,6);ctx.fillRect(x+5,y+2,22,7);ctx.fillStyle='#ffd9ad';ctx.fillRect(x+7,y+8,18,13);ctx.fillStyle='#23201d';ctx.fillRect(x+10,y+10,5,2);ctx.fillRect(x+18,y+10,5,2);ctx.fillStyle='#1c2b33';ctx.fillRect(x+11,y+12,3,3);ctx.fillRect(x+19,y+12,3,3);ctx.fillStyle='#a9362f';ctx.fillRect(x+13,y+18,6,2);ctx.fillStyle='#2e8b7a';ctx.fillRect(x+5,y+23,22,13);ctx.fillStyle='#e8f5f0';ctx.fillRect(x+15,y+23,2,13);ctx.fillStyle='#1f6f5c';ctx.fillRect(x+11,y+23,10,3);ctx.fillStyle='#2e8b7a';ctx.fillRect(x+1,y+24+step*.25,4,11);ctx.fillRect(x+27,y+24-step*.25,4,11);ctx.fillStyle='#27465a';ctx.fillRect(x+5,y+36,22,4)}else{const explorer=kind==='explorer';ctx.fillStyle=explorer?'#d79a3e':'#df654f';ctx.fillRect(x+3,y+2,25,9);ctx.fillRect(x+1,y+9,30,5);ctx.fillStyle='#ffd9ad';ctx.fillRect(x+7,y+13,19,13);ctx.fillStyle='#173c50';ctx.fillRect(x+19,y+17,3,4);ctx.fillRect(x+11,y+17,2,4);ctx.fillStyle=explorer?'#f29c52':'#0ab49f';ctx.fillRect(x+4,y+26,24,13);ctx.fillStyle=explorer?'#b56a3e':'#087d78';ctx.fillRect(x+4,y+35,24,4)}ctx.fillStyle=kind==='knight'?'#702b36':kind==='boxbot'?'#56626b':kind==='builder'?'#375b7b':kind==='captain'?'#573947':kind==='noob'?'#31a94f':kind==='roblox'?'#253656':kind==='astronaut'?'#334f79':kind==='dino'?'#286d50':kind==='unicorn'?'#7259a6':kind==='ninja'?'#2c385a':kind==='panda'?'#243c4e':kind==='doraemon'?'#1e7fb5':kind==='nobita'?'#2f6fb2':kind==='shizuka'?'#e87ea1':kind==='giant'?'#6b4a2f':kind==='suneo'?'#1f6f5c':'#27465a';ctx.fillRect(x+5,y+40+step,10,4);ctx.fillRect(x+18,y+40-step,10,4);drawAccessory(ctx,x,y,accessory,clock);ctx.restore()}

  // FITUR 3 — TOKO KOIN: aksesoris yang digambar di atas karakter apa pun.
  // x,y adalah sudut kiri atas kotak karakter (~32×44); kepala di sekitar y..y+20.
  function drawAccessory(ctx,x,y,accessory,clock){
    if(!accessory)return;
    if(accessory==='topi'){
      ctx.fillStyle='#a86432';ctx.fillRect(x+8,y-3,16,7);
      ctx.fillStyle='#7a4a2b';ctx.fillRect(x+2,y+3,28,4);
      ctx.fillStyle='#ffd94d';ctx.fillRect(x+8,y+1,16,2);
    }else if(accessory==='mahkota'){
      ctx.fillStyle='#ffd23f';ctx.fillRect(x+6,y+1,20,6);
      ctx.fillRect(x+6,y-4,4,6);ctx.fillRect(x+14,y-6,4,8);ctx.fillRect(x+22,y-4,4,6);
      ctx.fillStyle='#e8443a';ctx.fillRect(x+8,y+3,2,2);ctx.fillRect(x+15,y+3,2,2);ctx.fillRect(x+22,y+3,2,2);
    }else if(accessory==='kacamata'){
      ctx.fillStyle='#1c2b33';ctx.fillRect(x+7,y+11,8,6);ctx.fillRect(x+17,y+11,8,6);ctx.fillRect(x+15,y+13,2,2);
      ctx.fillStyle='rgba(255,255,255,.85)';ctx.fillRect(x+9,y+12,2,2);ctx.fillRect(x+19,y+12,2,2);
    }else if(accessory==='pita'){
      ctx.fillStyle='#ff8fb5';ctx.fillRect(x+21,y+1,6,6);ctx.fillRect(x+27,y+1,5,6);
      ctx.fillStyle='#e85a8a';ctx.fillRect(x+25,y+3,4,4);
    }else if(accessory==='baling'){
      ctx.fillStyle='#f2c230';ctx.fillRect(x+15,y-3,2,6);
      ctx.save();ctx.translate(x+16,y-4);ctx.rotate(clock*14);ctx.fillStyle='#ffd94d';ctx.fillRect(-13,-1,26,3);ctx.restore();
    }
  }

  function drawCharacterPreview(canvas,kind,accessory){
    if(!canvas)return;
    const rect=canvas.getBoundingClientRect();
    const width=Math.max(1,rect.width||canvas.clientWidth||160);
    const height=Math.max(1,rect.height||canvas.clientHeight||144);
    const dpr=Math.min(window.devicePixelRatio||1,2);
    const pixelWidth=Math.round(width*dpr),pixelHeight=Math.round(height*dpr);
    if(canvas.width!==pixelWidth)canvas.width=pixelWidth;
    if(canvas.height!==pixelHeight)canvas.height=pixelHeight;
    const ctx=canvas.getContext('2d');if(!ctx)return;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);ctx.imageSmoothingEnabled=false;
    const scale=Math.min(width/42,(height-12)/51,3.4),floorY=height-7;
    ctx.save();ctx.translate(width/2-16*scale,floorY-(GROUND-3)*scale);ctx.scale(scale,scale);
    drawPlayer(ctx,{x:0,y:GROUND-46,w:32,facing:1,walkTime:.72,grounded:true,invulnerable:0},kind,.72,accessory);
    ctx.restore();
  }
  window.TIK_RENDERER={makeWorld,draw,drawCharacterPreview,GROUND};
})();
