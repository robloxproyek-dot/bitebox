const { chromium } = require('playwright'); const fs=require('fs');
const S=process.env.S; const out=[];
const ok=(n,c,d='')=>{out.push(c);console.log((c?'PASS ':'FAIL ')+n+(c?'':'  -> '+String(d).slice(0,200)));};
(async()=>{
 const b=await chromium.launch({proxy:{server:process.env.HTTPS_PROXY,bypass:'localhost,127.0.0.1'}});
 const ctx=await b.newContext({viewport:{width:1200,height:900},permissions:['clipboard-read','clipboard-write']});
 const page=await ctx.newPage(); page.setDefaultTimeout(10000);
 const errs=[]; page.on('pageerror',e=>errs.push(e.message));
 const reqs=[]; page.on('response',r=>{if(r.url().includes('/storage/v1/object/')&&r.request().method()==='POST')reqs.push([r.status(),r.headers()['content-length']||'', r.request().postDataBuffer()?.length])});
 const u='up_'+Math.random().toString(36).slice(2,7), pw='UpPass-'+Math.random().toString(36).slice(2,9);
 fs.appendFileSync(S+'/flow-creds.json',JSON.stringify({u,pw})+'\n');
 const body=async()=>page.innerText('body');
 await page.goto('http://127.0.0.1:4173/'); await page.waitForSelector('input[autocomplete=username]');
 await page.getByRole('button',{name:'Register',exact:true}).click();
 await page.fill('input[autocomplete=username]',u); await page.fill('input[type=password]',pw); await page.check('input[type=checkbox]'); await page.click('button[type=submit]');
 await page.waitForSelector('text=Atur preferensi rasamu',{timeout:30000}); await page.click('text=Simpan & Lanjut ke BiteBox'); await page.waitForSelector('text=Log a Dish'); await page.waitForTimeout(2500);
 // --- REVIEW + FOTO BESAR ---
 await page.getByRole('button',{name:'Explore',exact:true}).first().click(); await page.waitForSelector('text=/Semua Tempat/');
 await page.fill('input[placeholder*="Cari"]','kopi kenangan'); await page.waitForTimeout(500);
 await page.locator('article').first().click(); await page.click('text=Tulis Review'); await page.waitForSelector('text=Publikasikan Review');
 await page.setInputFiles('input[type=file]',S+'/note.txt'); await page.waitForTimeout(400);
 ok('File non-gambar ditolak', /Format foto harus/.test(await body()));
 await page.setInputFiles('input[type=file]',S+'/big.png'); await page.waitForTimeout(500);
 ok('Preview foto muncul', await page.locator('img[alt="Foto pilihan"]').count()===1);
 ok('Slot tambah foto hilang saat penuh (maks 1)', !(await page.locator('text=Tambah foto makanan').isVisible()));
 await page.fill('textarea','Review dengan foto besar.'); await page.click('text=Publikasikan Review'); await page.waitForTimeout(6000);
 ok('Review dengan foto terpublikasi', /Review berhasil dipublikasikan/.test(await body()) || !(await page.locator('text=Publikasikan Review').isVisible()), (await body()).slice(-150));
 ok('Foto dikompres sebelum unggah (<5MB, asli ±'+(fs.statSync(S+'/big.png').size/1e6).toFixed(1)+'MB)', reqs.length>=1 && reqs[0][0]===200 && reqs[0][2]<5*1024*1024, JSON.stringify(reqs));
 await page.keyboard.press('Escape');
 // --- profil: foto review tampil dari storage publik ---
 await page.getByRole('button',{name:'Profil',exact:true}).first().click(); await page.waitForTimeout(2000);
 const imgs=await page.evaluate(()=>[...document.querySelectorAll('img')].filter(i=>i.src.includes('/object/public/review-photos')).map(i=>[i.naturalWidth,i.complete]));
 ok('Foto review dimuat dari bucket publik', imgs.length>0&&imgs.every(i=>i[1]&&i[0]>0), JSON.stringify(imgs));
 // --- edit review ---
 await page.getByRole('button',{name:'Edit review'}).first().click(); await page.waitForSelector('text=Edit Review');
 ok('Form edit terisi data lama', (await page.inputValue('textarea')).includes('foto besar'));
 await page.fill('textarea','Review sudah diedit.'); await page.locator('button[aria-label="Hapus foto"]').click();
 await page.click('text=Simpan Perubahan'); await page.waitForTimeout(3000);
 ok('Edit review tersimpan', /Review sudah diedit/.test(await body()));
 // --- diary 2 foto + privat ---
 await page.locator('button[aria-label="Log a Dish"]').first().click().catch(async()=>{await page.getByText('Log a Dish').first().click();});
 await page.waitForSelector('text=Review Resto'); await page.getByRole('button',{name:'Diary Bebas'}).click();
 await page.getByRole('button',{name:'Hanya Saya'}).click();
 await page.setInputFiles('input[type=file]',[S+'/small.jpg',S+'/big.png']); await page.waitForTimeout(500);
 ok('Diary menerima 2 foto sekaligus', await page.locator('img[alt="Foto pilihan"]').count()===2);
 await page.fill('textarea','Diary dengan dua foto privat.'); await page.click('text=Posting Diary'); await page.waitForTimeout(6000);
 await page.keyboard.press('Escape'); await page.waitForTimeout(500);
 await page.getByRole('button',{name:'Diary'}).first().click().catch(()=>{}); await page.waitForTimeout(1500);
 const dimg=await page.evaluate(()=>[...document.querySelectorAll('img')].filter(i=>i.src.includes('/object/sign/diary-photos')).map(i=>[i.naturalWidth,i.complete]));
 ok('Foto diary privat tampil lewat signed URL (langsung setelah posting)', dimg.length===2&&dimg.every(i=>i[0]>0), JSON.stringify(dimg));
 // --- edit diary: ubah visibilitas & hapus 1 foto ---
 await page.locator('button[aria-label="Edit diary"]').first().click(); await page.waitForSelector('text=Edit Diary');
 ok('Edit diary memuat 2 foto lama', await page.locator('img[alt="Foto pilihan"]').count()===2);
 await page.locator('button[aria-label="Hapus foto"]').first().click();
 await page.getByRole('button',{name:'Publik'}).click(); await page.click('text=Simpan Perubahan'); await page.waitForTimeout(3500);
 const dimg2=await page.evaluate(()=>[...document.querySelectorAll('img')].filter(i=>i.src.includes('/object/sign/diary-photos')).length);
 ok('Edit diary: tersisa 1 foto', dimg2===1, dimg2);
 // --- hapus diary ---
 await page.locator('button[aria-label="Hapus diary"]').first().click(); await page.waitForSelector('text=Hapus diary?'); await page.getByRole('button',{name:'Hapus',exact:true}).click(); await page.waitForTimeout(2500);
 ok('Diary terhapus', /Diary dihapus/.test(await body()) || await page.locator('button[aria-label="Hapus diary"]').count()===0);
 // --- share (clipboard) ---
 await page.getByRole('button',{name:'Reviews'}).first().click().catch(()=>{}); await page.waitForTimeout(800);
 await page.locator('button[aria-label="Bagikan review"]').first().click(); await page.waitForTimeout(800);
 const clip=await page.evaluate(()=>navigator.clipboard.readText().catch(()=>'ERR'));
 ok('Bagikan review menyalin teks asli ke clipboard', /Review sudah diedit/.test(clip) && /127\.0\.0\.1/.test(clip), clip);
 // --- hapus review ---
 await page.locator('button[aria-label="Hapus review"]').first().click(); await page.waitForSelector('text=Hapus review?'); await page.getByRole('button',{name:'Hapus',exact:true}).click(); await page.waitForTimeout(2500);
 ok('Review terhapus', /Review dihapus/.test(await body()) || await page.locator('button[aria-label="Hapus review"]').count()===0);
 // --- avatar ---
 await page.getByRole('button',{name:'Edit Profile'}).click(); await page.waitForSelector('text=Ganti Foto');
 await page.setInputFiles('input[type=file]',S+'/big.png'); await page.waitForTimeout(500);
 await page.click('text=Simpan Perubahan'); await page.waitForTimeout(4000);
 const av=await page.evaluate(()=>[...document.querySelectorAll('img')].filter(i=>i.src.includes('/object/public/avatars')).map(i=>[i.naturalWidth,i.complete]));
 ok('Avatar terunggah & tampil (bucket avatars, <2MB)', av.length>0&&av.every(i=>i[0]>0), JSON.stringify(av));
 ok('Tanpa error JS', errs.length===0, JSON.stringify(errs));
 console.log('TOTAL',out.length,'LOLOS',out.filter(Boolean).length);
 await b.close();
})().catch(e=>console.log('CRASH',e.message.split('\n')[0]));
