const { chromium, devices } = require('playwright'); const fs=require('fs');
const S=process.env.S; const out=[];
const ok=(n,c,d='')=>{out.push(c);console.log((c?'PASS ':'FAIL ')+n+(c?'':'  -> '+String(d).slice(0,220)));};
(async()=>{
 const b=await chromium.launch({proxy:{server:process.env.HTTPS_PROXY,bypass:'localhost,127.0.0.1'}});
 const ctx=await b.newContext({viewport:{width:402,height:874},deviceScaleFactor:1,permissions:['clipboard-read','clipboard-write']});
 const page=await ctx.newPage(); page.setDefaultTimeout(10000);
 const errs=[]; page.on('pageerror',e=>errs.push(e.message));
 const body=()=>page.innerText('body');
 await page.goto('http://127.0.0.1:4173/'); await page.waitForSelector('input[autocomplete=username]'); await page.waitForTimeout(1500);
 ok('Login: tautan Forgot Password tampil', await page.getByRole('button',{name:'Forgot Password?'}).isVisible());
 await page.screenshot({path:S+'/p_login.png'});
 await page.getByRole('button',{name:'Forgot Password?'}).click(); await page.waitForTimeout(300);
 ok('Layar Reset Password: username + kode + password baru', await page.locator('input[placeholder^="XXXXX"]').isVisible() && /Password baru/.test(await body()));
 await page.fill('input[autocomplete=username]','tidak_ada'); await page.fill('input[placeholder^="XXXXX"]','AAAAA-BBBBB-CCCCC-DDDDD-EEEEE-FFFFF'); await page.fill('input[type=password]','PasswordBaru1');
 await page.screenshot({path:S+'/p_reset.png'});
 await page.click('button[type=submit]'); await page.waitForTimeout(2500);
 console.log('   (pesan reset:', (await body()).split('\n').filter(l=>/salah|kode|migrasi|izin|gagal|permission/i.test(l)).slice(-1)[0],')');
 await page.getByRole('button',{name:'Back to Log In'}).click();
 // PWA
 const cdp=await ctx.newCDPSession(page);
 const man=await cdp.send('Page.getAppManifest');
 ok('Manifest terbaca tanpa error', (man.errors||[]).length===0 && man.url.endsWith('manifest.webmanifest'), JSON.stringify(man.errors));
 const inst=await cdp.send('Page.getInstallabilityErrors');
 ok('Chrome: syarat instalasi terpenuhi (0 galat)', (inst.installabilityErrors||[]).length===0, JSON.stringify(inst.installabilityErrors));
 await page.waitForFunction(()=>navigator.serviceWorker.getRegistration().then(r=>r&&r.active),null,{timeout:15000}).catch(()=>{});
 await page.reload(); await page.waitForTimeout(1500);
 ok('Service worker aktif & mengontrol halaman', await page.evaluate(()=>!!navigator.serviceWorker.controller));
 await ctx.setOffline(true); await page.reload().catch(()=>{}); await page.waitForTimeout(1500);
 ok('Offline: shell aplikasi tetap terbuka (layar login)', /Log In|Welcome Back/.test(await body()), (await body()).slice(0,100));
 await ctx.setOffline(false);
 // daftar akun
 const u='pw_'+Math.random().toString(36).slice(2,7), pw='PwPass-'+Math.random().toString(36).slice(2,9);
 fs.appendFileSync(S+'/flow-creds.json',JSON.stringify({u,pw})+'\n');
 await page.reload(); await page.waitForSelector('input[autocomplete=username]');
 await page.getByRole('button',{name:'Register',exact:true}).click();
 await page.fill('input[autocomplete=username]',u); await page.fill('input[type=password]',pw); await page.check('input[type=checkbox]'); await page.click('button[type=submit]');
 await page.waitForSelector('text=Atur preferensi rasamu',{timeout:30000}); await page.waitForTimeout(2500);
 console.log('   modal kode pemulihan muncul:', /Simpan kode pemulihanmu/.test(await body()),'(butuh migrasi 0012)');
 if(await page.getByText('Simpan kode pemulihanmu').count()){ await page.screenshot({path:S+'/p_recovery.png'}); await page.check('input[type=checkbox]'); await page.getByRole('button',{name:'Lanjut'}).click(); }
 await page.click('text=Simpan & Lanjut ke BiteBox'); await page.waitForSelector('button[aria-label="Log a Dish"]'); await page.waitForTimeout(2500);
 // Edit profile
 await page.getByRole('button',{name:'Profile'}).last().click(); await page.waitForTimeout(800);
 await page.getByRole('button',{name:'Edit Profile'}).click(); await page.waitForTimeout(600);
 ok('Edit Profile: Ganti Password, Kode Pemulihan, Pasang di Layar Utama ada', /Ganti Password/.test(await body())&&/Kode Pemulihan/.test(await body())&&/Pasang di Layar Utama/.test(await body()));
 await page.screenshot({path:S+'/p_editprofile.png',fullPage:false});
 await page.getByRole('button',{name:'Pasang di Layar Utama'}).click(); await page.waitForTimeout(400);
 ok('Panduan pasang (Android/Chrome) tampil', /Instal aplikasi|Tambahkan ke Layar Utama/.test(await body()));
 await page.screenshot({path:S+'/p_install.png'}); await page.getByRole('button',{name:'Mengerti'}).click();
 // ganti password
 await page.getByRole('button',{name:'Ganti Password'}).click(); await page.waitForTimeout(300);
 await page.fill('input[autocomplete=current-password]','salah-salah'); await page.fill('input[autocomplete=new-password]','PasswordBaru-99');
 await page.getByRole('button',{name:'Simpan',exact:true}).click(); await page.waitForTimeout(2500);
 ok('Ganti password: password lama salah ditolak', /Password saat ini salah/.test(await body()), (await body()).slice(-120));
 await page.fill('input[autocomplete=current-password]',pw); await page.getByRole('button',{name:'Simpan',exact:true}).click(); await page.waitForTimeout(3000);
 ok('Ganti password: berhasil', /Password diperbarui/.test(await body()));
 fs.appendFileSync(S+'/flow-creds.json',JSON.stringify({u,pw:'PasswordBaru-99'})+'\n');
 await page.keyboard.press('Escape'); 
 // kamera + galeri pada review
 await page.getByRole('button',{name:'Explore'}).last().click(); await page.waitForSelector('text=/Semua Tempat/');
 await page.fill('input[placeholder*="Cari"]','kopi kenangan'); await page.waitForTimeout(500);
 await page.locator('article').first().click(); await page.click('text=Tulis Review'); await page.waitForSelector('text=Publikasikan Review');
 ok('Picker: tombol Tambah foto + Ambil foto (kamera)', await page.getByText('Ambil foto').isVisible() && await page.getByText('Tambah foto makanan').isVisible());
 const cam=page.locator('input[capture="environment"]'); 
 ok('Input kamera memakai capture=environment', await cam.count()===1);
 await cam.setInputFiles(S+'/small.jpg'); await page.waitForTimeout(400);
 ok('Foto dari kamera masuk sebagai pratinjau', await page.locator('img[alt="Foto pilihan"]').count()===1);
 await page.locator('input[type=file][multiple]').setInputFiles([S+'/small.jpg',S+'/small.jpg',S+'/small.jpg',S+'/small.jpg']); await page.waitForTimeout(500);
 ok('Review menerima hingga 5 foto', await page.locator('img[alt="Foto pilihan"]').count()===5, await page.locator('img[alt="Foto pilihan"]').count());
 ok('Tombol tambah hilang saat 5 foto penuh', await page.getByText('Ambil foto').count()===0);
 await page.screenshot({path:S+'/p_picker.png'});
 await page.fill('textarea','Review dengan banyak foto.'); await page.click('text=Publikasikan Review'); await page.waitForTimeout(7000);
 ok('Review multi-foto terpublikasi', /Review berhasil dipublikasikan/.test(await body()) || !(await page.locator('text=Publikasikan Review').isVisible()));
 ok('Tanpa error JS', errs.length===0, JSON.stringify(errs));
 console.log('TOTAL',out.length,'LOLOS',out.filter(Boolean).length);
 // iOS: panduan Safari
 const ios=await b.newContext({...devices['iPhone 13']}); const ip=await ios.newPage(); ip.setDefaultTimeout(10000);
 await ip.goto('http://127.0.0.1:4173/'); await ip.waitForSelector('input[autocomplete=username]');
 ok('iOS: apple-touch-icon & meta web-app terpasang', await ip.evaluate(()=>!!document.querySelector('link[rel=apple-touch-icon]')&&document.querySelector('meta[name=apple-mobile-web-app-capable]')?.content==='yes'&&/viewport-fit=cover/.test(document.querySelector('meta[name=viewport]').content)));
 await b.close();
})().catch(e=>console.log('CRASH',e.message.split('\n')[0]));
