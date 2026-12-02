const { chromium } = require('playwright'); const fs=require('fs');
const S=process.env.S; const T=JSON.parse(fs.readFileSync(S+'/two.json'));
const out=[]; const ok=(n,c,d='')=>{out.push(c);console.log((c?'PASS ':'FAIL ')+n+(c?'':'  -> '+String(d).slice(0,220)));};
(async()=>{
 const b=await chromium.launch({proxy:{server:process.env.HTTPS_PROXY,bypass:'localhost,127.0.0.1'}});
 const mk=async(a)=>{const c=await b.newContext({viewport:{width:1200,height:900}});const p=await c.newPage();p.setDefaultTimeout(10000);p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.goto('http://127.0.0.1:4173/');await p.waitForSelector('input[autocomplete=username]');
  await p.fill('input[autocomplete=username]',a.u);await p.fill('input[type=password]',a.pw);await p.click('button[type=submit]');
  await p.waitForSelector('text=Log a Dish');await p.waitForTimeout(3000);return p;};
 const px=await mk(T.X), py=await mk(T.Y);
 const body=(p)=>p.innerText('body');
 // foto diary teman lewat signed URL
 const imgs=await py.evaluate(()=>[...document.querySelectorAll('img')].filter(i=>i.src.includes('/object/sign/diary-photos')).map(i=>[i.naturalWidth]));
 ok('Y (teman) melihat foto diary X lewat signed URL', imgs.length>0&&imgs.every(i=>i[0]>0), JSON.stringify(imgs));
 const blend=async(p)=>{await p.getByRole('button',{name:'Match & Blend'}).first().click();await p.waitForTimeout(700);};
 // Food Twin
 await blend(py); await py.getByText('Food Twin (1-on-1)').click(); await py.waitForTimeout(1200);
 const tw=await body(py);
 ok('Food Twin: skor kecocokan teman mutual tampil', /\d+%/.test(tw)&&/KECOCOKAN SELERA/i.test(tw), tw.slice(0,160));
 ok('Food Twin: alasan kecocokan dihitung dari taste', /Level pedas|Level spicy/i.test(tw), tw.slice(0,300));
 await py.screenshot({path:S+'/twin.png'});
 // rencana & vote
 for(const p of [px,py]){ await blend(p); await p.getByText('Makan Bareng (Group)').click(); await p.waitForTimeout(800);
   await p.locator('div',{hasText:'Plan Audit'}).getByRole('button',{name:'Lanjutkan voting'}).last().click(); await p.waitForTimeout(800);}
 ok('Y (anggota) membuka layar vote rencana X', await py.getByRole('button',{name:'+ Vote'}).count()>0, (await body(py)).slice(0,200));
 const cnt=async(p)=>(await body(p)).match(/(\d+) vote/g)||[];
 const before=await cnt(px);
 await py.getByRole('button',{name:'+ Vote'}).first().click(); await py.waitForTimeout(1500);
 ok('Y: vote tersimpan', /Dipilih/.test(await body(py)));
 await px.waitForTimeout(5000);
 const after=await cnt(px);
 ok('REALTIME vote: X melihat suara Y tanpa refresh', JSON.stringify(before)!==JSON.stringify(after), JSON.stringify([before,after]));
 // realtime balasan
 for(const p of [py]){ await p.getByRole('button',{name:'Home'}).first().click().catch(()=>p.getByRole('button',{name:'Feed',exact:true}).first().click()); await p.waitForTimeout(800);}
 const art=py.locator('article',{hasText:'Diary Publik Audit'}).first();
 await art.getByRole('button',{name:'Buka thread'}).click(); await py.waitForTimeout(800);
 ok('Thread diary terbuka', await py.locator('input[placeholder*="Tulis balasan"],textarea[placeholder*="Tulis balasan"]').count()>0);
 const marker='rt-'+Date.now();
 const rr=await px.evaluate(async([m])=>true,[marker]);
 // X membalas lewat UI
 await px.getByRole('button',{name:'Feed',exact:true}).first().click(); await px.waitForTimeout(800);
 const xart=px.locator('article',{hasText:'Diary Publik Audit'}).first();
 await xart.locator('button:has(svg.lucide-message-circle)').first().click(); 
 const xin=px.locator('input[placeholder^="Balas"]').first(); await xin.fill(marker); await xin.press('Enter');
 await py.waitForTimeout(5000);
 ok('REALTIME balasan: Y melihat balasan X di thread tanpa refresh', (await body(py)).includes(marker));
 ok('Tanpa error JS (2 sesi)', px.errs.length+py.errs.length===0, JSON.stringify([px.errs,py.errs]));
 console.log('TOTAL',out.length,'LOLOS',out.filter(Boolean).length);
 await b.close();
})().catch(e=>console.log('CRASH',e.message.split('\n')[0]));
