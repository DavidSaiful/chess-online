import { useEffect, useMemo, useRef, useState } from 'react';
import { Music, Play, Pause, SkipBack, SkipForward, ChevronDown, ChevronUp, Upload, Trash2, Languages, Volume2, X } from 'lucide-react';
import { loadTracks, saveTrack, deleteTrack, parseLyrics, activeLyric, repeatAfterEnd } from '../utils/musicLibrary';
import LrcEditor from './LrcEditor';

const speeds = [0.5, 0.75, 1, 1.5, 2];
const repeats = ['1', '5', '10', 'infinite'];
const langs = [['auto','Deteksi otomatis'],['id','Indonesia'],['en','Inggris'],['ko','Korea'],['ja','Jepang'],['zh','Mandarin'],['zh-Hant','Mandarin tradisional'],['ar','Arab'],['hi','Hindi'],['th','Thailand'],['es','Spanyol'],['fr','Prancis'],['de','Jerman'],['it','Italia'],['pt','Portugis'],['ru','Rusia'],['vi','Vietnam'],['tr','Turki']];
const settingsKey = 'grandmaster-music-settings';
const getSettings = () => { try { return JSON.parse(localStorage.getItem(settingsKey) || '{}'); } catch { return {}; } };
const timeLabel = n => Number.isFinite(n) ? `${Math.floor(n/60)}:${String(Math.floor(n%60)).padStart(2,'0')}` : '0:00';
const inputClass = 'rounded-lg border border-slate-700 bg-[#10141b] px-3 py-2 text-xs text-slate-100 outline-none focus:border-emerald-400';
const btn = 'rounded-lg border border-slate-700 bg-[#202633] px-3 py-2 text-xs font-medium hover:border-emerald-400 hover:text-emerald-200 disabled:opacity-40 disabled:cursor-not-allowed';
const iconBtn = 'rounded-lg p-2 text-slate-300 hover:bg-slate-700 hover:text-white disabled:opacity-30';

export default function MusicPlayer() {
  const [settings] = useState(getSettings);
  const [tracks,setTracks] = useState([]);
  const [id,setId] = useState(settings.id || '');
  const [speed,setSpeed] = useState(speeds.includes(settings.speed) ? settings.speed : 1);
  const [repeat,setRepeat] = useState(repeats.includes(settings.repeat) ? settings.repeat : '1');
  const [volume,setVolume] = useState(typeof settings.volume==='number' ? Math.max(0,Math.min(1,settings.volume)) : .75);
  const [open,setOpen] = useState(false);
  const [playing,setPlaying] = useState(false);
  const [position,setPosition] = useState(0);
  const [duration,setDuration] = useState(0);
  const [count,setCount] = useState(0);
  const [message,setMessage] = useState('');
  const [editorRaw,setEditorRaw] = useState(null);
  const [manual,setManual] = useState('');
  const [showEdit,setShowEdit] = useState(false);
  const [mode,setMode] = useState('both');
  const [source,setSource] = useState('auto');
  const [busy,setBusy] = useState(false);
  const [progress,setProgress] = useState('');
  const [full,setFull] = useState(false);
  const audio = useRef(null), autoPlay = useRef(false), finished = useRef(false), upload = useRef(null), lyricFile = useRef(null), currentLine = useRef(null);
  const track = tracks.find(t=>t.id===id);
  const rows = useMemo(()=>parseLyrics(track?.lyrics || ''),[track?.lyrics]);
  const active = activeLyric(rows,position);
  const activeTrackRef = useRef(track);
  activeTrackRef.current = track;
  const translating = useRef(false);
  const detectorRef = useRef(null);
  useEffect(()=>{
    let alive=true;
    loadTracks().then(list=>{
      if(!alive) return;
      list.sort((a,b)=>a.added-b.added); setTracks(list);
      setId(old=>list.some(t=>t.id===old)?old:(list[0]?.id||''));
    }).catch(()=>setMessage('Penyimpanan lokal tidak tersedia. Periksa pengaturan Chrome.'));
    return ()=>{ alive=false; };
  },[]);
  useEffect(()=>{
    try { localStorage.setItem(settingsKey,JSON.stringify({id,speed,repeat,volume})); } catch {}
  },[id,speed,repeat,volume]);
  useEffect(()=>{
    const el=audio.current; if(!el)return;
    setPosition(0);setDuration(0);setCount(0);setPlaying(false);finished.current=false;
    el.pause();el.removeAttribute('src');el.load();
    if(!track?.file)return;
    const url=URL.createObjectURL(track.file);
    el.src=url;el.playbackRate=speed;el.volume=volume;
    if(autoPlay.current){autoPlay.current=false;el.play().catch(()=>setMessage('Tekan Putar untuk memulai lagu.'));}
    return ()=>{el.pause(); el.removeAttribute('src');el.load();URL.revokeObjectURL(url);};
  // Only replace the audio source when the actual track changes.
  },[track?.id,track?.file]);
  useEffect(()=>{if(audio.current){audio.current.playbackRate=speed;audio.current.volume=volume;}},[speed,volume]);
  useEffect(()=>{if(track){setManual((track.translation||[]).join('\n'));setSource(track.source||'auto');}else{setManual('');setSource('auto');}},[track?.id,track?.lyrics,track?.translation,track?.source]);
  useEffect(()=>{if(active>=0 && open)currentLine.current?.scrollIntoView({block:'nearest',behavior:'smooth'});},[active,open,full]);

  async function updateTrack(updated) {
    setTracks(list=>list.map(t=>t.id===updated.id?updated:t));
    try {await saveTrack(updated);} catch {setMessage('Perubahan tidak tersimpan permanen. Ruang browser mungkin penuh.');}
  }
  async function addFiles(e) {
    const files=[...e.target.files];e.target.value='';if(!files.length)return;
    const added=[];
    for(const file of files){
      if(!file.type.startsWith('audio/')&&!/\.(mp3|wav|ogg|oga|m4a|aac|flac)$/i.test(file.name))continue;
      const item={id:crypto.randomUUID(),name:file.name.replace(/\.[^.]+$/,''),file,added:Date.now()+added.length,lyrics:'',translation:[],source:'auto'};
      let stored=true;try{await saveTrack(item);}catch{stored=false;}
      if(!stored)setMessage('Sebagian lagu hanya tersedia sampai halaman ditutup (penyimpanan penuh).');
      added.push(item);
    }
    if(!added.length){setMessage('Pilih file audio MP3, WAV atau OGG.');return;}
    setTracks(list=>[...list,...added]); if(!track)setId(added[0].id);setOpen(true);
  }
  function choose(newId,play=true) {
    if(newId===id){const el=audio.current;if(el){el.currentTime=0;setCount(0);finished.current=false;if(play)el.play().catch(()=>setMessage('Tekan Putar untuk memulai.'));}return;}
    autoPlay.current=play;setId(newId);setShowEdit(false);setEditorRaw(null);setMessage('');
  }
  async function remove(item) {
    if(item.id===id){autoPlay.current=false;setId(tracks.find(t=>t.id!==id)?.id||'');}
    setTracks(list=>list.filter(t=>t.id!==item.id));try{await deleteTrack(item.id);}catch{setMessage('Tidak dapat menghapus salinan dari penyimpanan browser.');}
  }
  function toggle() {
    const el=audio.current;if(!track||!el)return;
    if(!el.paused){el.pause();return;}
    if(finished.current){finished.current=false;setCount(0);el.currentTime=0;}
    el.play().catch(()=>setMessage('File audio tidak dapat diputar.'));
  }
  function step(delta) {
    if(!tracks.length)return;
    const index=tracks.findIndex(t=>t.id===id);
    choose(tracks[(index+delta+tracks.length)%tracks.length].id);
  }
  function onEnded() {
    const next=repeatAfterEnd(count,repeat);setCount(next.count);
    if(next.replay){audio.current.currentTime=0;audio.current.play().catch(()=>setMessage('Tekan Putar untuk melanjutkan.'));}
    else{finished.current=true;setPlaying(false);}
  }
  async function detect(text,withGesture=false) {
    if(!('LanguageDetector' in window))throw new Error('Deteksi tidak tersedia. Pilih bahasa asal secara manual.');
    const availability=await window.LanguageDetector.availability();
    if(availability==='unavailable')throw new Error('Deteksi bahasa tidak didukung. Pilih bahasa asal.');
    if(!detectorRef.current){
      if(availability!=='available'&&!withGesture)throw new Error('Klik Deteksi & Terjemahkan untuk mengunduh model bahasa.');
      detectorRef.current=await window.LanguageDetector.create({monitor(m){m.addEventListener('downloadprogress',e=>setProgress(`Model deteksi: ${Math.round(e.loaded*100)}%`));}});
    }
    const result=await detectorRef.current.detect(text.slice(0,2400));
    if(!result[0]||result[0].detectedLanguage==='und')throw new Error('Bahasa tidak terdeteksi. Pilih bahasa asal.');
    return result[0].detectedLanguage;
  }
  async function translate(item, selectedSource, gesture=false) {
    if(translating.current||!item)return;
    const lines=parseLyrics(item.lyrics);
    if(!lines.length)return;
    translating.current=true;setBusy(true);setProgress('Memeriksa bahasa…');setMessage('');
    let translator;
    try{
      const detected=selectedSource==='auto'?await detect(lines.map(r=>r.text).join('\n'),gesture):selectedSource;
      const lang=detected==='zh-Hant'?'zh-Hant':detected.split('-')[0];
      if(lang==='id'){await updateTrack({...item,source:'id',translation:lines.map(r=>r.text)});return;}
      if(!('Translator' in window))throw new Error('AI penerjemah belum tersedia di browser ini. Gunakan Chrome terbaru di Windows atau isi terjemahan manual.');
      const options={sourceLanguage:lang,targetLanguage:'id'};
      const availability=await window.Translator.availability(options);
      if(availability==='unavailable')throw new Error('Pasangan bahasa ini belum didukung oleh perangkat.');
      if(availability!=='available'&&!gesture){if(activeTrackRef.current?.id===item.id)setSource(lang);throw new Error('Model bahasa belum terpasang. Klik Deteksi & Terjemahkan.');}
      try{translator=await window.Translator.create({...options,monitor(m){m.addEventListener('downloadprogress',e=>setProgress(`Mengunduh model: ${Math.round(e.loaded*100)}%`));}});}
      catch(e){if(activeTrackRef.current?.id===item.id)setSource(lang);throw new Error('Klik Deteksi & Terjemahkan sekali lagi untuk mengaktifkan model bahasa ('+lang+').');}
      const cache=new Map(),translation=[];
      for(let i=0;i<lines.length;i++){
        const text=lines[i].text;
        if(!cache.has(text))cache.set(text,await translator.translate(text));
        translation.push(cache.get(text));setProgress(`Menerjemahkan ${i+1}/${lines.length} baris…`);
      }
      const latest=activeTrackRef.current;
      // Preserve edits and never reinsert a deleted track.
      if(latest?.id===item.id&&latest.lyrics!==item.lyrics)throw new Error('Lirik telah berubah. Terjemahkan ulang.');
      await updateTrack({...item,source:lang,translation});
      setMessage('Terjemahan tersimpan di perangkat.');
    }catch(e){setMessage(e.message||'Penerjemahan gagal. Gunakan terjemahan manual.');}
    finally{translator?.destroy();translating.current=false;setBusy(false);setProgress('');}
  }
  function seek(time) {
    if(!audio.current || !Number.isFinite(time)) return;
    const max = Number.isFinite(audio.current.duration) ? audio.current.duration : Number.MAX_SAFE_INTEGER;
    audio.current.currentTime = Math.min(max, Math.max(0,time));
    setPosition(audio.current.currentTime);
  }
  async function storeLyrics(raw) {
    if(!track||busy)return;
    const unchanged = JSON.stringify(parseLyrics(raw).map(r=>r.text)) === JSON.stringify(rows.map(r=>r.text));
    const reuse = unchanged && source === track.source && track.translation?.length === rows.length;
    const item={...track,lyrics:raw,translation:reuse?track.translation:[],source};
    await updateTrack(item);setEditorRaw(null);setShowEdit(false);
    if(raw.trim()&&!reuse)void translate(item,source,false);
  }
  async function importLyrics(e) {
    const f=e.target.files?.[0];e.target.value='';
    if(f&&track&&!busy)try{const raw=await f.text();if(activeTrackRef.current?.id===track.id)setEditorRaw(raw);}catch{setMessage('File lirik tidak dapat dibaca.');}
  }
  const lyricsView=<div className="space-y-2 min-h-20">
    {!rows.length?<p className="text-sm text-slate-400">Tambahkan lirik sendiri atau impor file LRC/TXT. LRC dengan timestamp akan mengikuti musik secara otomatis.</p>:rows.map((row,i)=><div key={i} ref={i===active?currentLine:null} className={`rounded-lg px-3 py-2 ${i===active?'bg-emerald-500/15 border border-emerald-500/30':'border border-transparent'}`}><button disabled={row.time===null} onClick={()=>{if(audio.current&&row.time!==null)audio.current.currentTime=row.time;}} className="text-left w-full disabled:cursor-default">{mode!=='translated'&&<p className={`text-sm whitespace-pre-wrap ${i===active?'text-emerald-200 font-semibold':'text-slate-200'}`}>{row.text}</p>}{mode!=='original'&&<p lang="id" className="text-xs text-slate-400 whitespace-pre-wrap">{track?.translation?.[i] || '—'}</p>}</button></div>)}
  </div>;
  return <aside className="fixed z-40 bottom-0 left-0 right-0 border-t border-slate-700 bg-[#11151c] shadow-2xl text-slate-100">
    <audio ref={audio} preload="metadata" onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={onEnded} onTimeUpdate={e=>setPosition(e.currentTarget.currentTime)} onLoadedMetadata={e=>setDuration(e.currentTarget.duration)} onError={()=>{if(track&&audio.current?.getAttribute('src'))setMessage('Format audio tidak didukung browser.');}} />
    <input ref={upload} type="file" hidden multiple accept="audio/*,.mp3,.wav,.ogg" onChange={addFiles}/>
    <input ref={lyricFile} type="file" hidden accept=".lrc,.txt,text/plain" onChange={importLyrics}/>
    {open&&<div className="max-w-6xl mx-auto max-h-[65dvh] overflow-y-auto p-3 sm:p-5 grid gap-4 md:grid-cols-[1fr_1.3fr]">
      <section className="space-y-3 min-w-0">
        <div className="flex justify-between items-center"><h2 className="font-semibold">Playlist</h2><button className={btn} onClick={()=>upload.current.click()}><Upload className="inline w-4 h-4 mr-2"/>Tambah lagu</button></div>
        <div className="max-h-40 overflow-y-auto space-y-1">{tracks.length?tracks.map(t=><div key={t.id} className={`flex items-center gap-1 rounded-lg ${t.id===id?'bg-emerald-500/15':'bg-slate-800/50'}`}><button className="text-sm text-left flex-1 min-w-0 truncate p-2" onClick={()=>choose(t.id)}>{t.name}</button><button className={iconBtn} aria-label={'Hapus '+t.name} disabled={busy} onClick={()=>remove(t)}><Trash2 className="w-4 h-4"/></button></div>):<p className="text-sm text-slate-400">Belum ada lagu. Unggah file audio dari perangkat Anda.</p>}</div>
        <div className="flex gap-2 flex-wrap items-center"><label className="text-xs text-slate-300">Kecepatan <select className={inputClass} value={speed} onChange={e=>setSpeed(Number(e.target.value))}>{speeds.map(v=><option key={v} value={v}>{v}x</option>)}</select></label><label className="text-xs text-slate-300">Pengulangan <select className={inputClass} value={repeat} onChange={e=>{setRepeat(e.target.value);setCount(0);}}>{repeats.map(v=><option key={v} value={v}>{v==='infinite'?'Terus-menerus':v+'x'}</option>)}</select></label><label className="flex items-center gap-2 text-xs"><Volume2 className="w-4 h-4"/><input aria-label="Volume" type="range" min="0" max="1" step=".01" value={volume} onChange={e=>setVolume(Number(e.target.value))} className="w-20 accent-emerald-500"/>{Math.round(volume*100)}%</label></div>
        <p className="text-xs text-slate-400">Pemutaran selesai: {count}{repeat!=='infinite'?'/'+repeat:''} • Lagu disimpan di browser ini.</p>
      </section>
      <section className="min-w-0 space-y-2">
        <div className="flex justify-between items-center gap-2 flex-wrap"><h2 className="font-semibold">Lirik & terjemahan</h2><div className="flex gap-1"><button className={btn} disabled={!track||busy} onClick={()=>setEditorRaw(track.lyrics||'')}>Editor LRC</button><button className={btn} disabled={!track||busy||!rows.length} onClick={()=>setShowEdit(v=>!v)}>Edit terjemahan</button><button className={btn} disabled={!track||busy} onClick={()=>lyricFile.current.click()}>LRC/TXT</button><button className={btn} onClick={()=>setFull(true)} disabled={!rows.length}>Perbesar</button></div></div>
        <div className="flex gap-2 flex-wrap"><select aria-label="Tampilan lirik" className={inputClass} value={mode} onChange={e=>setMode(e.target.value)}><option value="both">Asli + Indonesia</option><option value="original">Asli</option><option value="translated">Indonesia</option></select><select aria-label="Bahasa sumber" className={inputClass} value={source} onChange={e=>setSource(e.target.value)} disabled={busy}>{langs.map(([v,l])=><option value={v} key={v}>{l}</option>)}{!langs.some(([v])=>v===source)&&<option value={source}>{source}</option>}</select><button className={btn} disabled={!rows.length||busy} onClick={()=>translate(track,source,true)}><Languages className="inline w-4 h-4 mr-1"/>Deteksi & Terjemahkan</button></div>
        {busy&&<p role="status" className="text-xs text-emerald-300">{progress}</p>}
        {showEdit&&<div className="space-y-2"><textarea aria-label="Terjemahan manual, satu baris per baris lirik" className={inputClass+' w-full min-h-20'} placeholder="Terjemahan manual (satu baris per lirik)" value={manual} onChange={e=>setManual(e.target.value)}/><button className={btn} disabled={busy||!rows.length} onClick={()=>{const lines=manual.split(/\r?\n/);if(lines.length!==rows.length){setMessage('Jumlah baris terjemahan harus sama dengan lirik.');return;}updateTrack({...track,translation:lines});setShowEdit(false);}}>Simpan terjemahan manual</button></div>}
        {!full&&<div className="max-h-44 overflow-y-auto rounded-lg bg-[#0b0f15] p-2">{lyricsView}</div>}
      </section>
    </div>}
    {editorRaw!==null&&track&&<LrcEditor key={track.id} initialRaw={editorRaw} title={track.name} playing={playing} position={position} duration={duration} speed={speed} getPosition={()=>audio.current?.currentTime||0} onToggle={toggle} onSeek={seek} onSave={storeLyrics} onClose={()=>setEditorRaw(null)}/>}
    {full&&<div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-[#10141b] p-5 flex flex-col"><div className="flex justify-between items-center"><h2 className="font-semibold truncate">{track?.name} — Lirik</h2><button aria-label="Tutup lirik layar penuh" className={iconBtn} onClick={()=>setFull(false)}><X/></button></div><div className="overflow-y-auto flex-1 max-w-3xl mx-auto w-full mt-4">{lyricsView}</div></div>}
    <div className="max-w-6xl mx-auto px-3 py-2">
      {message&&<p role="status" className="text-xs text-amber-300 truncate" title={message}>{message}</p>}
      <div className="flex items-center gap-2 sm:gap-4">
        <button aria-label={open?'Minimalkan musik':'Buka musik'} className={iconBtn+' flex items-center gap-1'} onClick={()=>setOpen(v=>!v)}><Music className="w-5 h-5 text-emerald-400"/>{open?<ChevronDown className="w-4 h-4"/>:<ChevronUp className="w-4 h-4"/>}</button>
        <div className="min-w-0 flex-1"><p className="text-sm font-medium truncate">{track?.name||'Pemutar musik'}</p><p className="text-xs text-slate-400">{track?`${timeLabel(position)} / ${timeLabel(duration)} · ${speed}x`:'Tambahkan lagu dari perangkat'}</p></div>
        <button aria-label="Lagu sebelumnya" className={iconBtn} disabled={!track} onClick={()=>step(-1)}><SkipBack className="w-5 h-5"/></button>
        <button aria-label={playing?'Jeda':'Putar'} disabled={!track} onClick={toggle} className="rounded-full bg-emerald-500 text-slate-950 p-2 hover:bg-emerald-400 disabled:opacity-40">{playing?<Pause className="w-5 h-5"/>:<Play className="w-5 h-5"/>}</button>
        <button aria-label="Lagu berikutnya" className={iconBtn} disabled={!track} onClick={()=>step(1)}><SkipForward className="w-5 h-5"/></button>
        <button aria-label="Tambah lagu" className={iconBtn} onClick={()=>upload.current.click()}><Upload className="w-5 h-5"/></button>
      </div>
      <input type="range" aria-label="Posisi pemutaran" className="w-full h-2 accent-emerald-500" min="0" max={Number.isFinite(duration)?duration:0} step=".1" value={Math.min(position,Number.isFinite(duration)?duration:0)} disabled={!track||!duration} onChange={e=>{if(audio.current){audio.current.currentTime=Number(e.target.value);setPosition(Number(e.target.value));}}}/>
    </div>
  </aside>;
}
