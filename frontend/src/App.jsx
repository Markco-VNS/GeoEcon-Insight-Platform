import { useEffect, useMemo, useRef, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowUpRight, BarChart3, CheckCircle2, ChevronDown, Download, FileUp, Menu, MoveUpRight, SlidersHorizontal, TrendingDown, Wallet, X } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import ChoroplethMap from './components/ChoroplethMap';
import EconomicChat from './components/EconomicChat';
import { analyzeDataset, fetchHealth } from './services/api';
import { formatRupiah, formatPercent, getQuadrantMeta } from './utils/formatters';

const moneyAxis = n => `${(Number(n||0)/1e6).toFixed(1)} jt`;
const rupiahCompact = n => `Rp ${(Number(n||0)/1e6).toFixed(2)} jt`;
export default function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [backendStatus, setBackendStatus] = useState('checking');
  const [summary, setSummary] = useState(null);
  const [provinces, setProvinces] = useState([]);
  const [quadrants, setQuadrants] = useState([]);
  const [geojsonData, setGeojsonData] = useState(null);
  const [datasetYear, setDatasetYear] = useState(null);
  const [previousYear, setPreviousYear] = useState(null);
  const [hasPreviousYear, setHasPreviousYear] = useState(false);
  const [uploadYear, setUploadYear] = useState('');
  const [selectedId, setSelectedId] = useState('ID-PP');
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState('pengeluaran_total');
  const [filterQ, setFilterQ] = useState('all');
  const [discount, setDiscount] = useState(0);
  const [stimulus, setStimulus] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState('');
  const [initialized, setInitialized] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadMessage, setUploadMessage] = useState('');
  const [uploading, setUploading] = useState(false);
  const expenditureInput = useRef(null);
  const shareInput = useRef(null);
  const previousExpenditureInput = useRef(null);
  const uploadYearLabel = uploadYear || 'yang dipilih';
  const previousUploadYearLabel = uploadYear ? Number(uploadYear) - 1 : 'sebelumnya';
  const applyDataset = data => {
    setSummary(data.summary);
    setProvinces(data.provinces);
    setQuadrants(data.quadrants);
    setGeojsonData(data.geojson);
    setDatasetYear(data.year);
    setPreviousYear(data.previous_year);
    setHasPreviousYear(Boolean(data.has_previous_year));
    setSelectedId(current => data.provinces.some(p => p.provinsi_id === current) ? current : data.provinces[0]?.provinsi_id);
  };
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const health = await fetchHealth();
        if (!alive) return;
        setBackendStatus(health.status === 'healthy' ? 'healthy' : 'error');
        if (alive) setInitialized(true);
      } catch (e) {
        if (alive) { setError(e.message || 'Tidak dapat terhubung ke backend. Pastikan server berjalan.'); setBackendStatus('error'); setInitialized(true); }
      }
    })();
    return () => { alive = false; };
  }, []);
  const handleDatasetUpload = async event => {
    event.preventDefault();
    if (!Number.isInteger(Number(uploadYear)) || Number(uploadYear) < 2000 || Number(uploadYear) > 2100) {
      setUploadError('Masukkan tahun analisis yang valid (2000–2100).');
      return;
    }
    const expenditure = expenditureInput.current?.files?.[0];
    const share = shareInput.current?.files?.[0];
    const previousExpenditure = previousExpenditureInput.current?.files?.[0];
    if (!expenditure || !share) {
      setUploadError('Pilih kedua file CSV: rata-rata pengeluaran dan persentase pengeluaran.');
      setUploadMessage('');
      return;
    }
    setUploading(true); setUploadError(''); setUploadMessage('');
    try {
      const dashboard = await analyzeDataset(uploadYear, expenditure, share, previousExpenditure);
      applyDataset(dashboard);
      setUploadMessage(dashboard.has_previous_year
        ? `Dataset ${dashboard.year} berhasil dianalisis dan dibandingkan dengan ${dashboard.previous_year}. Refresh halaman akan mengosongkan hasil.`
        : `Dataset ${dashboard.year} berhasil dianalisis tanpa perbandingan tahunan. Refresh halaman akan mengosongkan hasil.`);
      if (expenditureInput.current) expenditureInput.current.value = '';
      if (shareInput.current) shareInput.current.value = '';
      if (previousExpenditureInput.current) previousExpenditureInput.current.value = '';
    } catch (e) {
      setUploadError(e.message || 'Dataset gagal diproses. Periksa format dan isi kedua CSV.');
    } finally {
      setUploading(false);
    }
  };
  const selected = provinces.find(p => p.provinsi_id === selectedId) || provinces[0];
  const visible = useMemo(() => provinces.filter(p => p.provinsi.toLowerCase().includes(search.toLowerCase()) && (filterQ === 'all' || p.kuadran === filterQ)).sort((a,b) => sortKey === 'provinsi' ? a.provinsi.localeCompare(b.provinsi) : b[sortKey]-a[sortKey]), [provinces,search,sortKey,filterQ]);
  const annual = summary ? [
    ...(hasPreviousYear ? [
    {year:String(previousYear), total:summary.nasional_periode_lalu?.pengeluaran_total || 0, food:summary.nasional_periode_lalu?.pengeluaran_makanan || 0, nonfood:summary.nasional_periode_lalu?.pengeluaran_non_makanan || 0},
    ] : []),
    {year:String(datasetYear), total:summary.nasional_susenas?.pengeluaran_total, food:summary.nasional_susenas?.pengeluaran_makanan, nonfood:summary.nasional_susenas?.pengeluaran_non_makanan}
  ] : [];
  const changeTotal = summary?.perubahan_nasional_total_persen;
  const simulatedFood = selected ? selected.pengeluaran_makanan*(1-discount/100) : 0;
  const simulatedTotal = selected ? (simulatedFood+selected.pengeluaran_non_makanan)*(1+stimulus/100) : 0;
  const simulatedShare = simulatedTotal ? simulatedFood*(1+stimulus/100)/simulatedTotal*100 : 0;
  const sections = [{id:'overview',label:'Ikhtisar'},{id:'upload',label:'Tambah data'},{id:'map',label:'Peta'},{id:'trend',label:'Perubahan'},{id:'simulator',label:'Simulasi'},{id:'table',label:'Data'}];
  const go = id => { setActiveTab(id); setMenuOpen(false); document.getElementById(id)?.scrollIntoView({behavior:'smooth',block:'start'}); };
  const exportCsv = () => {
    const cols=['provinsi','pulau','pengeluaran_total','pengeluaran_makanan','pengeluaran_non_makanan','persen_makanan','persen_non_makanan','pertumbuhan_total_persen','kuadran'];
    const rows=[cols.join(','),...visible.map(p=>cols.map(k=>`"${String(p[k] ?? '').replaceAll('"','""')}"`).join(','))];
    const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.join('\n')],{type:'text/csv;charset=utf-8'})); a.download=`analisis-pengeluaran-provinsi-${datasetYear}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };
  if (!summary || !provinces.length) {
    if (!initialized) return <main className="loading-shell"><img src="/logo.png" alt="Logo GeoEcon"/><span>Menyiapkan halaman input…</span></main>;
    return <main className="empty-dashboard"><div className="empty-dashboard-brand"><img src="/logo.png" alt="Logo GeoEcon"/><span>GEOECON INSIGHT<small>SISTEM INTELIJEN EKONOMI</small></span></div><section className="empty-upload"><span className="eyebrow">ANALISIS PENGELUARAN ANTARPROVINSI</span><h1>Mulai dari data Anda.</h1><p>Dashboard masih kosong. Unggah dua CSV untuk tahun analisis. CSV pengeluaran tahun sebelumnya opsional; tanpa file itu, hasil tetap dihitung tanpa perbandingan.</p><form className="upload-panel" onSubmit={handleDatasetUpload}><label className="year-input"><span>Tahun analisis</span><input type="number" min="2000" max="2100" required value={uploadYear} onChange={e=>setUploadYear(e.target.value)}/></label><label className="upload-file"><span><b>Rata-rata pengeluaran tahun {uploadYearLabel}</b><small>CSV berisi makanan, bukan makanan, dan jumlah</small></span><input ref={expenditureInput} type="file" accept=".csv,text/csv"/></label><label className="upload-file"><span><b>Persentase pengeluaran tahun {uploadYearLabel}</b><small>CSV berisi persentase makanan dan bukan makanan</small></span><input ref={shareInput} type="file" accept=".csv,text/csv"/></label><label className="upload-file"><span><b>Rata-rata pengeluaran tahun {previousUploadYearLabel} <i>(opsional)</i></b><small>Tambahkan untuk menghitung perubahan dari tahun sebelumnya</small></span><input ref={previousExpenditureInput} type="file" accept=".csv,text/csv"/></label><div className="upload-actions"><button className="export-button" type="submit" disabled={uploading}><FileUp size={16}/>{uploading?'Mengolah CSV…':`Analisis ${uploadYear || 'data'}`}</button><small>Pilih 2 file untuk analisis satu tahun, atau 3 file untuk membandingkan dua tahun.</small></div>{uploadError&&<p className="upload-error" role="alert">{uploadError}</p>}{uploadMessage&&<p className="upload-success" role="status"><CheckCircle2 size={15}/>{uploadMessage}</p>}</form>{error&&<p className="empty-api-error">Backend belum terhubung: {error}. Pastikan server berjalan, lalu muat ulang halaman.</p>}</section><div className="empty-dashboard-foot">PETA DAN INDIKATOR AKAN MUNCUL SETELAH DATA DIANALISIS</div></main>;
  }
  return <div className="app-shell">
    <header className="topbar"><a className="brand" href="#overview" onClick={e=>{e.preventDefault();go('overview')}}><img src="/logo.png" alt="Logo GeoEcon"/><span><b>GeoEcon</b><small>INTELIJEN EKONOMI</small></span></a>
      <nav className="desktop-nav">{sections.map(s=><button key={s.id} className={activeTab===s.id?'active':''} onClick={()=>go(s.id)}>{s.label}</button>)}</nav>
      <div className="topbar-right"><span className={`data-status ${backendStatus}`}><i/>{backendStatus==='healthy'?'CSV TERHUBUNG':'MENUNGGU API'}</span><button className="menu-toggle" onClick={()=>setMenuOpen(!menuOpen)}>{menuOpen?<X/>:<Menu/>}</button></div>
      {menuOpen && <nav className="mobile-nav">{sections.map(s=><button key={s.id} onClick={()=>go(s.id)}>{s.label}</button>)}</nav>}
    </header>
    <main className="dashboard">
      <section className="hero" id="overview"><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line"/> ANALISIS KONSUMSI ANTARPROVINSI <span className="year-tag">{hasPreviousYear ? `${previousYear} — ${datasetYear}` : datasetYear}</span></div><h1>Membaca ekonomi<br/><em>dari pola konsumsi.</em></h1><p>Intelijen pengeluaran penduduk untuk memahami disparitas wilayah, perubahan komposisi belanja, dan sinyal kerentanan pangan di 38 provinsi Indonesia.</p><div className="hero-meta"><span><i/> Dataset CSV Susenas</span><span>38 provinsi · Per kapita / bulan</span></div></div>
        <div className="hero-visual"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="hero-core"><img src="/logo.png" alt="GeoEcon"/></div><span className="orbit-label label-a">PANGAN <b>{formatPercent(summary.nasional_susenas?.persen_makanan)}</b></span><span className="orbit-label label-b">TOTAL NASIONAL <b>{rupiahCompact(summary.nasional_susenas?.pengeluaran_total)}</b></span><span className="orbit-label label-c">PROVINSI <b>38</b></span></div>
      </section>
      <section className="section-block upload-section" id="upload"><div className="section-title"><div><span className="eyebrow">DATASET · INPUT CSV</span><h2>Tambah data konsumsi</h2><p>Unggah dua CSV tahun analisis. CSV pengeluaran tahun sebelumnya opsional untuk perbandingan.</p></div><span className="assumption-tag">CSV · MAKS. 2 MB / FILE</span></div><form className="upload-panel" onSubmit={handleDatasetUpload}><label className="year-input"><span>Tahun analisis</span><input type="number" min="2000" max="2100" required value={uploadYear} onChange={e=>setUploadYear(e.target.value)}/></label><label className="upload-file"><span><b>Rata-rata pengeluaran tahun {uploadYearLabel}</b><small>CSV berisi makanan, bukan makanan, dan jumlah</small></span><input ref={expenditureInput} type="file" accept=".csv,text/csv"/></label><label className="upload-file"><span><b>Persentase pengeluaran tahun {uploadYearLabel}</b><small>CSV berisi persentase makanan dan bukan makanan</small></span><input ref={shareInput} type="file" accept=".csv,text/csv"/></label><label className="upload-file"><span><b>Rata-rata pengeluaran tahun {previousUploadYearLabel} <i>(opsional)</i></b><small>CSV ini digunakan untuk menghitung perubahan dari tahun sebelumnya</small></span><input ref={previousExpenditureInput} type="file" accept=".csv,text/csv"/></label><div className="upload-actions"><button className="export-button" type="submit" disabled={uploading}><FileUp size={16}/>{uploading?'Mengolah CSV…':`Analisis ${uploadYear || 'data'}`}</button><small>Gunakan 2 file untuk analisis satu tahun, atau 3 file untuk membandingkan dua tahun.</small></div>{uploadError&&<p className="upload-error" role="alert">{uploadError}</p>}{uploadMessage&&<p className="upload-success" role="status"><CheckCircle2 size={15}/>{uploadMessage}</p>}</form></section>
      <section className="kpi-grid" aria-label="Indikator utama"><article className="kpi-card"><div className="kpi-top"><span>TOTAL NASIONAL {datasetYear}</span><Wallet/></div><strong>{rupiahCompact(summary.nasional_susenas?.pengeluaran_total)}</strong><p>rata-rata per kapita per bulan</p><div className="kpi-foot"><span>{hasPreviousYear?`Perubahan dari ${previousYear}`:'Perbandingan tahunan'}</span><b className={hasPreviousYear?(changeTotal>=0?'positive':'negative'):''}>{hasPreviousYear?`${changeTotal>=0?'+':''}${changeTotal}%`:'—'}</b></div></article>
        <article className="kpi-card"><div className="kpi-top"><span>MEDIAN ANTARPROVINSI</span><BarChart3/></div><strong>{rupiahCompact(summary.median_pengeluaran_total)}</strong><p>titik tengah pengeluaran 38 provinsi</p><div className="kpi-foot"><span>Rentang data</span><b>{summary.total_provinsi} wilayah</b></div></article>
        <article className="kpi-card"><div className="kpi-top"><span>PORSI MAKANAN NASIONAL</span><TrendingDown/></div><strong>{formatPercent(summary.nasional_susenas?.persen_makanan)}</strong><p>dari seluruh pengeluaran konsumsi</p><div className="kpi-foot"><span>Median provinsi</span><b>{formatPercent(summary.median_proporsi_pangan)}</b></div></article>
        <article className="kpi-card"><div className="kpi-top"><span>RENTANG WILAYAH</span><MoveUpRight/></div><strong>{summary.disparitas_rasio}×</strong><p>perbandingan tertinggi dan terendah</p><div className="kpi-foot"><span>Selisih nominal</span><b>{formatRupiah(summary.disparitas_selisih_rp)}</b></div></article></section>
      <section className="feature-map" id="map"><ChoroplethMap geojsonData={geojsonData} provinces={provinces} selectedProvince={selected} currentYear={datasetYear} previousYear={previousYear} hasPreviousYear={hasPreviousYear} onSelectProvince={setSelectedId}/></section>
      <section className="section-block" id="trend"><div className="section-title"><div><span className="eyebrow">03 / PERUBAHAN TAHUNAN</span><h2>Ke mana belanja bergerak?</h2><p>{hasPreviousYear?`Perbandingan nominal ${previousYear} dan ${datasetYear}. Pertumbuhan ini belum dikoreksi inflasi.`:`Data hanya tersedia untuk ${datasetYear}; unggah file tahun sebelumnya untuk menampilkan perbandingan.`}</p></div>{hasPreviousYear&&<span className="trend-callout"><ArrowUpRight/>{changeTotal>=0?'+':''}{changeTotal}%<small>total nasional</small></span>}</div><div className="trend-grid"><div className="chart-panel"><div className="chart-label"><span>RATA-RATA NASIONAL</span><b>Rupiah per kapita / bulan</b></div><div className="chart-area"><ResponsiveContainer width="100%" height="100%"><AreaChart data={annual} margin={{top:16,right:18,left:2,bottom:0}}><defs><linearGradient id="areaTotal" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#dd916b" stopOpacity={.32}/><stop offset="100%" stopColor="#dd916b" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#e8e4da" vertical={false}/><XAxis dataKey="year" tickLine={false} axisLine={false}/><YAxis tickFormatter={moneyAxis} tickLine={false} axisLine={false} width={62}/><Tooltip formatter={v=>formatRupiah(v)}/><Area type="monotone" dataKey="total" name="Total" stroke="#bd6849" strokeWidth={3} fill="url(#areaTotal)"/><Area type="monotone" dataKey="food" name="Makanan" stroke="#ca9c4c" strokeWidth={2} fill="transparent"/><Area type="monotone" dataKey="nonfood" name="Bukan makanan" stroke="#638e79" strokeWidth={2} fill="transparent"/></AreaChart></ResponsiveContainer></div><div className="chart-legend"><span><i className="cl-total"/>Total</span><span><i className="cl-food"/>Makanan</span><span><i className="cl-nonfood"/>Bukan makanan</span></div></div>
        {hasPreviousYear&&<div className="change-cards"><article><span>PERUBAHAN TOTAL</span><strong className="change-positive">{changeTotal>=0?'+':''}{summary.perubahan_nasional_total_persen}%</strong><p>Nilai pengeluaran gabungan</p></article><article><span>PERUBAHAN PANGAN</span><strong>{summary.perubahan_nasional_pangan_persen}%</strong><p>Pengeluaran makanan nominal</p></article><article><span>PERUBAHAN NON-PANGAN</span><strong>{summary.perubahan_nasional_non_pangan_persen}%</strong><p>Pengeluaran bukan makanan nominal</p></article><article className="share-change"><span>ARAH KOMPOSISI</span><strong>{summary.perubahan_nasional_porsi_pangan_pp>0?'+':''}{summary.perubahan_nasional_porsi_pangan_pp} <small>pp</small></strong><p>Perubahan porsi makanan dibanding {previousYear}</p></article></div>}</div></section>
      <section className="section-block" id="simulator"><div className="section-title"><div><span className="eyebrow">04 / EKSPLORASI SKENARIO</span><h2>Simulasi perubahan komposisi</h2><p>Ubah asumsi nominal untuk melihat hasil aritmetis pada satu provinsi.</p></div><span className="assumption-tag">SKENARIO, BUKAN PREDIKSI</span></div><div className="simulator-panel"><div className="sim-controls"><label className="field-label">Pilih provinsi<select value={selected?.provinsi_id||''} onChange={e=>setSelectedId(e.target.value)}>{provinces.map(p=><option key={p.provinsi_id} value={p.provinsi_id}>{p.provinsi}</option>)}</select></label><label className="range-label"><span>Pengurangan biaya makanan <b>{discount}%</b></span><input type="range" min="0" max="30" value={discount} onChange={e=>setDiscount(Number(e.target.value))}/><small>Pengurangan asumsi pada pengeluaran makanan</small></label><label className="range-label"><span>Stimulus pengeluaran <b>{stimulus}%</b></span><input type="range" min="0" max="30" value={stimulus} onChange={e=>setStimulus(Number(e.target.value))}/><small>Kenaikan asumsi pada total setelah perubahan makanan</small></label></div><div className="sim-result"><span>HASIL SKENARIO · {selected?.provinsi}</span><strong>{formatRupiah(simulatedTotal)}</strong><p>Perkiraan aritmetis total per kapita / bulan</p><div className="sim-bars"><div><span>Makanan</span><b>{formatRupiah(simulatedFood*(1+stimulus/100))}</b><i><em style={{width:`${simulatedShare}%`}}/></i></div><div><span>Bukan makanan</span><b>{formatRupiah((selected?.pengeluaran_non_makanan||0)*(1+stimulus/100))}</b></div></div><div className="sim-foot">Porsi makanan skenario <b>{formatPercent(simulatedShare)}</b></div><small>Simulasi ini menerapkan persentase perubahan secara langsung pada angka CSV; tidak memperkirakan dampak kebijakan yang terukur.</small></div></div></section>
      <section className="section-block" id="table"><div className="section-title"><div><span className="eyebrow">05 / EKSPLORASI DATA</span><h2>Perbandingan provinsi</h2><p>Urutkan dan saring indikator, lalu unduh tampilan sebagai CSV.</p></div><button className="export-button" onClick={exportCsv}><Download size={16}/> Unduh CSV</button></div><div className="table-panel"><div className="table-controls"><label className="search-control"><span>⌕</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cari provinsi…"/></label><label className="filter-control"><SlidersHorizontal size={15}/><select value={filterQ} onChange={e=>setFilterQ(e.target.value)}><option value="all">Semua kelompok</option>{quadrants.map(q=><option key={q.kuadran} value={q.kuadran}>Q{q.kuadran} · {q.nama}</option>)}</select></label><label className="filter-control"><ChevronDown size={15}/><select value={sortKey} onChange={e=>setSortKey(e.target.value)}><option value="pengeluaran_total">Urut pengeluaran</option><option value="persen_makanan">Urut porsi makanan</option>{hasPreviousYear&&<option value="pertumbuhan_total_persen">Urut perubahan tahunan</option>}<option value="provinsi">Urut nama</option></select></label><span className="result-count">{visible.length} wilayah</span></div><div className="table-scroll"><table><thead><tr><th>PROVINSI</th><th>PULAU</th><th>TOTAL {datasetYear}</th><th>PANGAN</th><th>NON-PANGAN</th>{hasPreviousYear&&<th>PERUBAHAN {previousYear}–{datasetYear}</th>}<th>KELOMPOK</th></tr></thead><tbody>{visible.map(p=><tr key={p.provinsi_id} onClick={()=>setSelectedId(p.provinsi_id)} className={selectedId===p.provinsi_id?'row-selected':''}><td><b>{p.provinsi}</b><small>Ranking #{p.rank_total}</small></td><td>{p.pulau}</td><td className="money-cell">{formatRupiah(p.pengeluaran_total)}</td><td><span className="share-cell">{formatPercent(p.persen_makanan)}</span></td><td>{formatRupiah(p.pengeluaran_non_makanan)}</td>{hasPreviousYear&&<td className={p.pertumbuhan_total_persen>=0?'positive':'negative'}>{p.pertumbuhan_total_persen>=0?'+':''}{p.pertumbuhan_total_persen}%</td>}<td><span className="quadrant-pill" style={{'--q-color':getQuadrantMeta(p.kuadran).color}}>Q{p.kuadran} · {p.kategori_wilayah}</span></td></tr>)}</tbody></table>{!visible.length&&<div className="empty-state">Tidak ada provinsi yang cocok dengan pencarian ini.</div>}</div></div></section>
      <footer className="footer"><a className="brand" href="#overview"><img src="/logo.png" alt="GeoEcon"/><span><b>GeoEcon</b><small>INTELIJEN EKONOMI</small></span></a><p>Data pengeluaran nominal Susenas/BPS {hasPreviousYear?`${previousYear}–${datasetYear}`:datasetYear} · 38 provinsi<br/>{hasPreviousYear?'Perbandingan tahunan belum disesuaikan dengan inflasi.':'Analisis satu tahun; belum ada data pembanding.'}</p><span className="footer-mark">GE / {datasetYear}</span></footer>
    </main>
    <EconomicChat year={datasetYear} previousYear={previousYear} hasPreviousYear={hasPreviousYear} summary={summary} provinces={provinces}/>
  </div>;
}
