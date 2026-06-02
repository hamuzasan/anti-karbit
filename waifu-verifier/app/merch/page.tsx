// Lokasi: app/merch/page.tsx
"use client";
import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';

type Merch = { id: string; name: string; series: string; image_url: string; price: string; tokopedia_url: string; shopee_url: string; tiktok_url: string; is_available: boolean; };
type Banner = { id: string; image_url: string; title: string; subtitle: string; theme_color: string; };

const IconTokopedia = () => <span className="font-black text-[10px] tracking-widest">TOKOPEDIA</span>;
const IconShopee = () => <span className="font-black text-[10px] tracking-widest">SHOPEE</span>;
const IconTikTok = () => <span className="font-black text-[10px] tracking-widest">TIKTOK</span>;

export default function MerchPage() {
  const [merchList, setMerchList] = useState<Merch[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [loading, setLoading] = useState(true);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('Semua');

  useEffect(() => {
    const fetchData = async () => {
      const { data: merchData } = await supabase.from('merch').select('*').order('created_at', { ascending: false });
      if (merchData) setMerchList(merchData);
      
      const { data: bannerData } = await supabase.from('merch_banners').select('*').eq('is_active', true).order('created_at', { ascending: false });
      if (bannerData) setBanners(bannerData);

      setLoading(false);
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % banners.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [banners.length]);

  const seriesList = useMemo(() => {
    const allSeries = merchList.map(m => m.series);
    return ['Semua', ...Array.from(new Set(allSeries))];
  }, [merchList]);

  const filteredMerch = merchList.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || item.series.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedFilter === 'Semua' || item.series === selectedFilter;
    return matchesSearch && matchesCategory;
  });

  const MAIN_TOKO_LINK = "https://tokopedia.com/yunastore"; 

  return (
    <main className="min-h-screen bg-neutral-950 font-mono selection:bg-pink-500/30 text-white pb-32">
      <div className="max-w-7xl mx-auto p-4 md:p-8 pt-12 md:pt-20">
        
        <Link href="/" className="text-[10px] text-pink-500 hover:text-white uppercase tracking-[0.3em] transition-colors mb-8 inline-block">
          &larr; KEMBALI KE MARKAS
        </Link>

        {/* --- HERO SECTION --- */}
        <div className="flex flex-col lg:flex-row gap-6 mb-20 items-stretch">
          
          {/* SISI KIRI: CAROUSEL FOTO */}
          {/* FIX: Menggunakan fixed height responsif (400px -> 500px -> 550px) agar gambar tidak pernah hilang */}
          <div className="w-full lg:w-[65%] relative bg-black border border-white/10 rounded-3xl overflow-hidden shadow-2xl h-[400px] md:h-[500px] lg:h-[550px] group shrink-0">
            {banners.length > 0 ? (
              banners.map((banner, index) => {
                const isActive = index === currentSlide;
                const hexColor = banner.theme_color || '#ec4899'; 

                return (
                  <div key={banner.id} className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${isActive ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}>
                    
                    <img src={banner.image_url} alt={banner.title || 'Showcase'} className={`w-full h-full object-cover transition-transform duration-[4000ms] ${isActive ? 'scale-105' : 'scale-100'}`} />
                    
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent opacity-90"></div>
                    
                    <div className="absolute top-6 left-6 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[9px] font-black tracking-[0.2em]" style={{ color: hexColor, borderColor: `${hexColor}40` }}>
                      <span className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: hexColor }}></span>
                      REAL PIC SHOWCASE
                    </div>

                    <div className="absolute bottom-12 left-6 right-6 md:left-10 md:right-10 transform transition-all duration-1000 delay-300 translate-y-0 opacity-100">
                       <p className="text-[10px] md:text-xs font-bold tracking-[0.3em] uppercase mb-1 md:mb-2 text-neutral-400 drop-shadow-md">
                         {banner.subtitle || 'Custom Design'}
                       </p>
                       <h2 className="text-3xl md:text-5xl lg:text-6xl font-black uppercase italic tracking-tighter drop-shadow-[0_5px_15px_rgba(0,0,0,0.8)] leading-none" style={{ color: hexColor }}>
                         {banner.title || 'LAMPU AKRILIK'}
                       </h2>
                    </div>
                  </div>
                );
              })
            ) : (
               <div className="w-full h-full flex items-center justify-center text-neutral-600 bg-neutral-900">Belum ada foto display.</div>
            )}
            
            {banners.length > 1 && (
              <div className="absolute bottom-5 left-0 w-full flex justify-center gap-2 z-20">
                {banners.map((banner, i) => (
                  <button key={i} onClick={() => setCurrentSlide(i)} className={`h-1.5 rounded-full transition-all duration-500 ${i === currentSlide ? 'w-8' : 'w-2.5 opacity-50 hover:opacity-100'}`} style={{ backgroundColor: i === currentSlide ? (banner.theme_color || '#ec4899') : '#ffffff' }}></button>
                ))}
              </div>
            )}
          </div>

          {/* SISI KANAN: SPEK & TOMBOL CUSTOM */}
          <div className="w-full lg:w-[35%] flex flex-col gap-4 lg:h-[550px]">
             <div className="bg-gradient-to-br from-neutral-900 to-black border border-white/10 rounded-3xl p-8 flex-grow flex flex-col justify-center relative overflow-hidden group">
                <div className="absolute -top-20 -right-20 w-56 h-56 blur-[60px] rounded-full transition-colors duration-1000 opacity-20 group-hover:opacity-40" style={{ backgroundColor: banners[currentSlide]?.theme_color || '#ec4899' }}></div>
                
                <h1 className="text-3xl lg:text-4xl font-black tracking-tighter uppercase italic text-white mb-2 leading-[1.1]">
                  LAMPU AKRILIK <br/><span style={{ color: banners[currentSlide]?.theme_color || '#ec4899' }} className="transition-colors duration-1000">CUSTOM</span>
                </h1>
                <p className="text-[10px] text-neutral-400 tracking-widest uppercase mb-6 font-bold">16 Warna LED • Free Remote</p>
                
                <ul className="space-y-3 text-xs text-neutral-300 mb-8 border-l-2 pl-4 transition-colors duration-1000" style={{ borderColor: `${banners[currentSlide]?.theme_color || '#ec4899'}50` }}>
                  <li>✨ Material Akrilik Premium 3mm</li>
                  <li>✨ Grafir Presisi Anti-Pudar</li>
                  <li>✨ Bebas Request Karakter / Foto Asli</li>
                </ul>

                <div className="mt-auto pt-4 border-t border-white/10">
                  <p className="text-[9px] text-neutral-500 tracking-widest uppercase mb-1">Harga Mulai Dari</p>
                  <p className="text-2xl font-black text-white">Rp 55.000</p>
                </div>
             </div>
             
             <a href={MAIN_TOKO_LINK} target="_blank" rel="noreferrer" className="w-full py-5 text-white rounded-3xl text-xs font-black tracking-widest uppercase transition-all duration-1000 text-center flex items-center justify-center gap-3 hover:scale-[1.02] shadow-xl shrink-0" style={{ backgroundColor: banners[currentSlide]?.theme_color || '#ec4899', boxShadow: `0 0 20px ${banners[currentSlide]?.theme_color || '#ec4899'}40` }}>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>
                PESAN GAMBAR CUSTOM
             </a>
          </div>
        </div>

        {/* --- SECTION GALERI VARIASI --- */}
        <div className="text-center mb-10 mt-10">
           <h2 className="text-3xl font-black text-white tracking-widest uppercase mb-2">GALERI REFERENSI</h2>
           <p className="text-neutral-500 text-xs tracking-wider">Desain yang pernah dibuat. Kamu juga bisa request variasi ini.</p>
        </div>

        {/* SEARCH & FILTER */}
        <div className="relative group mb-8 w-full max-w-2xl mx-auto">
          <div className="relative bg-neutral-900 border border-white/10 rounded-2xl flex items-center p-2 focus-within:border-pink-500/50 transition-all shadow-xl">
             <div className="pl-4 text-neutral-500">🔍</div>
             <input 
                type="text" 
                placeholder="Cari Karakter atau Anime (Cnth: Raiden, Genshin)..." 
                className="w-full bg-transparent border-none outline-none text-white placeholder:text-neutral-600 font-bold text-xs tracking-wider p-4"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
             />
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2 mb-12">
          {seriesList.map((series) => (
            <button
              key={series}
              onClick={() => setSelectedFilter(series)}
              className={`px-4 py-2.5 rounded-xl text-[9px] font-bold tracking-widest uppercase transition-all border ${
                selectedFilter === series 
                  ? 'bg-pink-600 text-white border-pink-500 shadow-[0_0_15px_rgba(236,72,153,0.4)] scale-105' 
                  : 'bg-neutral-900 text-neutral-500 border-white/5 hover:border-white/20 hover:text-white'
              }`}
            >
              {series}
            </button>
          ))}
        </div>

        {/* MERCH GRID */}
        {loading ? (
          <div className="flex justify-center py-20"><div className="w-10 h-10 border-4 border-pink-500 border-t-transparent rounded-full animate-spin"></div></div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {filteredMerch.map((item) => (
              <div key={item.id} className="bg-neutral-900 border border-white/5 rounded-[24px] overflow-hidden hover:border-pink-500/50 transition-all group flex flex-col h-full shadow-lg">
                <div className="relative h-48 md:h-64 overflow-hidden bg-black flex items-center justify-center p-4">
                  <div className="absolute bottom-0 w-32 h-16 bg-pink-500/30 blur-[30px] rounded-full group-hover:bg-purple-500/50 transition-colors duration-500"></div>
                  <img src={item.image_url} alt={item.name} className="relative z-10 max-w-full max-h-full object-contain drop-shadow-[0_0_10px_rgba(255,255,255,0.2)] group-hover:scale-110 transition-transform duration-700" />
                  {!item.is_available && (
                    <div className="absolute inset-0 bg-black/70 flex items-center justify-center backdrop-blur-sm z-20">
                      <span className="bg-red-600 text-white px-3 py-1 text-[10px] font-black tracking-widest uppercase rounded-md rotate-[-10deg]">SOLD OUT</span>
                    </div>
                  )}
                </div>
                <div className="p-4 flex flex-col flex-grow bg-gradient-to-t from-black to-neutral-900">
                  <span className="text-[9px] font-bold text-pink-500 tracking-widest uppercase mb-1 truncate">{item.series}</span>
                  <h3 className="text-sm md:text-base font-black text-white leading-tight mb-3 line-clamp-2">{item.name}</h3>
                  <div className="mt-auto flex flex-col gap-2 pt-3 border-t border-white/5">
                    <p className="text-[10px] text-neutral-500 tracking-widest uppercase mb-1 text-center">Tersedia di</p>
                    <div className="flex gap-2">
                      {item.tokopedia_url && (
                        <a href={item.tokopedia_url} target="_blank" rel="noreferrer" className="flex-1 py-2.5 bg-[#00AA5B]/10 hover:bg-[#00AA5B] text-[#00AA5B] hover:text-white border border-[#00AA5B]/30 rounded-lg flex items-center justify-center transition-all"><IconTokopedia /></a>
                      )}
                      {item.shopee_url && (
                        <a href={item.shopee_url} target="_blank" rel="noreferrer" className="flex-1 py-2.5 bg-[#EE4D2D]/10 hover:bg-[#EE4D2D] text-[#EE4D2D] hover:text-white border border-[#EE4D2D]/30 rounded-lg flex items-center justify-center transition-all"><IconShopee /></a>
                      )}
                      {item.tiktok_url && (
                        <a href={item.tiktok_url} target="_blank" rel="noreferrer" className="flex-1 py-2.5 bg-white/5 hover:bg-white text-neutral-300 hover:text-black border border-white/20 rounded-lg flex items-center justify-center transition-all"><IconTikTok /></a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {filteredMerch.length === 0 && (
              <div className="col-span-full text-center py-24 border border-dashed border-white/10 rounded-[40px] bg-neutral-900/20 backdrop-blur-sm mx-4">
                 <p className="text-neutral-500 font-bold uppercase tracking-widest text-xs">Belum ada sampel untuk pencarian ini.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}