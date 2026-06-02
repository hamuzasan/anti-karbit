// Lokasi: app/admin/merch/page.tsx
"use client";
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';

const PRESET_PRICES = ["Rp 55.000", "Rp 65.000 (Ukuran Besar)"];

export default function AdminMerch() {
  const [activeTab, setActiveTab] = useState<'PRODUK' | 'BANNER'>('PRODUK');
  
  const [merch, setMerch] = useState<any[]>([]);
  const [banners, setBanners] = useState<any[]>([]);
  const [waifus, setWaifus] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false); 
  
  // Form Merch State
  const [formId, setFormId] = useState('');
  const [priceMode, setPriceMode] = useState<'preset' | 'custom'>('preset');
  const [form, setForm] = useState({ name: '', series: '', image_url: '', price: '', tokopedia_url: '', shopee_url: '', tiktok_url: '', is_available: true });

  // Form Banner State (DITAMBAH: title, subtitle, theme_color)
  const [bannerFormId, setBannerFormId] = useState('');
  const [bannerForm, setBannerForm] = useState({ image_url: '', title: '', subtitle: '', theme_color: '#ec4899', is_active: true });

  const fetchData = async () => {
    setLoading(true);
    const { data: merchData } = await supabase.from('merch').select('*').order('created_at', { ascending: false });
    if (merchData) setMerch(merchData);

    const { data: bannerData } = await supabase.from('merch_banners').select('*').order('created_at', { ascending: false });
    if (bannerData) setBanners(bannerData);

    const { data: waifuData } = await supabase.from('waifus').select('id, name, series, theme_color').order('name', { ascending: true });
    if (waifuData) setWaifus(waifuData);
    
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'merch' | 'banner') => {
    try {
      const file = e.target.files?.[0];
      if (!file) return;

      setIsUploading(true);
      const cleanFileName = file.name.replace(/[^a-zA-Z0-9.]/g, '');
      const filePath = `${Date.now()}-${cleanFileName}`;

      const { data, error: uploadError } = await supabase.storage.from('merch_images').upload(filePath, file);
      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage.from('merch_images').getPublicUrl(filePath);

      if (type === 'merch') setForm(prev => ({ ...prev, image_url: publicUrl }));
      else setBannerForm(prev => ({ ...prev, image_url: publicUrl }));

    } catch (error: any) { alert("Gagal upload gambar: " + error.message); } finally { setIsUploading(false); }
  };

  const handleOpenMerchModal = (item?: any) => {
    if (item) {
      setFormId(item.id); setForm({ ...item }); setPriceMode(PRESET_PRICES.includes(item.price) ? 'preset' : 'custom');
    } else {
      setFormId(''); setForm({ name: '', series: '', image_url: '', price: '', tokopedia_url: '', shopee_url: '', tiktok_url: '', is_available: true }); setPriceMode('preset');
    }
    setIsModalOpen(true);
  };

  const handleWaifuSelect = (waifuId: string, targetForm: 'merch' | 'banner') => {
    const selectedWaifu = waifus.find(w => w.id === waifuId);
    if (!selectedWaifu) return;

    if (targetForm === 'merch') {
      setForm(prev => ({ ...prev, name: prev.name ? prev.name : `Lampu Akrilik ${selectedWaifu.name}`, series: selectedWaifu.series || '' }));
    } else {
      setBannerForm(prev => ({ ...prev, title: selectedWaifu.name, subtitle: selectedWaifu.series, theme_color: selectedWaifu.theme_color || '#ec4899' }));
    }
  };

  const handleSaveMerch = async (e: React.FormEvent) => {
    e.preventDefault(); setIsSaving(true);
    try {
      if (formId) await supabase.from('merch').update(form).eq('id', formId);
      else await supabase.from('merch').insert([form]);
      setIsModalOpen(false); fetchData();
    } catch (err: any) { alert("Error: " + err.message); } finally { setIsSaving(false); }
  };

  const handleDeleteMerch = async (id: string) => {
    if (!window.confirm(`Yakin hapus produk ini?`)) return;
    await supabase.from('merch').delete().eq('id', id); fetchData();
  };

  const handleOpenBannerModal = (item?: any) => {
    if (item) {
      setBannerFormId(item.id); setBannerForm({ image_url: item.image_url, title: item.title || '', subtitle: item.subtitle || '', theme_color: item.theme_color || '#ec4899', is_active: item.is_active });
    } else {
      setBannerFormId(''); setBannerForm({ image_url: '', title: '', subtitle: '', theme_color: '#ec4899', is_active: true });
    }
    setIsModalOpen(true);
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault(); setIsSaving(true);
    try {
      if (bannerFormId) await supabase.from('merch_banners').update(bannerForm).eq('id', bannerFormId);
      else await supabase.from('merch_banners').insert([bannerForm]);
      setIsModalOpen(false); fetchData();
    } catch (err: any) { alert("Error: " + err.message); } finally { setIsSaving(false); }
  };

  const handleDeleteBanner = async (id: string) => {
    if (!window.confirm(`Yakin hapus foto display ini?`)) return;
    await supabase.from('merch_banners').delete().eq('id', id); fetchData();
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-6 md:p-10 font-mono pb-32">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8"><h1 className="text-3xl font-black text-pink-500 uppercase tracking-tighter">MERCH_CONTROL</h1><p className="text-[10px] text-neutral-500 tracking-[0.3em] mt-2 uppercase">Manajemen Produk & Display Yunastore</p></div>

        <div className="flex gap-2 mb-8 bg-neutral-900 border border-neutral-800 p-2 rounded-xl">
           <button onClick={() => setActiveTab('PRODUK')} className={`flex-1 py-3 text-xs font-black tracking-widest uppercase rounded-lg transition-all ${activeTab === 'PRODUK' ? 'bg-pink-600 text-white' : 'text-neutral-500 hover:bg-neutral-800'}`}>📦 GALERI DESAIN ({merch.length})</button>
           <button onClick={() => setActiveTab('BANNER')} className={`flex-1 py-3 text-xs font-black tracking-widest uppercase rounded-lg transition-all ${activeTab === 'BANNER' ? 'bg-pink-600 text-white' : 'text-neutral-500 hover:bg-neutral-800'}`}>🖼️ FOTO HERO SLIDER ({banners.length})</button>
        </div>

        <div className="flex justify-end mb-6">
           <button onClick={() => activeTab === 'PRODUK' ? handleOpenMerchModal() : handleOpenBannerModal()} className="px-6 py-3 bg-white text-black hover:bg-pink-500 hover:text-white rounded-lg text-xs font-black tracking-widest uppercase transition-all">+ TAMBAH {activeTab === 'PRODUK' ? 'DESAIN BARU' : 'FOTO SLIDER BARU'}</button>
        </div>

        {loading ? ( <div className="flex justify-center py-20"><div className="w-10 h-10 border-4 border-neutral-800 border-t-pink-500 rounded-full animate-spin"></div></div> ) : (
          <>
            {activeTab === 'PRODUK' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 animate-in fade-in">
                {merch.map((item) => (
                  <div key={item.id} className="bg-neutral-900 border border-neutral-800 p-4 rounded-xl flex flex-col hover:border-pink-500/30 transition-colors">
                    <img src={item.image_url} className="w-full h-40 object-cover rounded-lg mb-4 opacity-80 bg-black" />
                    <h3 className="text-sm font-bold line-clamp-2 mb-1">{item.name}</h3>
                    <p className="text-[9px] text-pink-500/80 mb-2 uppercase tracking-widest">{item.series}</p>
                    <div className="flex items-center justify-between mt-auto pt-4 border-t border-neutral-800">
                      <span className={`text-[9px] font-bold uppercase px-2 py-1 rounded ${item.is_available ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>{item.is_available ? 'TERSEDIA' : 'HABIS'}</span>
                      <div className="flex gap-2">
                        <button onClick={() => handleOpenMerchModal(item)} className="px-2 py-1 text-[10px] text-blue-400 font-bold">EDIT</button>
                        <button onClick={() => handleDeleteMerch(item.id)} className="px-2 py-1 text-[10px] text-red-500 font-bold">DEL</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {activeTab === 'BANNER' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in">
                {banners.map((item) => (
                  <div key={item.id} className="bg-neutral-900 border border-neutral-800 p-4 rounded-xl flex flex-col relative overflow-hidden" style={{ borderColor: `${item.theme_color}40` }}>
                    <div className="absolute top-0 right-0 w-20 h-20 blur-[30px] rounded-full opacity-30 pointer-events-none" style={{ backgroundColor: item.theme_color }}></div>
                    <img src={item.image_url} className="w-full h-48 object-cover rounded-lg mb-4 bg-black relative z-10" />
                    <div className="mb-4 relative z-10">
                       <h3 className="text-lg font-black italic uppercase leading-none" style={{ color: item.theme_color || '#ec4899' }}>{item.title || 'TANPA JUDUL'}</h3>
                       <p className="text-[10px] text-neutral-400 tracking-widest uppercase mt-1">{item.subtitle}</p>
                    </div>
                    <div className="flex items-center justify-between mt-auto relative z-10">
                      <span className={`text-[9px] font-bold uppercase px-2 py-1 rounded ${item.is_active ? 'bg-green-500/10 text-green-500' : 'bg-neutral-800 text-neutral-500'}`}>{item.is_active ? 'TAMPIL DI WEB' : 'DISEMBUNYIKAN'}</span>
                      <div className="flex gap-2">
                        <button onClick={() => handleOpenBannerModal(item)} className="px-2 py-1 text-[10px] text-blue-400 font-bold">EDIT</button>
                        <button onClick={() => handleDeleteBanner(item.id)} className="px-2 py-1 text-[10px] text-red-500 font-bold">DEL</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
        <div className="mt-16"><Link href="/admin" className="text-[10px] text-neutral-500 hover:text-white tracking-[0.3em] uppercase">[ KEMBALI KE COMMAND CENTER ]</Link></div>
      </div>

      {/* --- MODAL FORM --- */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-neutral-900 border border-neutral-700 w-full max-w-2xl rounded-2xl p-6 md:p-8 max-h-[90vh] overflow-y-auto shadow-[0_0_50px_rgba(236,72,153,0.1)] relative">
            
            {isUploading && (
               <div className="absolute inset-0 z-[100] bg-black/80 backdrop-blur-sm rounded-2xl flex flex-col items-center justify-center">
                  <div className="w-10 h-10 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mb-3"></div>
                  <p className="text-xs font-bold tracking-widest text-pink-500 animate-pulse">MENGUNGGAH GAMBAR...</p>
               </div>
            )}

            <h2 className="text-2xl font-black text-pink-500 mb-6 uppercase tracking-widest border-b border-neutral-800 pb-4">
              {activeTab === 'PRODUK' ? (formId ? 'EDIT DESAIN' : 'TAMBAH DESAIN') : (bannerFormId ? 'EDIT FOTO SLIDER' : 'TAMBAH FOTO SLIDER')}
            </h2>
            
            {activeTab === 'PRODUK' ? (
              // FORM PRODUK (Sama seperti sebelumnya, disingkat visualnya)
              <form onSubmit={handleSaveMerch} className="space-y-5">
                <div className="bg-pink-500/5 border border-pink-500/20 p-4 rounded-xl">
                  <label className="text-[10px] text-pink-400 font-black uppercase tracking-widest mb-2 block">⚡ Auto-Fill dari Karakter</label>
                  <select onChange={(e) => handleWaifuSelect(e.target.value, 'merch')} className="w-full bg-black border border-neutral-800 rounded-lg p-3 text-sm text-white focus:border-pink-500 outline-none">
                    <option value="">-- Pilih Karakter --</option>
                    {waifus.map(w => <option key={w.id} value={w.id}>{w.name} - ({w.series})</option>)}
                  </select>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="text-[10px] text-neutral-400 uppercase tracking-widest mb-1 block">Nama Produk</label><input required value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full bg-black border border-neutral-800 rounded-lg p-3 text-sm focus:border-pink-500 outline-none" /></div>
                  <div><label className="text-[10px] text-neutral-400 uppercase tracking-widest mb-1 block">Series Anime</label><input required value={form.series} onChange={e => setForm({...form, series: e.target.value})} className="w-full bg-black border border-neutral-800 rounded-lg p-3 text-sm focus:border-pink-500 outline-none" /></div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] text-neutral-400 uppercase tracking-widest mb-1 flex justify-between"><span>Harga</span> {priceMode === 'custom' && <button type="button" onClick={() => setPriceMode('preset')} className="text-pink-500">Preset</button>}</label>
                    {priceMode === 'preset' ? (
                      <select required value={PRESET_PRICES.includes(form.price) ? form.price : ''} onChange={(e) => { if(e.target.value === 'custom'){setPriceMode('custom'); setForm({...form, price: ''});} else {setForm({...form, price: e.target.value});} }} className="w-full bg-black border border-neutral-800 rounded-lg p-3 text-sm focus:border-pink-500 outline-none">
                        <option value="" disabled>-- Pilih Harga Standar --</option>
                        {PRESET_PRICES.map(price => <option key={price} value={price}>{price}</option>)}
                        <option value="custom" className="text-pink-500">✏️ Input Manual...</option>
                      </select>
                    ) : ( <input required autoFocus placeholder="Harga..." value={form.price} onChange={e => setForm({...form, price: e.target.value})} className="w-full bg-black border border-pink-500/50 rounded-lg p-3 text-sm focus:border-pink-500 outline-none" /> )}
                  </div>
                  <div><label className="text-[10px] text-neutral-400 uppercase tracking-widest mb-1 block">Status Ketersediaan</label><select value={form.is_available ? 'true' : 'false'} onChange={e => setForm({...form, is_available: e.target.value === 'true'})} className="w-full bg-black border border-neutral-800 rounded-lg p-3 text-sm focus:border-pink-500 outline-none"><option value="true">✅ Tersedia (Ready / PO)</option><option value="false">❌ Habis (Out of Stock)</option></select></div>
                </div>

                <div className="p-4 bg-neutral-950 border border-neutral-800 rounded-xl">
                  <label className="text-[10px] text-neutral-400 uppercase tracking-widest mb-2 block font-bold">URL Gambar Akrilik</label>
                  <div className="flex gap-2 items-center mb-3">
                    <input value={form.image_url} onChange={e => setForm({...form, image_url: e.target.value})} placeholder="https://..." className="flex-1 bg-black border border-neutral-800 rounded-lg p-3 text-sm focus:border-pink-500 outline-none" />
                    <span className="text-xs text-neutral-500 font-bold">ATAU</span>
                    <label className="bg-white text-black hover:bg-pink-500 hover:text-white transition-colors cursor-pointer px-4 py-3 rounded-lg text-xs font-black tracking-widest uppercase">
                       Upload<input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'merch')} className="hidden" />
                    </label>
                  </div>
                  {form.image_url && <img src={form.image_url} className="h-32 w-auto object-contain rounded border border-neutral-800 bg-black" onError={(e) => (e.currentTarget.style.display = 'none')} />}
                </div>

                <div className="p-4 bg-black/40 border border-neutral-800 rounded-xl space-y-4">
                  <p className="text-[10px] text-neutral-500 font-bold tracking-widest uppercase mb-2 border-b border-neutral-800 pb-2">Link E-Commerce (Opsional)</p>
                  <input placeholder="URL Tokopedia..." value={form.tokopedia_url} onChange={e => setForm({...form, tokopedia_url: e.target.value})} className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-3 text-xs outline-none focus:border-[#00AA5B] mb-2" />
                  <input placeholder="URL Shopee..." value={form.shopee_url} onChange={e => setForm({...form, shopee_url: e.target.value})} className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-3 text-xs outline-none focus:border-[#EE4D2D]" />
                </div>
                
                <div className="flex gap-3 pt-6 border-t border-neutral-800">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-4 bg-neutral-800 hover:bg-neutral-700 text-white rounded-xl text-[10px] font-black tracking-widest uppercase">Batal</button>
                  <button type="submit" disabled={isSaving || isUploading} className="flex-[2] py-4 bg-pink-600 hover:bg-pink-500 disabled:opacity-50 text-white rounded-xl text-[10px] font-black tracking-widest uppercase shadow-[0_0_15px_rgba(236,72,153,0.4)]">
                    {isSaving ? 'Menyimpan...' : (formId ? 'Update Produk' : 'Simpan Produk Baru')}
                  </button>
                </div>
              </form>

            ) : (

              // FORM BANNER (DITAMBAH NAMA, SERIES, WARNA)
              <form onSubmit={handleSaveBanner} className="space-y-5">
                
                {/* AUTO FILL BANNER */}
                <div className="bg-purple-500/5 border border-purple-500/20 p-4 rounded-xl mb-4">
                  <label className="text-[10px] text-purple-400 font-black uppercase tracking-widest mb-2 block">⚡ Auto-Fill Info Karakter</label>
                  <select onChange={(e) => handleWaifuSelect(e.target.value, 'banner')} className="w-full bg-black border border-neutral-800 rounded-lg p-3 text-sm text-white focus:border-purple-500 outline-none">
                    <option value="">-- Tarik Data Karakter (Nama, Anime, Kode Warna) --</option>
                    {waifus.map(w => <option key={w.id} value={w.id}>{w.name} - ({w.series})</option>)}
                  </select>
                </div>

                <div className="p-4 bg-neutral-950 border border-neutral-800 rounded-xl">
                  <label className="text-[10px] text-neutral-400 uppercase tracking-widest mb-2 block font-bold">URL Foto Real Picture / Showcase</label>
                  <div className="flex gap-2 items-center mb-3">
                    <input required placeholder="https://..." value={bannerForm.image_url} onChange={e => setBannerForm({...bannerForm, image_url: e.target.value})} className="flex-1 bg-black border border-neutral-800 rounded-lg p-3 text-sm focus:border-pink-500 outline-none" />
                    <span className="text-xs text-neutral-500 font-bold">ATAU</span>
                    <label className="bg-white text-black hover:bg-pink-500 hover:text-white transition-colors cursor-pointer px-4 py-3 rounded-lg text-xs font-black tracking-widest uppercase">
                       Upload<input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'banner')} className="hidden" />
                    </label>
                  </div>
                  {bannerForm.image_url && <img src={bannerForm.image_url} className="mt-4 w-full h-48 object-cover rounded-xl border border-neutral-800" />}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div><label className="text-[10px] text-neutral-400 uppercase tracking-widest mb-1 block">Nama Karakter</label><input required value={bannerForm.title} onChange={e => setBannerForm({...bannerForm, title: e.target.value})} className="w-full bg-black border border-neutral-800 rounded-lg p-3 text-sm focus:border-pink-500 outline-none" /></div>
                  <div><label className="text-[10px] text-neutral-400 uppercase tracking-widest mb-1 block">Serial Anime</label><input required value={bannerForm.subtitle} onChange={e => setBannerForm({...bannerForm, subtitle: e.target.value})} className="w-full bg-black border border-neutral-800 rounded-lg p-3 text-sm focus:border-pink-500 outline-none" /></div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] text-neutral-400 uppercase tracking-widest mb-1 block">Warna Tema (Hex)</label>
                    <div className="flex items-center gap-2">
                       <input type="color" value={bannerForm.theme_color} onChange={e => setBannerForm({...bannerForm, theme_color: e.target.value})} className="w-12 h-12 rounded cursor-pointer bg-transparent border-none" />
                       <input value={bannerForm.theme_color} onChange={e => setBannerForm({...bannerForm, theme_color: e.target.value})} className="flex-1 bg-black border border-neutral-800 rounded-lg p-3 text-sm focus:border-pink-500 outline-none font-mono" />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] text-neutral-400 uppercase tracking-widest mb-1 block">Status Tayang</label>
                    <select value={bannerForm.is_active ? 'true' : 'false'} onChange={e => setBannerForm({...bannerForm, is_active: e.target.value === 'true'})} className="w-full bg-black border border-neutral-800 rounded-lg p-3 text-sm focus:border-pink-500 outline-none">
                      <option value="true">Tampilkan di Web</option>
                      <option value="false">Sembunyikan Sementara</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 pt-6 border-t border-neutral-800">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-4 bg-neutral-800 hover:bg-neutral-700 text-white rounded-xl text-[10px] font-black tracking-widest uppercase transition-colors">Batal</button>
                  <button type="submit" disabled={isSaving || isUploading} className="flex-[2] py-4 bg-pink-600 hover:bg-pink-500 disabled:opacity-50 text-white rounded-xl text-[10px] font-black tracking-widest uppercase shadow-[0_0_15px_rgba(236,72,153,0.4)] transition-all">
                    {isSaving ? 'Menyimpan...' : 'Simpan Foto'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}