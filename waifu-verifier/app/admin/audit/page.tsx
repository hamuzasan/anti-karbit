// Lokasi file: app/admin/audit/page.tsx
"use client";
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';

export default function AuditPage() {
  const [missingWaifus, setMissingWaifus] = useState<any[]>([]);
  const [verifiedWaifus, setVerifiedWaifus] = useState<any[]>([]);
  const [availableSeries, setAvailableSeries] = useState<string[]>([]);
  const [missingSeriesCount, setMissingSeriesCount] = useState<Record<string, number>>({});
  
  const [loading, setLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const [activeTab, setActiveTab] = useState<'MISSING' | 'VERIFIED'>('MISSING');
  const [missingViewMode, setMissingViewMode] = useState<'CARD' | 'LIST'>('CARD');
  const [searchSeries, setSearchSeries] = useState<string>('ALL');

  // --- STATE DEBUG HARDCORE ---
  const [showDebug, setShowDebug] = useState(false);
  const [debugLogs, setDebugLogs] = useState<any>({});

  // --- STATE BULK DELETE (CHECKLIST) ---
  const [selectedWaifus, setSelectedWaifus] = useState<{id: string, name: string}[]>([]);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [check1, setCheck1] = useState(false);
  const [check2, setCheck2] = useState(false);

  // Reset seleksi jika berpindah tab atau mengubah filter
  useEffect(() => {
    setSelectedWaifus([]);
  }, [activeTab, searchSeries]);

  const fetchAuditData = async () => {
    try {
      setLoading(true);

      const { data: waifus, error: waifuError } = await supabase
        .from('waifus')
        .select('id, name, image_url, series')
        .limit(10000);

      if (waifuError) throw waifuError;

      const { data: questions, error: questionError } = await supabase
        .from('questions')
        .select('waifu_id')
        .limit(50000); 

      if (questionError) throw questionError;

      // ==========================================
      // 🛠️ HARDCORE DEBUGGING LOGIC
      // ==========================================
      let strictMatchCount = 0;
      let looseMatchCount = 0;

      const strictWaifuIds = new Set(waifus?.map(w => w.id));
      const looseWaifuIds = new Set(waifus?.map(w => String(w.id).trim().toLowerCase()));

      questions?.forEach(q => {
        if (strictWaifuIds.has(q.waifu_id)) strictMatchCount++;
        if (looseWaifuIds.has(String(q.waifu_id).trim().toLowerCase())) looseMatchCount++;
      });

      let diagnosis = "✅ AMAN: Semua ID cocok dengan sempurna.";
      if (questions?.length === 0) {
          diagnosis = "🚨 FATAL: Tabel questions KOSONG terbaca oleh API! Pastikan RLS (Row Level Security) di tabel questions Supabase sudah diset ke public (SELECT).";
      } else if (strictMatchCount === 0 && looseMatchCount > 0) {
          diagnosis = "⚠️ WARNING: Tipe data atau spasi berbeda! UUID huruf besar/kecil tidak konsisten antara tabel waifu & question. Tapi tenang, sistem Auto-Fix sudah mengatasinya di UI ini.";
      } else if (strictMatchCount === 0 && looseMatchCount === 0) {
          diagnosis = "🚨 FATAL MISMATCH: waifu_id di tabel questions benar-benar tidak ada yang sama dengan id di tabel waifus. Kamu mungkin salah memasukkan ID/Nama saat INSERT SQL.";
      }

      setDebugLogs({
        DIAGNOSIS: diagnosis,
        RAW_DATA: {
            Total_Waifus_Fetched: waifus?.length || 0,
            Total_Questions_Fetched: questions?.length || 0,
        },
        MATCH_CHECK: {
            Strict_Match_Lolos: strictMatchCount,
            Loose_Match_Lolos: looseMatchCount,
        },
        SAMPLE_WAIFU_ID: waifus?.[0] ? `"${waifus[0].id}" (Tipe: ${typeof waifus[0].id}, Panjang: ${String(waifus[0].id).length}) - ${waifus[0].name}` : 'Kosong',
        SAMPLE_QUESTION_ID: questions?.[0] ? `"${questions[0].waifu_id}" (Tipe: ${typeof questions[0].waifu_id}, Panjang: ${String(questions[0].waifu_id).length})` : 'Kosong',
      });
      // ==========================================

      const questionCounts: Record<string, number> = {};
      questions?.forEach((q) => {
        const normalizedQuestionId = String(q.waifu_id).trim().toLowerCase();
        questionCounts[normalizedQuestionId] = (questionCounts[normalizedQuestionId] || 0) + 1;
      });

      const missing: any[] = [];
      const verified: any[] = [];

      waifus?.forEach((w) => {
        const normalizedWaifuId = String(w.id).trim().toLowerCase();
        const count = questionCounts[normalizedWaifuId] || 0;
        
        if (count === 0) {
          missing.push(w);
        } else {
          verified.push({ ...w, questCount: count });
        }
      });

      verified.sort((a, b) => b.questCount - a.questCount);

      const seriesCountMap: Record<string, number> = {};
      missing.forEach((w) => {
        const sName = w.series || 'UNKNOWN';
        seriesCountMap[sName] = (seriesCountMap[sName] || 0) + 1;
      });

      const sortedMissingSeries = Object.keys(seriesCountMap).sort((a, b) => {
        return seriesCountMap[b] - seriesCountMap[a];
      });

      setAvailableSeries(sortedMissingSeries);
      setMissingSeriesCount(seriesCountMap);
      setMissingWaifus(missing);
      setVerifiedWaifus(verified);

    } catch (error: any) {
      console.error("Error fetching audit data:", error);
      setDebugLogs((prev: any) => ({ ...prev, ERROR: error.message }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditData();
  }, []);

  // --- FUNGSI BULK SELECTION ---
  const toggleSelection = (waifu: {id: string, name: string}) => {
    setSelectedWaifus(prev => {
      const exists = prev.find(w => w.id === waifu.id);
      if (exists) return prev.filter(w => w.id !== waifu.id);
      return [...prev, waifu];
    });
  };

  const handleSelectAll = (filteredList: any[]) => {
    if (selectedWaifus.length === filteredList.length) {
      setSelectedWaifus([]); // Deselect all
    } else {
      setSelectedWaifus(filteredList.map(w => ({ id: w.id, name: w.name }))); // Select all in view
    }
  };

  const openDeleteModal = () => {
    setDeleteModalOpen(true);
    setCheck1(false);
    setCheck2(false);
  };

  const executeBulkDelete = async () => {
    if (selectedWaifus.length === 0) return;
    
    try {
      setIsProcessing(true);
      const targetIds = selectedWaifus.map(w => w.id);
      
      // Menggunakan .in() untuk menghapus banyak waifu sekaligus!
      const { error } = await supabase.from('questions').delete().in('waifu_id', targetIds);
      if (error) throw error;
      
      alert(`✅ Berhasil! Quest milik ${selectedWaifus.length} karakter yang dipilih telah dilenyapkan.`);
      
      setSelectedWaifus([]);
      setDeleteModalOpen(false);
      await fetchAuditData();
    } catch (error: any) {
      alert("❌ Gagal menghapus quest: " + error.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const filteredMissing = missingWaifus.filter(w => searchSeries === 'ALL' || (w.series || 'UNKNOWN') === searchSeries);
  const filteredVerified = verifiedWaifus.filter(w => searchSeries === 'ALL' || (w.series || 'UNKNOWN') === searchSeries);

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-6 md:p-10 font-mono flex flex-col items-center overflow-y-auto relative pb-32">
      
      {/* --- MODAL DELETE CHECKLIST (Mendukung Multi-Hapus) --- */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-neutral-950 border-2 border-red-500/50 rounded-2xl max-w-lg w-full p-6 shadow-[0_0_40px_rgba(239,68,68,0.2)]">
            <h2 className="text-2xl font-black text-red-500 mb-2 uppercase tracking-widest flex items-center gap-3 border-b border-red-500/20 pb-4">
              <span className="text-3xl animate-pulse">⚠️</span> BULK PURGE PROTOCOL
            </h2>
            
            <p className="text-neutral-300 text-sm mt-4 mb-6 leading-relaxed">
              Anda memerintahkan sistem untuk melenyapkan <span className="text-red-500 font-bold tracking-widest">SELURUH DATA QUEST</span> milik 
              {selectedWaifus.length === 1 ? (
                 <strong className="text-white text-lg px-2 py-1 bg-neutral-900 border border-neutral-700 rounded mx-1">{selectedWaifus[0].name}</strong>
              ) : (
                 <strong className="text-white text-lg px-2 py-1 bg-neutral-900 border border-neutral-700 rounded mx-1">{selectedWaifus.length} SUBJEK TERPILIH</strong>
              )}. 
              Konfirmasi otoritas Anda di bawah ini:
            </p>

            <div className="space-y-4 mb-8 bg-neutral-900 p-4 rounded-xl border border-neutral-800">
              <label className="flex items-start gap-3 cursor-pointer group">
                <input 
                  type="checkbox" 
                  checked={check1} 
                  onChange={(e) => setCheck1(e.target.checked)} 
                  className="mt-1 w-5 h-5 accent-red-600 cursor-pointer" 
                />
                <span className={`text-sm leading-snug transition-colors ${check1 ? 'text-white' : 'text-neutral-500'} group-hover:text-neutral-300`}>
                  Saya secara sadar mengonfirmasi penghapusan <strong>SEMUA</strong> soal yang terikat pada subjek-subjek ini.
                </span>
              </label>
              <div className="w-full h-px bg-neutral-800"></div>
              <label className="flex items-start gap-3 cursor-pointer group">
                <input 
                  type="checkbox" 
                  checked={check2} 
                  onChange={(e) => setCheck2(e.target.checked)} 
                  className="mt-1 w-5 h-5 accent-red-600 cursor-pointer" 
                />
                <span className={`text-sm leading-snug transition-colors ${check2 ? 'text-white' : 'text-neutral-500'} group-hover:text-neutral-300`}>
                  Saya mengerti sepenuhnya bahwa data yang diledakkan <strong>TIDAK DAPAT DIKEMBALIKAN</strong> dengan cara apapun.
                </span>
              </label>
            </div>

            <div className="flex gap-3">
              <button 
                onClick={() => setDeleteModalOpen(false)}
                className="flex-1 py-4 bg-neutral-800 hover:bg-neutral-700 text-white rounded-xl text-xs font-black tracking-widest uppercase transition-all"
              >
                ABORT / BATAL
              </button>
              <button 
                onClick={executeBulkDelete}
                disabled={!check1 || !check2 || isProcessing}
                className="flex-[1.5] py-4 bg-red-600 hover:bg-red-500 disabled:bg-neutral-900 disabled:text-neutral-700 disabled:border disabled:border-neutral-800 text-white rounded-xl text-xs font-black tracking-widest uppercase transition-all shadow-[0_0_15px_rgba(220,38,38,0.5)] disabled:shadow-none"
              >
                {isProcessing ? 'EXECUTING...' : 'CONFIRM PURGE'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* OVERLAY LOADING SAAT HAPUS */}
      {isProcessing && (
        <div className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center">
            <div className="w-16 h-16 border-4 border-neutral-800 border-t-red-500 rounded-full animate-spin mb-4"></div>
            <p className="text-red-500 font-black tracking-[0.5em] uppercase animate-pulse">PURGING_DATA...</p>
        </div>
      )}

      {/* HEADER */}
      <div className="mb-8 text-center mt-10">
        <h1 className="text-3xl md:text-4xl font-bold text-red-500 tracking-tighter inline-block relative">
          DATABASE_AUDIT_LOG
          <div className="absolute -bottom-2 left-0 w-full h-1 bg-red-500"></div>
        </h1>
        <p className="text-[10px] text-gray-500 mt-4 tracking-[0.4em] uppercase">Data Integrity & Verification Check</p>
      </div>

      <div className="max-w-5xl w-full">
        
        {/* --- DEBUG PANEL TOGGLE --- */}
        <div className="flex justify-end mb-4">
           <button 
             onClick={() => setShowDebug(!showDebug)} 
             className="text-[10px] text-yellow-500 hover:text-yellow-400 font-bold tracking-widest uppercase border border-yellow-500/30 px-3 py-1 rounded bg-yellow-500/10 shadow-[0_0_10px_rgba(234,179,8,0.2)]"
           >
             {showDebug ? '[-] HIDE HARDCORE DEBUG' : '[+] SHOW HARDCORE DEBUG'}
           </button>
        </div>

        {/* --- DEBUG CONTENT (HARDCORE) --- */}
        {showDebug && (
          <div className="bg-neutral-950 border border-yellow-500/50 rounded-xl p-5 mb-6 font-mono text-xs text-yellow-500/90 overflow-x-auto shadow-2xl shadow-yellow-500/10 relative">
            <div className="absolute top-0 left-0 w-full h-1 bg-yellow-500/50"></div>
            <h3 className="font-black text-lg text-yellow-500 border-b border-yellow-500/30 pb-2 mb-4 tracking-widest">⚠️ CORE DIAGNOSTICS</h3>
            <pre className="whitespace-pre-wrap leading-relaxed">{JSON.stringify(debugLogs, null, 2)}</pre>
          </div>
        )}

        {/* FILTER SERIES */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 mb-6 shadow-lg flex flex-col md:flex-row items-center gap-4">
          <label className="text-[10px] font-bold tracking-widest text-neutral-400 uppercase whitespace-nowrap">
            🔍 FILTER TARGET MISSING:
          </label>
          <select 
            value={searchSeries}
            onChange={(e) => setSearchSeries(e.target.value)}
            className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-3 text-sm font-bold text-white outline-none focus:border-red-500 transition-colors cursor-pointer appearance-none"
          >
            <option value="ALL">-- TAMPILKAN SEMUA DATA --</option>
            {availableSeries.map((seriesName) => (
              <option key={seriesName} value={seriesName}>
                {seriesName} ({missingSeriesCount[seriesName]} WAIFU KOSONG)
              </option>
            ))}
          </select>
        </div>

        {/* TABS */}
        <div className="flex bg-neutral-900 border border-neutral-800 rounded-xl p-2 mb-8 shadow-2xl">
          <button 
            onClick={() => setActiveTab('MISSING')} 
            className={`flex-1 py-3 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${
              activeTab === 'MISSING' 
                ? 'bg-red-500/20 text-red-500 border border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.2)]' 
                : 'text-neutral-500 hover:text-white hover:bg-neutral-800'
            }`}
          >
            ⚠️ MISSING ({filteredMissing.length})
          </button>
          <button 
            onClick={() => setActiveTab('VERIFIED')} 
            className={`flex-1 py-3 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${
              activeTab === 'VERIFIED' 
                ? 'bg-green-500/20 text-green-500 border border-green-500/50 shadow-[0_0_15px_rgba(34,197,94,0.2)]' 
                : 'text-neutral-500 hover:text-white hover:bg-neutral-800'
            }`}
          >
            ✅ VERIFIED ({filteredVerified.length})
          </button>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
             <div className="w-10 h-10 border-4 border-neutral-800 border-t-red-500 rounded-full animate-spin mb-4"></div>
             <p className="text-[10px] font-bold tracking-widest text-slate-500 uppercase animate-pulse">Scanning Database...</p>
          </div>
        ) : (
          <>
            {/* --- TAB MISSING --- */}
            {activeTab === 'MISSING' && (
              <div className="space-y-4 animate-in fade-in duration-500">
                {filteredMissing.length > 0 && (
                  <div className="flex justify-end mb-4">
                    <button 
                      onClick={() => setMissingViewMode(prev => prev === 'CARD' ? 'LIST' : 'CARD')}
                      className="px-4 py-2 border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 rounded-lg text-[10px] font-bold tracking-widest text-neutral-400 hover:text-white transition-all uppercase flex items-center gap-2"
                    >
                      {missingViewMode === 'CARD' ? '📄 TEXT MODE' : '🖼️ CARD MODE'}
                    </button>
                  </div>
                )}

                {filteredMissing.length === 0 ? (
                  <div className="border border-green-500/30 bg-green-500/10 rounded-2xl p-10 text-center shadow-lg">
                    <p className="text-4xl mb-4">🎉</p>
                    <h3 className="text-xl font-bold text-green-500 tracking-widest uppercase mb-2">SYSTEM CLEAR</h3>
                    <p className="text-xs text-green-400/70 tracking-wider">Semua bersih!</p>
                  </div>
                ) : missingViewMode === 'LIST' ? (
                  <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 shadow-lg">
                    <div className="flex justify-between border-b border-neutral-800 pb-3 mb-3">
                       <span className="text-[10px] font-bold text-neutral-500 tracking-widest">SUBJECT_NAME</span>
                       <span className="text-[10px] font-bold text-neutral-500 tracking-widest text-right">ORIGIN_SERIES</span>
                    </div>
                    <div className="space-y-3">
                      {filteredMissing.map((waifu) => (
                        <div key={waifu.id} className="flex justify-between items-center bg-neutral-950 p-3 rounded-lg border border-neutral-800/50 hover:border-red-500/50 transition-colors">
                          <span className="text-sm font-bold text-white">{waifu.name}</span>
                          <span className="text-xs font-mono text-pink-400/90 bg-pink-500/10 px-3 py-1 rounded border border-pink-500/20">
                            {waifu.series || 'UNKNOWN'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredMissing.map((waifu) => (
                      <div key={waifu.id} className="bg-neutral-900 border border-red-500/30 rounded-xl p-4 flex flex-col hover:border-red-500/80 transition-all group shadow-lg shadow-red-500/5">
                        <div className="flex items-center gap-4 mb-4">
                          <div className="w-14 h-14 rounded-full border-2 border-red-500/50 overflow-hidden shrink-0 bg-neutral-800">
                            {waifu.image_url?.[0] ? (
                              <img src={waifu.image_url[0]} alt={waifu.name} className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs text-red-500">?</div>
                            )}
                          </div>
                          <div className="overflow-hidden">
                            <h3 className="text-sm font-bold text-white truncate">{waifu.name}</h3>
                            <p className="text-[9px] text-pink-400/80 tracking-widest uppercase mt-1 truncate">{waifu.series}</p>
                          </div>
                        </div>
                        <div className="mt-auto pt-4 border-t border-neutral-800 flex items-center justify-between">
                          <span className="text-[9px] font-bold text-red-500 tracking-widest">⚠️ EMPTY</span>
                          <Link href={`/admin/questions`} className="px-4 py-2 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white border border-red-500/50 rounded-lg text-[10px] font-black tracking-widest uppercase transition-all">ADD</Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* --- TAB VERIFIED (Dengan Fitur Bulk Delete Checklist) --- */}
            {activeTab === 'VERIFIED' && (
              <div className="space-y-4 animate-in fade-in duration-500">
                
                {/* TOOLBAR BULK ACTION */}
                {filteredVerified.length > 0 && (
                  <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 flex flex-col sm:flex-row justify-between items-center gap-4 shadow-lg sticky top-4 z-20">
                    <label className="flex items-center gap-3 cursor-pointer group">
                      <input 
                        type="checkbox"
                        checked={selectedWaifus.length === filteredVerified.length && filteredVerified.length > 0}
                        onChange={() => handleSelectAll(filteredVerified)}
                        className="w-5 h-5 accent-red-600 cursor-pointer"
                      />
                      <span className="text-xs font-bold tracking-widest uppercase text-neutral-400 group-hover:text-white transition-colors">
                        PILIH SEMUA ({filteredVerified.length})
                      </span>
                    </label>

                    {selectedWaifus.length > 0 && (
                      <button 
                        onClick={openDeleteModal}
                        className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-black tracking-widest uppercase transition-all shadow-[0_0_15px_rgba(220,38,38,0.5)] animate-in slide-in-from-right-4 flex items-center gap-2"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path></svg>
                        PURGE SELECTED ({selectedWaifus.length})
                      </button>
                    )}
                  </div>
                )}

                {filteredVerified.length === 0 ? (
                  <div className="border border-neutral-800 bg-neutral-900 rounded-2xl p-10 text-center shadow-lg">
                    <p className="text-4xl mb-4">📭</p>
                    <h3 className="text-xl font-bold text-neutral-500 tracking-widest uppercase mb-2">NO DATA</h3>
                    <p className="text-xs text-neutral-600 tracking-wider">Tidak ada data terverifikasi.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredVerified.map((waifu) => {
                      const isSelected = !!selectedWaifus.find(w => w.id === waifu.id);

                      return (
                        <div 
                          key={waifu.id} 
                          onClick={() => toggleSelection({id: waifu.id, name: waifu.name})}
                          className={`relative cursor-pointer border rounded-xl p-4 flex flex-col transition-all group shadow-lg ${
                            isSelected 
                              ? 'bg-red-900/10 border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.15)]' 
                              : 'bg-neutral-900 border-green-500/30 hover:border-neutral-500'
                          }`}
                        >
                          {/* CHECKBOX SUDUT KANAN ATAS */}
                          <div className="absolute top-4 right-4 z-10 pointer-events-none">
                            <input 
                              type="checkbox"
                              checked={isSelected}
                              readOnly
                              className={`w-5 h-5 transition-all ${isSelected ? 'accent-red-600' : 'opacity-30 group-hover:opacity-100 accent-neutral-600'}`}
                            />
                          </div>

                          <div className="flex items-center gap-4 mb-4">
                            <div className={`w-14 h-14 rounded-full border-2 overflow-hidden shrink-0 bg-neutral-800 transition-colors ${isSelected ? 'border-red-500' : 'border-green-500/50'}`}>
                              {waifu.image_url?.[0] ? (
                                <img src={waifu.image_url[0]} alt={waifu.name} className={`w-full h-full object-cover transition-all ${isSelected ? 'grayscale opacity-70' : ''}`} />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-xs text-green-500">?</div>
                              )}
                            </div>
                            <div className="overflow-hidden pr-6">
                              <h3 className={`text-sm font-bold truncate transition-colors ${isSelected ? 'text-red-400' : 'text-white'}`}>{waifu.name}</h3>
                              <p className="text-[9px] text-pink-400/80 tracking-widest uppercase mt-1 truncate">{waifu.series}</p>
                            </div>
                          </div>
                          <div className="mt-auto pt-4 border-t border-neutral-800 flex justify-between items-center">
                            <div>
                              <p className="text-[10px] font-bold text-neutral-400 tracking-widest">TOTAL QUESTS:</p>
                              <p className={`text-lg font-black ${isSelected ? 'text-red-500 line-through decoration-2 opacity-50' : 'text-green-500'}`}>{waifu.questCount}</p>
                            </div>
                            
                            {/* Jika tidak dicentang, tampilkan tombol purge individual mini */}
                            {!isSelected && (
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation(); // Mencegah klik tombol men-trigger klik kartu
                                  setSelectedWaifus([{id: waifu.id, name: waifu.name}]);
                                  openDeleteModal();
                                }} 
                                className="px-3 py-2 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white border border-red-500/50 rounded-lg text-[10px] font-black tracking-widest uppercase transition-all flex items-center gap-2"
                              >
                                PURGE
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      <Link href="/admin" className="mt-16 text-[10px] text-gray-600 hover:text-red-500 transition-colors tracking-[0.3em] uppercase mb-10">
        [ RETURN_TO_COMMAND_CENTER ]
      </Link>
    </div>
  );
}