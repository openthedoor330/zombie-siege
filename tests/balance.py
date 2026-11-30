# headless fast-forward bot (no god). It plays like a decent player: kites, drag-aims at the nearest zombie (auto-aim is NOT used),
# walks over coins / hearts when safe, dashes/jumps/blasts, and shops greedily between attempts (hearts, magnet, per-weapon upgrades, weapons, skills).
# Prints the level reached per run so the difficulty curve with the HEARTS system can be eyeballed.
import json,sys
from playwright.sync_api import sync_playwright
RUNS=int(sys.argv[1]) if len(sys.argv)>1 else 3
MAXL=int(sys.argv[2]) if len(sys.argv)>2 else 40
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':450,'height':700});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///workspace/zombie/index.html');pg.wait_for_timeout(300)
    r=pg.evaluate("""([RUNS,MAXL])=>{
      const out=[];ZS.UI.modal=null;
      for(let run=0;run<RUNS;run++){
        const D=ZS.Storage.data;D.coins=0;D.owned={pistol:true};D.weapon='pistol';D.lv={hp:0,mag:0};D.sk={dash:0,jump:0,blast:0};D.level=1;D.cleared=0;D.autoAim=false;
        for(const w in D.wl)D.wl[w]={dmg:0,rate:0,spec:0};ZS.Economy.sync();
        const log=[];let L=1,deaths=0,tot=0;
        for(let tries=0;tries<400&&L<=MAXL;tries++){
          ZS.UI.modal=null;ZS.Main.G.selLevel=L;ZS.Main.startRun();const P=ZS.Player,G=ZS.Main.G;let died=false,won=false,hits=0,lastHp=P.hp;
          for(let step=0;step<60*60*5;step++){
            const m=ZS.UI.modal;
            if(m==='victory'){won=true;break;} if(m==='revive'||m==='result'){died=true;break;} if(m)ZS.UI.modal=null;
            if(P.hp<lastHp)hits++; lastHp=P.hp;
            const es=ZS.Enemies.pool.items;let fx=0,fy=0,near=1e9,ne=null;
            for(const e of es){const dx=P.x-e.x,dy=P.y-e.y,d=Math.hypot(dx,dy)||1;if(d<near){near=d;ne=e;}const rr=e.mid||e.boss?260:170;if(d<rr){const w=(e.mid||e.boss?2.5:1)/(d/60);fx+=dx/d*w;fy+=dy/d*w;}
              if(e.st===1&&d<400){ // telegraph: sidestep perpendicular to the lane
                const px=-e.dy,py=e.dx,s=Math.sign((P.x-e.x)*px+(P.y-e.y)*py)||1;fx+=px*s*6;fy+=py*s*6;}}
            // pickups when calm
            if(near>130){let bd=1e9,t=null;for(const c of ZS.Economy.pool.items){const d=Math.hypot(c.x-P.x,c.y-P.y);if(d<bd&&d<260){bd=d;t=c;}}
              if(P.hp<P.maxHp)for(const h of ZS.Economy.hpool.items){const d=Math.hypot(h.x-P.x,h.y-P.y);if(d<bd+120&&d<400){bd=d;t=h;}}
              if(t){const dx=t.x-P.x,dy=t.y-P.y,d=Math.hypot(dx,dy)||1;fx+=dx/d*2;fy+=dy/d*2;}}
            fx+=(ZS.World.w/2-P.x)*0.003;fy+=(ZS.World.h/2-P.y)*0.003;const l=Math.hypot(fx,fy)||1;
            ZS.Input.moveX=fx/l*Math.min(1,l);ZS.Input.moveY=fy/l*Math.min(1,l);
            if(ne){ZS.Input.aimActive=true;ZS.Input.aimAngle=Math.atan2(ne.y-P.y,ne.x-P.x);}else ZS.Input.aimActive=false;
            if(near<55&&ZS.Skills.ready('dash'))ZS.Skills.use('dash'); else if(near<40&&ZS.Skills.ready('jump'))ZS.Skills.use('jump');
            if(ZS.Enemies.count()>=5&&ZS.Skills.ready('blast')&&near<90)ZS.Skills.use('blast');
            ZS.Main.update(1/60);
          }
          const E=ZS.Economy;tot++;
          log.push(won?`L${L}:win(${hits}hit)`:`L${L}:die(w${ZS.Wave.n})`);
          if(won){L++;}else deaths++;
          // shop: greedy by cheapest affordable thing, equip best dps
          let again=true;while(again){again=false;let best=null,bp=1e9;
            for(const id of ['hp','mag'])if(E.canBuy(id)&&E.upgradePrice(id)<bp){best=['g',id];bp=E.upgradePrice(id);}
            for(const w of ZS.CFG.weaponOrder)if(E.owned[w])for(const k of ['dmg','rate','spec'])if(E.canBuyW(w,k)&&E.wPrice(w,k)<bp){best=['w',w,k];bp=E.wPrice(w,k);}
            for(const w of ZS.CFG.weaponOrder)if(w!=='pistol'&&!E.owned[w]&&E.coins>=ZS.CFG.weapons[w].price&&ZS.CFG.weapons[w].price<bp){best=['b',w];bp=ZS.CFG.weapons[w].price;}
            for(const sk of ['dash','jump','blast'])if(E.canBuySkill(sk)&&ZS.Skills.price(sk)<bp){best=['s',sk];bp=ZS.Skills.price(sk);}
            if(best){if(best[0]==='g')E.buyUpgrade(best[1]);else if(best[0]==='w')E.buyW(best[1],best[2]);else if(best[0]==='b')E.buyWeapon(best[1]);else E.buySkill(best[1]);again=true;}}
          let bw='pistol',bd=0;for(const w of ZS.CFG.weaponOrder)if(E.owned[w]){const d=E.stats(w).dps;if(d>bd){bd=d;bw=w;}}E.equip(bw);
          ZS.UI.modal=null; ZS.Main.G.phase='menu';
          if(!won&&log.filter(x=>x.startsWith('L'+L+':die')).length>=8)break;
        }
        out.push({reached:L,tries:tot,deaths,coins:ZS.Economy.coins,hearts:ZS.Economy.maxHp(),weapon:ZS.Economy.weapon,wl:JSON.stringify(ZS.Storage.data.wl),log:log.join(' ')});
      }
      return out;}""",[RUNS,MAXL])
    for x in r: print('reached L%d tries %d deaths %d hearts %d weapon %s coins %d'%(x['reached'],x['tries'],x['deaths'],x['hearts'],x['weapon'],x['coins']),'\n  ',x['log'][:420])
    print('errs',errs)
