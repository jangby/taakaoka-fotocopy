import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, ArrowDownToLine, ArrowRight, Banknote, Check, Clock3, FileText, Gauge, LogIn, LogOut, Menu, Minus, Monitor, Plus, Printer, Search, ShieldCheck, Upload, X } from 'lucide-react';

const pesananAwal = [
  { token: '#Q-042', name: 'Alma Putri', file: 'materi_pelatihan.pdf', pages: 500, mode: 'H&P · A4', total: 127500, status: 'Dicetak', time: '09:42' },
  { token: '#Q-043', name: 'Bima Santoso', file: 'proposal_revisi.pdf', pages: 36, mode: 'H&P · A4', total: 18000, status: 'Menunggu', time: '09:47' },
  { token: '#Q-044', name: 'Nadia Putri', file: 'formulir_izin.pdf', pages: 12, mode: 'Berwarna · A4', total: 24000, status: 'Siap', time: '09:53' },
  { token: '#Q-045', name: 'Kantor Cipta Karya', file: 'laporan_final.pdf', pages: 84, mode: 'H&P · F4', total: 42000, status: 'Menunggu', time: '10:01' },
];

const dataGrafik = [{ day:'27 Nov', revenue:2.2, cost:.8 },{ day:'28 Nov', revenue:2.55, cost:.88 },{ day:'29 Nov', revenue:2.35, cost:.84 },{ day:'30 Nov', revenue:3.0, cost:1.12 },{ day:'01 Des', revenue:2.86, cost:.95 },{ day:'02 Des', revenue:3.18, cost:1.02 },{ day:'03 Des', revenue:3.48, cost:1.12 }];

const rupiah = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID');
const TombolNavigasi = ({ active, icon: Icon, children, onClick }) => <button className={`nav-item ${active ? 'active' : ''}`} onClick={onClick}><Icon size={15}/>{children}</button>;
const Status = ({ children }) => <span className={`status ${String(children).toLowerCase().replaceAll(' ','-')}`}>{children}</span>;

function Masuk({ onClose, onLogin }) {
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);

  async function submit(e){
    e.preventDefault();
    setError('');
    if(!supabase){setError('Hubungkan Supabase terlebih dahulu melalui berkas .env.');return;}
    setBusy(true);
    const {data,error:err}=await supabase.auth.signInWithPassword({email,password});
    setBusy(false);
    if(err){setError(err.message==='Invalid login credentials'?'Email atau kata sandi salah.':err.message);return;}
    const {data:profil}=await supabase.from('profiles').select('full_name,role').eq('id',data.user.id).single();
    onLogin({user:data.user,...(profil||{})});
    onClose();
  }

  return <div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&onClose()}>
    <form className="login-card" onSubmit={submit}>
      <button className="close" type="button" onClick={onClose} aria-label="Tutup"><X size={18}/></button>
      <div className="brand-mark large"><Printer size={23}/></div>
      <p class="eyebrow">AREA TIM TAKAOKA</p>
      <h2>Selamat datang</h2>
      <p className="muted">Masuk untuk mengelola pesanan dan operasional toko.</p>
      <label>Alamat email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="nama@email.com"/></label>
      <label>Kata sandi<input type="password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Masukkan kata sandi"/></label>
      {error&&<div className="error-box">{error}</div>}
      <button className="primary wide" disabled={busy}>{busy?'Memproses...':'Masuk ke dashboard'} <ArrowRight size={16}/></button>
      <div className="login-note"><ShieldCheck size={15}/> Akses admin dan operator dikelola oleh pemilik toko.</div>
    </form>
  </div>;
}

function App(){
  const [page,setPage]=useState('pos');
  const [user,setUser]=useState(null);
  const [loginOpen,setLoginOpen]=useState(false);
  const [orders,setOrders]=useState(pesananAwal);
  const [query,setQuery]=useState('');
  const [pages,setPages]=useState(500);
  const [paper,setPaper]=useState('A4');
  const [color,setColor]=useState('H&P');
  const [sides,setSides]=useState('Satu sisi');
  const [finish,setFinish]=useState('Tidak ada');
  const [file,setFile]=useState(null);
  const [customer,setCustomer]=useState('');
  const [phone,setPhone]=useState('');
  const [toast,setToast]=useState('');
  const [payment,setPayment]=useState('Tunai');
  const [dbOrders,setDbOrders]=useState(false);

  useEffect(()=>{
    if(!supabase)return;
    supabase.auth.getSession().then(({data})=>{if(data.session)muatPengguna(data.session.user)});
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{if(session)muatPengguna(session.user);else setUser(null)});
    return()=>subscription.unsubscribe();
  },[]);

  async function muatPengguna(authUser){
    const {data}=await supabase.from('profiles').select('full_name,role').eq('id',authUser.id).single();
    setUser({user:authUser,...(data||{role:'operator'})});
  }

  useEffect(()=>{
    if(!supabase)return;
    supabase.from('orders').select('*').order('created_at',{ascending:false}).limit(30).then(({data,error})=>{
      if(data&&!error){
        setDbOrders(true);
        setOrders(data.map(o=>({
          token:o.token,
          name:o.customer_name,
          file:o.file_name||'Pesanan loket',
          pages:o.page_count,
          mode:`${o.color_mode==='B&W'?'H&P':o.color_mode==='Color'?'Berwarna':o.color_mode} · ${o.paper_size}`,
          total:o.total,
          status:o.status==='Waiting'?'Menunggu':o.status==='Printing'?'Dicetak':o.status==='Ready'?'Siap':o.status==='Completed'?'Selesai':'Dibatalkan',
          time:new Date(o.created_at).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})
        })));
      }
    });
  },[]);

  const rate=color==='Berwarna'?800:300;
  const unit=pages>=500?255:rate;
  const subtotal=pages*unit+(finish==='Spiral binding'?7500:finish==='Laminating'?10000:0);
  const total=subtotal;
  const filtered=orders.filter(o=>`${o.token} ${o.name} ${o.file}`.toLowerCase().includes(query.toLowerCase()));

  function notify(s){setToast(s);setTimeout(()=>setToast(''),3500)}

  async function buatPesanan(){
    if(!customer.trim()||!phone.trim()){notify('Isi nama dan nomor WhatsApp terlebih dahulu.');return;}
    if(!file){notify('Silakan pilih dokumen yang akan dicetak.');return;}
    const token=`#Q-${String(Math.floor(46+Math.random()*900)).padStart(3,'0')}`;
    let driveUrl=null;
    if(supabase){
      try {
        const {data:sessionData}=await supabase.auth.getSession();
        const form=new FormData();
        form.append('file',file);
        const response=await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/upload-to-drive`,{
          method:'POST',
          headers:{Authorization:`Bearer ${sessionData.session?.access_token||import.meta.env.VITE_SUPABASE_ANON_KEY}`,'apikey':import.meta.env.VITE_SUPABASE_ANON_KEY},
          body:form
        });
        if(response.ok) driveUrl=(await response.json()).webViewLink;
      } catch(e){console.warn('Unggahan Google Drive tidak tersedia',e)}

      const {error}=await supabase.from('orders').insert({
        token,customer_name:customer,phone,file_name:file.name,file_url:driveUrl,
        page_count:pages,paper_size:paper,color_mode:color==='H&P'?'B&W':color==='Berwarna'?'Color':color,
        sides,finishing:finish,total,status:'Waiting'
      });
      if(error){notify(`Pesanan belum tersimpan: ${error.message}`);return;}
    }

    const order={token,name:customer,file:file.name,pages,mode:`${color} · ${paper}`,total,status:'Menunggu',time:new Date().toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})};
    setOrders(o=>[order,...o]); setFile(null);setCustomer('');setPhone('');
    notify(`Pesanan ${token} masuk antrean!`);
  }

  async function updateStatus(order,next){
    const statusDatabase=next==='Menunggu'?'Waiting':next==='Dicetak'?'Printing':next==='Siap'?'Ready':next==='Selesai'?'Completed':'Cancelled';
    if(supabase&&dbOrders){
      const {error}=await supabase.from('orders').update({status:statusDatabase}).eq('token',order.token);
      if(error){notify(error.message);return;}
    }
    setOrders(list=>list.map(o=>o.token===order.token?{...o,status:next}:o));
    notify(`${order.token} diperbarui: ${next}`);
  }

  async function logout(){await supabase?.auth.signOut();setUser(null);setPage('pos')}

  function switchPage(next){
    if((next==='analytics'||next==='pos')&&!user){setLoginOpen(true);return;}
    if(next==='analytics'&&user.role!=='admin'){notify('Halaman analitik hanya untuk admin.');return;}
    setPage(next);
  }

  const isStaff=!!user;
  const todaySales=orders.filter(o=>o.status!=='Dibatalkan').reduce((n,o)=>n+o.total,0);

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#" onClick={e=>{e.preventDefault();setPage('portal')}}>
        <span className="brand-mark"><Printer size={21}/></span>
        <span className="brand-copy">Takaoka<small>STUDIO CETAK & FOTO COPY</small></span>
      </a>
      <nav className="main-nav">
        <TombolNavigasi active={page==='pos'} icon={Monitor} onClick={()=>switchPage('pos')}>POS & Antrean</TombolNavigasi>
        <TombolNavigasi active={page==='portal'} icon={FileText} onClick={()=>setPage('portal')}>Pesan Online</TombolNavigasi>
        <TombolNavigasi active={page==='analytics'} icon={Gauge} onClick={()=>switchPage('analytics')}>Analitik</TombolNavigasi>
      </nav>
      <div className="top-actions">
        {page==='pos'&&<div className="search-box"><Search size={15}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cari pesanan atau pelanggan"/></div>}
        {isStaff?<button className="staff-pill" onClick={logout}><span className="online-dot"/> {user.full_name||user.user?.email} · {user.role==='admin'?'Admin':'Operator'} <LogOut size={14}/></button>:<button className="login-link" onClick={()=>setLoginOpen(true)}><LogIn size={15}/> Masuk tim</button>}
        {page==='pos'&&isStaff&&<button className="primary" onClick={()=>document.getElementById('customer-name')?.focus()}><Plus size={16}/> Pesanan baru</button>}
        <button className="mobile-menu" onClick={()=>notify('Gunakan navigasi utama untuk berpindah halaman.')}><Menu/></button>
      </div>
    </header>

    <main className="content">
      {page==='portal'&&<>
        <section className="hero">
          <div><p className="eyebrow light">PORTAL PELANGGAN / 01</p><h1>Cetak beres,<br className="mobile-break"/> tanpa antre.</h1><p>Unggah dokumen, atur kebutuhan cetak, dan pantau status pesanan dengan mudah.</p></div>
          <div className="hero-track"><div className="track-title"><span>Lacak pesanan</span><span className="ready-pill"><Clock3 size={13}/> Est. selesai 25 menit</span></div><div className="track-form"><input placeholder="Contoh: #Q-042" value={query} onChange={e=>setQuery(e.target.value)}/><button className="primary" onClick={()=>document.getElementById('queue-board')?.scrollIntoView({behavior:'smooth'})}>Cari <ArrowRight size={14}/></button></div></div>
        </section>
        <section className="portal-grid">
          <article className="panel upload-panel">
            <div className="section-heading"><div><p className="eyebrow">01 / DOKUMEN ANDA</p><h2>Unggah & pengaturan cetak</h2><p>PDF, DOC, atau gambar · maksimal 25 MB</p></div><span className="step-number">01</span></div>
            <label className={`dropzone ${file?'has-file':''}`}>
              <input type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" onChange={e=>setFile(e.target.files?.[0]||null)}/>
              <span className="upload-icon"><Upload size={19}/></span>
              <span><b>{file?file.name:'Seret file ke sini atau pilih dokumen'}</b><small>{file?`${(file.size/1024/1024).toFixed(1)} MB · siap diunggah`:'PDF, DOC, JPG, PNG — hingga 25 MB'}</small></span>
              <span className="browse-btn">Pilih berkas</span>
            </label>
            {file&&<div className="file-ready"><FileText size={16}/><span>{file.name} <small>{pages} halaman terdeteksi</small></span><button onClick={()=>setFile(null)} aria-label="Hapus berkas"><X size={15}/></button></div>}
            <div className="settings-grid">
              {[['Ukuran kertas',paper,setPaper,['A4','F4','A3']],['Jenis kertas','HVS 70g',()=>{},['HVS 70g','HVS 80g','Art Paper']],['Mode warna',color,setColor,['H&P','Berwarna']],['Sisi cetak',sides,setSides,['Satu sisi','Dua sisi']],['Finishing',finish,setFinish,['Tidak ada','Jilid spiral','Laminasi']]].map(([label,value,setter,options])=><label key={label}>{label}<select value={value} onChange={e=>setter(e.target.value)}>{options.map(x=><option key={x}>{x}</option>)}</select></label>)}
            </div>
            <label className="notes-label">Catatan untuk operator <span>(opsional)</span><input placeholder="Contoh: Urutkan halaman sesuai dokumen asli."/></label>
          </article>
          <aside className="panel price-panel">
            <div className="section-heading"><div><p className="eyebrow">02 / ESTIMASI HARGA</p><h2>Rincian pesanan</h2><p>Harga transparan sebelum dikirim ke antrean.</p></div><span className="price-icon"><Banknote size={18}/></span></div>
            <div className="price-table"><div><span>{color} · {pages} × {rupiah(rate)}</span><b>{rupiah(pages*rate)}</b></div>{pages>=500&&<div className="discount"><span>Diskon volume · 15%</span><b>−{rupiah(pages*rate-subtotal+(finish==='Jilid spiral'?7500:finish==='Laminasi'?10000:0))}</b></div>}{finish!=='Tidak ada'&&<div><span>Finishing · {finish}</span><b>{rupiah(finish==='Jilid spiral'?7500:10000)}</b></div>}</div>
            <div className="page-counter"><span>Jumlah halaman</span><div><button onClick={()=>setPages(Math.max(1,pages-10))}><Minus size={14}/></button><input type="number" min="1" value={pages} onChange={e=>setPages(Math.max(1,Number(e.target.value)))}/><button onClick={()=>setPages(pages+10)}><Plus size={14}/></button><span>halaman</span></div></div>
            <div className="total-row"><span>Estimasi total</span><b>{rupiah(total)}</b></div>
            <div className="customer-fields"><label>Nama lengkap<input id="customer-name" value={customer} onChange={e=>setCustomer(e.target.value)} placeholder="Nama Anda"/></label><label>WhatsApp<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="08xx xxxx xxxx"/></label></div>
            <button className="primary wide" onClick={buatPesanan}>Kirim ke antrean <ArrowRight size={16}/></button>
            <small className="secure-note"><ShieldCheck size={13}/> Berkas hanya diakses oleh tim Takaoka.</small>
          </aside>
        </section>
        <QueueBoard orders={filtered} onStatus={updateStatus} portal/>
      </>}

      {page==='pos'&&<>
        <div className="page-heading"><div><p className="eyebrow">RUANG KERJA / 01</p><h1>Kasir & antrean cetak</h1><p>Kelola pesanan, proses pembayaran, dan pantau pekerjaan aktif.</p></div><div className="heading-meta"><b>TAKAOKA · BUKA</b><span>KAMIS, 03 DES 2026&nbsp; / &nbsp;KASIR 01</span></div></div>
        <div className="pos-grid">
          <article className="panel setup-panel">
            <div className="section-heading"><div><p className="eyebrow">01 / SETUP CETAK</p><h2>Konfigurasi pesanan</h2><p>Pilih spesifikasi cetak dan tambahan finishing.</p></div><button className="outline-btn" onClick={()=>setPage('portal')}>Pesanan online</button></div>
            <div className="options-layout">
              <OptionGroup label="Ukuran kertas" options={['A4','F4','A3']} value={paper} onChange={setPaper}/>
              <OptionGroup label="Jenis kertas" options={['HVS 70g','HVS 80g','Art Paper','Stiker']} value="HVS 70g"/>
              <OptionGroup label="Mode warna" options={['H&P','Berwarna','Campuran']} value={color} onChange={setColor}/>
              <OptionGroup label="Sisi cetak" options={['Satu sisi','Dua sisi']} value={sides} onChange={setSides}/>
              <OptionGroup label="Finishing tambahan" options={['Tidak ada','Jilid spiral','Softcover','Laminasi','Scan']} value={finish} onChange={setFinish}/>
            </div>
            <div className="quantity-row"><div><b>Jumlah halaman</b><div className="quantity-control"><button onClick={()=>setPages(Math.max(1,pages-10))}><Minus size={14}/></button><input type="number" value={pages} onChange={e=>setPages(Math.max(1,Number(e.target.value)))}/><button onClick={()=>setPages(pages+10)}><Plus size={14}/></button><span>halaman</span></div></div><div className="tier-pill"><b>DISKON VOLUME AKTIF</b><span>500+ halaman · 15%</span></div></div>
          </article>
          <aside className="panel checkout-panel">
            <div className="section-heading"><div><p className="eyebrow">02 / PEMBAYARAN</p><h2>Harga & pembayaran</h2><p>Rincian harga untuk pesanan aktif.</p></div><span className="checkout-icon"><Banknote size={18}/></span></div>
            <div className="price-table"><div><span>{color} · {pages} × {rupiah(rate)}</span><b>{rupiah(pages*rate)}</b></div>{pages>=500&&<div className="discount"><span>Diskon volume · 15%</span><b>−{rupiah(pages*rate-total)}</b></div>}{finish!=='Tidak ada'&&<div><span>Finishing · {finish}</span><b>{rupiah(finish==='Jilid spiral'?7500:10000)}</b></div>}</div>
            <div className="total-row"><span>Total tagihan</span><b>{rupiah(total)}</b></div>
            <div className="payment-method"><b>Metode pembayaran</b><div>{['Tunai','QRIS','Transfer','Kasbon'].map(x=><button key={x} className={payment===x?'selected':''} onClick={()=>setPayment(x)}>{x}</button>)}</div></div>
            <div className="cash-row"><div><small>Nominal dibayar</small><input type="number" defaultValue={150000}/></div><div><small>Kembalian</small><b>{rupiah(Math.max(0,150000-total))}</b></div></div>
            <label className="cashier-name">Nama pelanggan<input id="customer-name" value={customer} onChange={e=>setCustomer(e.target.value)} placeholder="Nama pelanggan"/></label>
            <button className="primary wide" onClick={()=>{if(!customer.trim()){notify('Isi nama pelanggan terlebih dahulu.');return;}notify(`Pembayaran ${rupiah(total)} · ${payment} berhasil dicatat.`);setCustomer('')}}>Proses pembayaran <ArrowRight size={16}/></button>
          </aside>
          <QueueBoard orders={filtered} onStatus={updateStatus}/><StockCard/>
        </div>
      </>}

      {page==='analytics'&&<>
        <div className="page-heading"><div><p className="eyebrow">IKHTISAR BISNIS / 03</p><h1>Analitik pemilik</h1><p>Pantau omzet, persediaan, dan saldo piutang pelanggan.</p></div><div className="report-actions"><select><option>7 hari terakhir</option><option>Bulan ini</option><option>Tahun ini</option></select><button className="primary" onClick={()=>notify('Laporan siap diunduh setelah data Supabase tersambung.')}><ArrowDownToLine size={15}/> Ekspor laporan</button></div></div>
        <section className="metric-grid">
          <Metric title="Omzet hari ini" value={rupiah(todaySales)} icon={Banknote} accent="green" delta="↑ 12,4%" detail="dibanding hari sebelumnya"/>
          <Metric title="Margin bersih" value="67,8%" icon={Activity} accent="mint" delta="Setelah biaya langsung" detail="Kertas + toner"/>
          <Metric title="Piutang belum lunas" value="Rp2.450.000" icon={FileText} accent="amber" delta="3 akun terbuka" detail="Kasbon pelanggan"/>
          <Metric title="Total halaman cetak" value={orders.reduce((a,o)=>a+o.pages,0).toLocaleString('id-ID')} icon={FileText} accent="blue" delta="↑ 8,1%" detail="dibanding hari sebelumnya"/>
        </section>
        <div class="analytics-grid"><article className="panel chart-panel"><div className="section-heading"><div><p className="eyebrow">01 / PERFORMA</p><h2>Omzet vs. biaya bahan</h2><p>Omzet harian dibandingkan pengeluaran kertas dan toner.</p></div><div className="legend"><span><i/> Omzet</span><span><i/> Bahan habis pakai</span></div></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={dataGrafik} margin={{top:8,right:8,left:-18,bottom:0}}><defs><linearGradient id="revenue" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2864f0" stopOpacity={.15}/><stop offset="100%" stopColor="#2864f0" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#e9edf3" strokeDasharray="4 5" vertical={false}/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fontSize:11,fill:'#67748a'}}/><YAxis axisLine={false} tickLine={false} tick={{fontSize:11,fill:'#67748a'}} tickFormatter={v=>`${v} jt`}/><Tooltip formatter={(v)=>`${v.toFixed(2)} jt`}/><Area type="monotone" dataKey="revenue" name="Omzet" stroke="#2864f0" strokeWidth={3} fill="url(#revenue)"/><Area type="monotone" dataKey="cost" name="Biaya bahan" stroke="#f59b00" strokeWidth={2} fill="transparent"/></AreaChart></ResponsiveContainer></div></article>
        <article className="panel mix-panel"><div className="section-heading"><div><p className="eyebrow">02 / KOMPOSISI PENJUALAN</p><h2>Rincian omzet</h2><p>Kontribusi per kategori · hari ini</p></div></div><div className="mix-bar"><i/><i/><i/><i/></div>{[['Fotokopi H&P','45%','Rp1.566.000','#2864f0'],['Cetak berwarna','25%','Rp870.000','#6790fa'],['Jilid & finishing','18%','Rp626.400','#08b783'],['ATK & alat tulis','12%','Rp417.600','#f59b00']].map(x=><div className="mix-row" key={x[0]}><span><i style={{background:x[3]}}/>{x[0]}</span><small>{x[1]}</small><b>{x[2]}</b></div>)}</article><InventoryTable/><article className="panel receivables-panel"><div className="section-heading"><div><p className="eyebrow">04 / PIUTANG</p><h2>Kasbon pelanggan</h2><p>Saldo tagihan pelanggan yang belum lunas.</p></div><button className="primary" onClick={()=>notify('Fitur pencatatan pembayaran akan tersedia sesuai pengaturan.')}>Catat pembayaran</button></div><div className="table-wrap"><table><thead><tr><th>PELANGGAN</th><th>TIPE AKUN</th><th>SALDO</th><th>STATUS</th></tr></thead><tbody><tr><td>SMA Bina Bangsa</td><td>Sekolah</td><td className="mono">Rp1.250.000</td><td><Status>Jatuh tempo</Status></td></tr><tr><td>Kantor Cipta Karya</td><td>Kantor</td><td className="mono">Rp850.000</td><td><Status>Belum lunas</Status></td></tr><tr><td>Nadia Putri</td><td>Pelanggan rutin</td><td className="mono">Rp350.000</td><td><Status>Belum lunas</Status></td></tr></tbody></table></div></article></div>
      </>}
    </main>
    {toast&&<div className="toast"><Check size={16}/>{toast}</div>}
    {loginOpen&&<Masuk onClose={()=>setLoginOpen(false)} onLogin={setUser}/>}
    <footer><span>© 2026 Takaoka Fotocopy</span><span><span className="online-dot"/> Layanan cetak online tersedia</span></footer>
  </div>;
}

function OptionGroup({label,options,value,onChange}){return <div className="option-group"><b>{label}</b><div>{options.map(x=><button key={x} className={value===x?'selected':''} onClick={()=>onChange?.(x)}>{x}</button>)}</div></div>}

function QueueBoard({orders,onStatus,portal=false}){
  return <section className={`panel queue-panel ${portal?'portal-queue':''}`} id="queue-board">
    <div className="section-heading"><div><p className="eyebrow">03 / STATUS PESANAN</p><h2>{portal?'Antrean cetak langsung':'Antrean cetak aktif'}</h2><p>{portal?'Lihat progres pesanan Anda secara langsung.':'Pantau pekerjaan aktif di meja kasir.'}</p></div><span className="live-pill"><span className="online-dot"/> Aktif di Takaoka</span></div>
    {portal?<div className="queue-cards">{orders.slice(0,8).map(o=><div className="queue-card" key={o.token}><b>{o.token}</b><Status>{o.status==='Siap'?'Siap diambil':o.status==='Dicetak'?'Sedang dicetak':o.status==='Menunggu'?'Menunggu':'Selesai'}</Status></div>)}</div>:<div className="table-wrap"><table><thead><tr><th>TOKEN</th><th>PELANGGAN / DOKUMEN</th><th>HALAMAN</th><th>STATUS</th><th>AKSI</th></tr></thead><tbody>{orders.slice(0,6).map(o=><tr key={o.token}><td className="mono">{o.token}</td><td><b>{o.name}</b><small className="subcell">{o.file}</small></td><td>{o.pages}</td><td><Status>{o.status}</Status></td><td><button className="text-action" onClick={()=>onStatus(o,o.status==='Menunggu'?'Dicetak':o.status==='Dicetak'?'Siap':'Selesai')}>{o.status==='Menunggu'?'Mulai':o.status==='Dicetak'?'Siap diambil':'Selesai'} <ArrowRight size={13}/></button></td></tr>)}</tbody></table>{orders.length===0&&<div className="empty">Belum ada pesanan yang cocok.</div>}</div>}
  </section>
}

function StockCard(){return <article className="panel stock-panel"><div className="section-heading"><div><p className="eyebrow">04 / STOK</p><h2>Persediaan bahan</h2><p>Satu rim kertas = 500 lembar.</p></div><Status>2 stok rendah</Status></div>{[['Kertas A4','18 rim · 9.000 lembar',72],['Kertas F4','3 rim · 1.500 lembar',23],['Toner','2 cartridge',18],['Spiral','64 buah',66]].map((x,i)=><div className="stock-line" key={x[0]}><span>{x[0]}</span><div className="stock-progress"><i className={i===1||i===2?'low':''} style={{width:`${x[2]}%`}}/></div><small>{x[1]}</small>{i===1||i===2?<b>RENDAH</b>:null}</div>)}</article>}

function InventoryTable(){return <article className="panel inventory-panel"><div className="section-heading"><div><p className="eyebrow">03 / PERSEDIAAN</p><h2>Stok bahan cetak</h2><p>Ringkasan persediaan toko.</p></div><Status>2 perlu restok</Status></div><div className="table-wrap"><table><thead><tr><th>BAHAN</th><th>STOK TERSEDIA</th><th>STATUS</th></tr></thead><tbody><tr><td>Kertas HVS A4</td><td className="mono">18 rim · 9.000 lembar</td><td><Status>Tersedia</Status></td></tr><tr><td>Kertas HVS F4</td><td className="mono">3 rim · 1.500 lembar</td><td><Status>Restok</Status></td></tr><tr><td>Toner printer</td><td className="mono">2 cartridge</td><td><Status>Restok</Status></td></tr><tr><td>Jilid spiral</td><td className="mono">64 buah</td><td><Status>Tersedia</Status></td></tr></tbody></table></div></article>}

function Metric({title,value,icon:Icon,accent,delta,detail}){return <article className="panel metric-card"><div className="metric-top"><span>{title}</span><span className={`metric-icon ${accent}`}><Icon size={17}/></span></div><b className="metric-value">{value}</b><div className="metric-bottom"><span className={`metric-delta ${accent}`}>{delta}</span><small>{detail}</small></div></article>}

export default App;
