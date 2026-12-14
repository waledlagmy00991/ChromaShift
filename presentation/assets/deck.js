"use strict";
const IMG_DATA = "data:image/jpeg;base64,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";
const PW = "ChromaShift-2026";
const W = 256, H = 192;
const C = window.ChromaShift;
const COL = { ink:"#101828", muted:"#475467", faint:"#98A2B3", line:"#D9DEE7", blue:"#2563EB", cyan:"#0891B2", violet:"#7C3AED", teal:"#059669", coral:"#E85D4D", paper:"#FAFAF8" };
let B = null; // buffers

function bufCanvas(data){
  const cv=document.createElement("canvas"); cv.width=W; cv.height=H;
  const ctx=cv.getContext("2d"), img=ctx.createImageData(W,H);
  for(let i=0,j=0;i<data.length;i+=3,j+=4){img.data[j]=data[i];img.data[j+1]=data[i+1];img.data[j+2]=data[i+2];img.data[j+3]=255;}
  ctx.putImageData(img,0,0); return cv;
}
function prepare(img){
  const cv=document.createElement("canvas"); cv.width=W; cv.height=H;
  const ctx=cv.getContext("2d");
  const s=Math.max(W/img.width,H/img.height), dw=img.width*s, dh=img.height*s;
  ctx.drawImage(img,(W-dw)/2,(H-dh)/2,dw,dh);
  const rgba=ctx.getImageData(0,0,W,H).data, orig=new Uint8Array(W*H*3);
  for(let i=0,j=0;i<rgba.length;i+=4,j+=3){orig[j]=rgba[i];orig[j+1]=rgba[i+1];orig[j+2]=rgba[i+2];}
  const key=C.roundKey(PW,0);
  const rowShifts=C.generateShifts(key,H,W,"rows");
  const colShifts=C.generateShifts(key,W,H,"cols");
  const afterRows=C.shiftRows(orig,W,H,rowShifts,false);
  const afterTransp=C.shiftColumns(afterRows,W,H,colShifts,false);
  const afterFeistel=C.encryptFeistel(afterTransp,key);
  const afterFwd=C.encryptBoomerangForward(afterFeistel,key);
  const cipher=C.encryptBoomerangBackward(afterFwd,key);
  const wrong=C.decryptImage(cipher,W,H,"wrong-password","boomerang",1);
  const mod=new Uint8Array(orig); mod[mod.length-3]=(mod[mod.length-3]+1)&255;
  const cipher2=C.encryptImage(mod,W,H,PW,"boomerang",1);
  const decrypted=C.decryptImage(cipher,W,H,PW,"boomerang",1);
  let pxIndex=(Math.floor(H/2)*W+Math.floor(W/2))*3,best=-1;
  for(let y=8;y<H-8;y+=3)for(let x=8;x<W-8;x+=3){const i=(y*W+x)*3;const score=Math.min(afterTransp[i],afterTransp[i+1],afterTransp[i+2]);if(score>best){best=score;pxIndex=i;}}
  const fkeys=C.generateKeys(key,orig.length,"feistel");
  B={orig,afterRows,afterTransp,afterFeistel,afterFwd,cipher,wrong,cipher2,decrypted,rowShifts,colShifts,key,
     cv:{orig:bufCanvas(orig),afterRows:bufCanvas(afterRows),afterTransp:bufCanvas(afterTransp),afterFeistel:bufCanvas(afterFeistel),afterFwd:bufCanvas(afterFwd),cipher:bufCanvas(cipher),wrong:bufCanvas(wrong),cipher2:bufCanvas(cipher2)},
     px:{i:pxIndex,r:afterTransp[pxIndex],g:afterTransp[pxIndex+1],b:afterTransp[pxIndex+2],
         r1:afterFeistel[pxIndex],g1:afterFeistel[pxIndex+1],b1:afterFeistel[pxIndex+2],
         k1:fkeys[pxIndex],k2:fkeys[pxIndex+1],k3:fkeys[pxIndex+2]}};
}
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>{t=clamp(t);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;};
const phase=(t,a,b)=>ease((t-a)/(b-a));
function cycle(t){ // hold, move, hold, return
  if(t<.12)return 0; if(t<.62)return phase(t,.12,.62); if(t<.86)return 1; return 1-phase(t,.86,1);
}
function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
function label(ctx,text,x,y,color=COL.muted,size=13,align="left",weight=600){
  ctx.fillStyle=color;ctx.font=`${weight} ${size}px "JetBrains Mono",monospace`;ctx.textAlign=align;ctx.textBaseline="middle";ctx.fillText(text,x,y);
}
function drawCover(ctx,cv,x,y,w,h){
  const s=Math.max(w/W,h/H),dw=W*s,dh=H*s;
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(cv,x+(w-dw)/2,y+(h-dh)/2,dw,dh);ctx.restore();
}
function frame(ctx,x,y,w,h,color=COL.line){ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.strokeRect(x,y,w,h);}

const ANIMS={
hero(ctx,w,h,t){
  const p=cycle(t), cell=w/28, rows=Math.ceil(h/cell);
  for(let gy=0;gy<rows;gy++)for(let gx=0;gx<28;gx++){
    const th=((gx+gy)/ (28+rows))*0.85;
    const src=p>th?B.cv.cipher:B.cv.orig;
    ctx.drawImage(src,gx/28*W,gy/rows*H,W/28,H/rows,gx*cell,gy*cell,cell+1,cell+1);
  }
  const sx=p*w; const grad=ctx.createLinearGradient(sx-70,0,sx+10,0);
  grad.addColorStop(0,"rgba(37,99,235,0)");grad.addColorStop(1,"rgba(37,99,235,.35)");
  ctx.fillStyle=grad;ctx.fillRect(sx-70,0,80,h);
  ctx.fillStyle=COL.blue;ctx.fillRect(sx-1.5,0,3,h);
  label(ctx,p<.5?"PLAIN":"CIPHER",18,24,"#fff",13,"left",700);
  ctx.fillStyle="rgba(16,24,40,.55)";rr(ctx,10,10,86,28,7);ctx.fill();
  label(ctx,p<.5?"PLAIN":"CIPHER",53,25,"#fff",12,"center",700);
},
problem(ctx,w,h,t){
  const pad=54, iw=w-pad-24, ih=h-pad-34, p=phase(t,.05,.8);
  ctx.strokeStyle=COL.line;ctx.lineWidth=1;
  for(let i=0;i<=4;i++){const y=24+ih*i/4;ctx.beginPath();ctx.moveTo(pad,y);ctx.lineTo(pad+iw,y);ctx.stroke();
    const x=pad+iw*i/4;ctx.beginPath();ctx.moveTo(x,24);ctx.lineTo(x,24+ih);ctx.stroke();}
  const N=2600;
  for(let n=0;n<N;n++){
    const i=((n*7919)%(W-1))+((n*104729)%H)*W, j=i*3;
    const ax=pad+B.orig[j]/255*iw, ay=24+ih-B.orig[j+3]/255*ih;
    const bx=pad+B.cipher[j]/255*iw, by=24+ih-B.cipher[j+3]/255*ih;
    const x=ax+(bx-ax)*p, y=ay+(by-ay)*p;
    ctx.fillStyle=p<.5?"rgba(37,99,235,.5)":"rgba(5,150,105,.45)";
    ctx.fillRect(x,y,2.4,2.4);
  }
  label(ctx,"pixel (x, y) →",pad+iw,24+ih+22,COL.muted,12,"right");
  ctx.save();ctx.translate(18,24+ih/2);ctx.rotate(-Math.PI/2);label(ctx,"pixel (x+1, y) →",0,0,COL.muted,12,"center");ctx.restore();
  label(ctx,p<.5?"PLAIN · diagonal = correlation":"CIPHER · uniform cloud",pad,14,p<.5?COL.blue:COL.teal,12.5,"left",700);
},
ideaRows(ctx,w,h,t){ stripRows(ctx,w,h,cycle(t),false); },
rows(ctx,w,h,t){ stripRows(ctx,w,h,cycle(t),true); },
cols(ctx,w,h,t){ stripCols(ctx,w,h,cycle(t)); },
ideaFeistel(ctx,w,h,t){ feistelDraw(ctx,w,h,t,true); },
feistel(ctx,w,h,t){ feistelDraw(ctx,w,h,t,false); },
ideaWave(ctx,w,h,t){ waveDraw(ctx,w,h,t,B.cv.afterFeistel,B.cv.cipher,true,false); },
waveFwd(ctx,w,h,t){ waveDraw(ctx,w,h,t,B.cv.afterFeistel,B.cv.afterFwd,false,false); },
waveBwd(ctx,w,h,t){ waveDraw(ctx,w,h,t,B.cv.afterFwd,B.cv.cipher,false,true); },
keybytes(ctx,w,h,t){
  const keys=C.generateKeys(B.key,64,"boomerang"), cols=16, cw=w/cols;
  for(let i=0;i<64;i++){
    const x=(i%cols)*cw, y=Math.floor(i/cols)*(h/4);
    const on=((i/64)+t)%1<.28;
    ctx.fillStyle=on?COL.blue:"#E4E7EC"; rr(ctx,x+3,y+4,cw-6,h/4-8,5);ctx.fill();
    label(ctx,keys[i].toString(16).padStart(2,"0"),x+cw/2,y+h/8,on?"#fff":COL.faint,11,"center",700);
  }
},
histogram(ctx,w,h,t){
  const bins=64, hp=new Array(bins).fill(0), hc=new Array(bins).fill(0);
  for(let i=0;i<B.orig.length;i++){hp[B.orig[i]>>2]++;hc[B.cipher[i]>>2]++;}
  const max=Math.max(...hp)*1.08, pad=46, iw=w-pad-16, ih=h-pad-30, p=phase(t,.05,.75), bw=iw/bins;
  ctx.strokeStyle=COL.line;ctx.beginPath();ctx.moveTo(pad,16);ctx.lineTo(pad,16+ih);ctx.lineTo(pad+iw,16+ih);ctx.stroke();
  for(let i=0;i<bins;i++){
    const x=pad+i*bw;
    ctx.fillStyle="rgba(37,99,235,.75)";const ph=hp[i]/max*ih*p;ctx.fillRect(x,16+ih-ph,bw-1,ph);
    ctx.fillStyle="rgba(5,150,105,.8)";const ch=hc[i]/max*ih*p;ctx.fillRect(x+bw*.45,16+ih-ch,bw*.55-1,ch);
  }
  label(ctx,"0",pad,16+ih+20,COL.muted,12,"center");label(ctx,"pixel value →",pad+iw/2,16+ih+20,COL.muted,12,"center");label(ctx,"255",pad+iw,16+ih+20,COL.muted,12,"center");
  ctx.fillStyle=COL.blue;ctx.fillRect(pad+8,18,14,10);label(ctx,"plain",pad+28,24,COL.muted,12.5);
  ctx.fillStyle=COL.teal;ctx.fillRect(pad+92,18,14,10);label(ctx,"cipher",pad+112,24,COL.muted,12.5);
},
avalanche(ctx,w,h,t){
  const p=cycle(t); drawCover(ctx,B.cv.cipher,0,0,w,h);
  if(p>0){ctx.save();ctx.globalAlpha=p;drawCover(ctx,B.cv.cipher2,0,0,w,h);ctx.restore();}
  label(ctx,"Δ 1 pixel → 100% changed",w/2,h-18,"#fff",12.5,"center",700);
  ctx.fillStyle="rgba(16,24,40,.55)";rr(ctx,w/2-118,h-34,236,30,8);ctx.fill();
  label(ctx,"Δ 1 pixel → 100% changed",w/2,h-18,"#fff",12.5,"center",700);
},
wrongkey(ctx,w,h,t){
  drawCover(ctx,B.cv.wrong,0,0,w,h);
  const sx=(t%1)*w;ctx.fillStyle="rgba(232,93,77,.5)";ctx.fillRect(sx-1.5,0,3,h);
  ctx.fillStyle="rgba(16,24,40,.6)";rr(ctx,w/2-104,h-34,208,30,8);ctx.fill();
  label(ctx,"wrong password ✕",w/2,h-18,"#fff",12.5,"center",700);
},
roundtrip(ctx,w,h,t){
  const p=cycle(t); drawCover(ctx,B.cv.cipher,0,0,w,h);
  ctx.save();ctx.beginPath();ctx.rect(0,0,w*p,h);ctx.clip();drawCover(ctx,B.cv.orig,0,0,w,h);ctx.restore();
  ctx.fillStyle=COL.teal;ctx.fillRect(w*p-1.5,0,3,h);
  ctx.fillStyle="rgba(16,24,40,.6)";rr(ctx,w/2-112,h-34,224,30,8);ctx.fill();
  label(ctx,"correct password · diff = 0",w/2,h-18,"#fff",12.5,"center",700);
},
};
function stripRows(ctx,w,h,p,detailed){
  const gutter=detailed?78:0, x0=gutter, iw=w-gutter-(detailed?16:0), ih=h-(detailed?26:0), strips=detailed?14:10, sh=ih/strips;
  for(let s=0;s<strips;s++){
    const y0=Math.floor(s*H/strips), y1=Math.floor((s+1)*H/strips);
    let sum=0;for(let y=y0;y<y1;y++)sum+=B.rowShifts[y];
    const shift=sum/(y1-y0), off=shift/W*iw*p;
    const sy=s*sh;
    ctx.save();ctx.beginPath();ctx.rect(x0,sy,iw,sh-2);ctx.clip();
    ctx.drawImage(B.cv.orig,0,y0,W,y1-y0,x0+off,sy,iw,sh-2);
    ctx.drawImage(B.cv.orig,0,y0,W,y1-y0,x0+off-iw,sy,iw,sh-2);
    ctx.restore();
    ctx.strokeStyle="rgba(255,255,255,.65)";ctx.strokeRect(x0+.5,sy+.5,iw-1,sh-3);
    if(detailed){
      label(ctx,"s="+Math.round(shift),gutter-12,sy+sh/2,COL.blue,13,"right",700);
      if(p>.02&&p<.98){ctx.fillStyle=COL.blue;const ax=x0+iw-26;ctx.beginPath();ctx.moveTo(ax,sy+sh/2-5);ctx.lineTo(ax+14,sy+sh/2);ctx.lineTo(ax,sy+sh/2+5);ctx.fill();}
    }
  }
  if(detailed){frame(ctx,x0,0,iw,ih);label(ctx,"wrap-around: right edge re-enters left",x0,h-10,COL.muted,12.5);}
}
function stripCols(ctx,w,h,p){
  const top=34, ih=h-top-24, strips=16, sw=w/strips;
  for(let s=0;s<strips;s++){
    const x0=Math.floor(s*W/strips), x1=Math.floor((s+1)*W/strips);
    let sum=0;for(let x=x0;x<x1;x++)sum+=B.colShifts[x];
    const shift=sum/(x1-x0), off=shift/H*ih*p, sx=s*sw;
    ctx.save();ctx.beginPath();ctx.rect(sx,top,sw-2,ih);ctx.clip();
    ctx.drawImage(B.cv.afterRows,x0,0,x1-x0,H,sx,top+off,sw-2,ih);
    ctx.drawImage(B.cv.afterRows,x0,0,x1-x0,H,sx,top+off-ih,sw-2,ih);
    ctx.restore();
    ctx.strokeStyle="rgba(255,255,255,.65)";ctx.strokeRect(sx+.5,top+.5,sw-3,ih-1);
    if(s%2===0)label(ctx,"s="+Math.round(shift),sx+sw/2,16,COL.blue,11.5,"center",700);
  }
  frame(ctx,0,top,w,ih);
  label(ctx,"wrap-around: bottom edge re-enters top",0,h-9,COL.muted,12.5);
}
function feistelDraw(ctx,w,h,t,mini){
  const px=B.px, steps=[["R",px.r,px.r1,"#E85D4D",px.k1],["G",px.g,px.g1,"#059669",px.k2],["B",px.b,px.b1,"#2563EB",px.k3]];
  const cyc=t%1, stage=Math.min(2,Math.floor(cyc*3)), local=phase(cyc*3-stage,0,1);
  const vals=steps.map((s,i)=> i<stage?s[2]: i>stage?s[1]: Math.round(s[1]+(s[2]-s[1])*local));
  const cx=mini?w*.30:w*.26, cy=h*.46, size=mini?104:150;
  // layered channel squares
  steps.forEach((s,i)=>{
    const off=(i-1)*(mini?20:30), lift=(i===stage?-14:0);
    ctx.fillStyle=`rgba(${i===0?"232,93,77":i===1?"5,150,105":"37,99,235"},.88)`;
    rr(ctx,cx-size/2+off,cy-size/2-off*.4+lift,size,size,14);ctx.fill();
    label(ctx,s[0],cx+off,cy-off*.4+lift-16,"#fff",mini?20:26,"center",800);
    label(ctx,String(vals[i]),cx+off,cy-off*.4+lift+18,"#fff",mini?17:22,"center",700);
  });
  label(ctx,`pixel (${px.r}, ${px.g}, ${px.b}) → (${px.r1}, ${px.g1}, ${px.b1})`,cx,h-18,COL.muted,mini?11.5:13,"center",600);
  // bars + equations right
  const bx=w*.52, bw=w*.42;
  steps.forEach((s,i)=>{
    const y=h*.20+i*h*.24;
    label(ctx,`${s[0]}${i<=stage?"₁":""} = ${vals[i]}`,bx,y-16,i===stage?s[3]:COL.muted,mini?12:14,"left",700);
    ctx.fillStyle="#E4E7EC";rr(ctx,bx,y,bw,mini?12:16,6);ctx.fill();
    ctx.fillStyle=s[3];rr(ctx,bx,y,Math.max(8,bw*vals[i]/255),mini?12:16,6);ctx.fill();
    if(!mini)label(ctx,`k${i+1}=${s[4]}`,bx+bw,y-16,COL.faint,12,"right");
  });
  if(!mini){
    const eq=[`r₁ = r + F(g, b, k₁)`,`g₁ = g + F(r₁, b, k₂)`,`b₁ = b + F(r₁, g₁, k₃)`][stage];
    ctx.fillStyle=COL.violetBg||"#F4F0FF";rr(ctx,bx,h-58,bw,40,10);ctx.fill();
    label(ctx,eq,bx+bw/2,h-37,COL.violet,15,"center",700);
  }
}
function waveDraw(ctx,w,h,t,before,after,mini,backward){
  const p=cycle(t), ih=h-(mini?0:26);
  drawCover(ctx,before,0,0,w,ih);
  const totalRows=H, done=Math.floor(p*totalRows);
  ctx.save();ctx.beginPath();
  if(!backward)ctx.rect(0,0,w,done/H*ih);else ctx.rect(0,ih-done/H*ih,w,done/H*ih);
  ctx.clip();drawCover(ctx,after,0,0,w,ih);ctx.restore();
  const y=backward?ih-p*ih:p*ih;
  const grad=ctx.createLinearGradient(0,y-46,0,y+46);
  grad.addColorStop(0,"rgba(5,150,105,0)");grad.addColorStop(.5,"rgba(5,150,105,.38)");grad.addColorStop(1,"rgba(5,150,105,0)");
  ctx.fillStyle=grad;ctx.fillRect(0,y-46,w,92);
  ctx.fillStyle=COL.teal;ctx.fillRect(0,y-1.5,w,3);
  frame(ctx,0,0,w,ih);
  if(!mini&&p>.03&&p<.97){
    ctx.fillStyle="rgba(16,24,40,.62)";rr(ctx,14,backward?ih-42:14,150,28,8);ctx.fill();
    label(ctx,"AFTER WAVE",89,backward?ih-27:29,"#fff",11.5,"center",700);
    ctx.fillStyle="rgba(255,255,255,.82)";rr(ctx,w-164,backward?14:ih-42,150,28,8);ctx.fill();
    label(ctx,"BEFORE WAVE",w-89,backward?29:ih-27,COL.muted,11.5,"center",700);
  }
  if(!mini){
    const byte=Math.round(p*W*H*3);
    label(ctx,`${backward?"← backward":"forward →"}  byte ${byte.toLocaleString()} / ${(W*H*3).toLocaleString()}`,0,h-10,COL.teal,13,"left",700);
    label(ctx,backward?"prev = next cipher byte":"prev = previous cipher byte",w,h-10,COL.muted,12.5,"right");
  }
}

/* ---------- deck engine ---------- */
const slides=[...document.querySelectorAll(".slide")];
const params=new URLSearchParams(location.search);
let cur=clamp(parseInt(params.get("slide")||"1",10)-1,0,slides.length-1);
let playing=params.get("t")==null, frozen=params.get("t")!=null?parseFloat(params.get("t")):null;
let animStart=performance.now(), pausedAt=0;
const DUR=6500;
const $=id=>document.getElementById(id);
function fit(){
  const s=Math.min(innerWidth/1280,innerHeight/720);
  $("stage").style.transform=`scale(${s})`;
  $("chrome").style.transform=`scale(${s})`; // chrome inside stage coords via positioning below
}
function layoutChrome(){
  const s=Math.min(innerWidth/1280,innerHeight/720);
  const ch=$("chrome");ch.style.width="1280px";ch.style.left=`calc(50% - ${640*s}px)`;ch.style.right="auto";
  ch.style.bottom=`calc(50% - ${360*s}px)`;ch.style.transform=`scale(${s})`;ch.style.transformOrigin="bottom left";
  const np=$("notes-panel");np.style.width=`${1152*s}px`;np.style.left=`calc(50% - ${576*s}px)`;np.style.right="auto";
  np.style.bottom=`calc(50% - ${296*s}px)`;
}
function go(n){
  cur=clamp(n,0,slides.length-1);
  slides.forEach((s,i)=>{s.classList.toggle("active",i===cur);s.classList.toggle("before",i<cur);});
  $("counter").textContent=`${cur+1} / ${slides.length}`;
  $("section-label").textContent=slides[cur].dataset.section||"";
  $("progress-bar").style.width=`${(cur+1)/slides.length*100}%`;
  const notes=slides[cur].querySelector(".notes");
  $("notes-panel").textContent=notes?notes.textContent:"";
  animStart=performance.now();pausedAt=0;
  history.replaceState(null,"","#"+(cur+1));
}
function progress(now){
  if(frozen!=null)return frozen;
  if(!playing)return pausedAt;
  return ((now-animStart)/DUR)%1;
}
function draw(now){
  if(B){
    const t=progress(now);
    slides[cur].querySelectorAll("canvas.anim").forEach(cv=>{
      const fn=ANIMS[cv.dataset.anim];if(!fn)return;
      const ctx=cv.getContext("2d");ctx.clearRect(0,0,cv.width,cv.height);
      ctx.fillStyle="#fff";ctx.fillRect(0,0,cv.width,cv.height);
      fn(ctx,cv.width,cv.height,t);
    });
    if(document.activeElement!==$("scrub"))$("scrub").value=Math.round(t*1000);
  }
  requestAnimationFrame(draw);
}
function togglePlay(){
  if(frozen!=null){frozen=null;playing=true;animStart=performance.now();$("btn-play").textContent="❚❚";return;}
  if(playing){pausedAt=progress(performance.now());playing=false;$("btn-play").textContent="▶";}
  else{playing=true;animStart=performance.now()-pausedAt*DUR;$("btn-play").textContent="❚❚";}
}
addEventListener("resize",()=>{fit();layoutChrome();});
addEventListener("keydown",e=>{
  if(["ArrowRight"," ","PageDown"].includes(e.key)){e.preventDefault();go(cur+1);}
  else if(["ArrowLeft","PageUp"].includes(e.key)){e.preventDefault();go(cur-1);}
  else if(e.key==="Home")go(0); else if(e.key==="End")go(slides.length-1);
  else if(e.key.toLowerCase()==="n")$("notes-panel").hidden=!$("notes-panel").hidden;
  else if(e.key.toLowerCase()==="p")togglePlay();
  else if(e.key.toLowerCase()==="f")document.documentElement.requestFullscreen?.();
});
$("btn-next").onclick=()=>go(cur+1);
$("btn-prev").onclick=()=>go(cur-1);
$("btn-play").onclick=togglePlay;
$("btn-notes").onclick=()=>$("notes-panel").hidden=!$("notes-panel").hidden;
$("scrub").addEventListener("input",e=>{frozen=e.target.value/1000;playing=false;$("btn-play").textContent="▶";});
$("stage").addEventListener("click",e=>{
  if(e.target.closest("button,input,a"))return;
  const r=$("stage").getBoundingClientRect();
  if(e.clientX>r.left+r.width*.72)go(cur+1);else if(e.clientX<r.left+r.width*.28)go(cur-1);
});
if(frozen!=null)document.body.classList.add("instant");
if(params.get("notes")==="1")$("notes-panel").hidden=false;
const img=new Image();
img.onload=()=>{prepare(img);fit();layoutChrome();go(cur);requestAnimationFrame(draw);window.__deckReady=true;};
img.src=IMG_DATA;
window.__deck={go,setT:t=>{frozen=t;},get cur(){return cur;}};
