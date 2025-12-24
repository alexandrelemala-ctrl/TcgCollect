import React, { useState, useMemo, useEffect, useRef } from 'react';
import { AppView, Card, Language, TCGBlock, TCGSet, CatalogCard, Theme, SyncState, GradingReport } from './types';
import { CollectionStatsComp } from './components/CollectionStats';
import { CardItem } from './components/CardItem';
import { Scanner } from './components/Scanner';
import { getTCGHierarchy, getCardsInSet, performPreGrading, searchCardsByName } from './services/geminiService';

const BLOCK_THEMES: Record<string, { accent: string, glow: string, text: string, emblem: string }> = {
  "Wizards of the Coast": { 
    accent: "border-orange-500/60", glow: "bg-orange-500/10", text: "text-orange-600 dark:text-orange-400",
    emblem: "https://images.pokemontcg.io/base1/4.png" 
  },
  "Bloc EX": { 
    accent: "border-emerald-500/60", glow: "bg-emerald-500/10", text: "text-emerald-600 dark:text-emerald-400",
    emblem: "https://images.pokemontcg.io/ex6/105.png" 
  },
  "Bloc Diamant et Perle": { 
    accent: "border-blue-500/60", glow: "bg-blue-500/10", text: "text-blue-600 dark:text-blue-400",
    emblem: "https://images.pokemontcg.io/dp1/1.png" 
  },
  "Bloc Platine": { 
    accent: "border-indigo-500/60", glow: "bg-indigo-500/10", text: "text-indigo-600 dark:text-indigo-400",
    emblem: "https://images.pokemontcg.io/pl1/124.png" 
  },
  "Bloc HeartGold & SoulSilver": { 
    accent: "border-amber-500/60", glow: "bg-amber-500/10", text: "text-amber-600 dark:text-amber-400",
    emblem: "https://images.pokemontcg.io/hgss1/113.png" 
  },
  "Appel des légendes": { 
    accent: "border-sky-500/60", glow: "bg-sky-500/10", text: "text-sky-600 dark:text-sky-400",
    emblem: "https://images.pokemontcg.io/col1/SL10.png" 
  },
  "Noir et Blanc": { 
    accent: "border-slate-400/60", glow: "bg-slate-400/10", text: "text-slate-800 dark:text-slate-200",
    emblem: "https://images.pokemontcg.io/bw4/98.png" 
  },
  "XY": { 
    accent: "border-cyan-500/60", glow: "bg-cyan-500/10", text: "text-cyan-600 dark:text-cyan-400",
    emblem: "https://images.pokemontcg.io/xy12/11.png" 
  },
  "Méga évolution": { 
    accent: "border-purple-500/60", glow: "bg-purple-500/10", text: "text-purple-600 dark:text-purple-400",
    emblem: "https://images.pokemontcg.io/xy6/104.png" 
  },
  "Soleil et Lune": { 
    accent: "border-yellow-500/60", glow: "bg-yellow-500/10", text: "text-yellow-600 dark:text-yellow-400",
    emblem: "https://images.pokemontcg.io/sm3/150.png" 
  },
  "Epée et bouclier": { 
    accent: "border-indigo-600/60", glow: "bg-indigo-600/10", text: "text-indigo-600 dark:text-indigo-400",
    emblem: "https://images.pokemontcg.io/swsh7/215.png" 
  },
  "Écarlate et Violet": { 
    accent: "border-fuchsia-500/60", glow: "bg-fuchsia-500/10", text: "text-fuchsia-600 dark:text-fuchsia-400",
    emblem: "https://images.pokemontcg.io/sv8/201.png" 
  }
};

const MasterballLogo = () => (
  <div className="relative w-10 h-10 animate-float">
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-[0_4px_10px_rgba(37,99,235,0.4)]">
      <rect x="35" y="15" width="30" height="42" rx="2" fill="white" stroke="#2563eb" strokeWidth="2" transform="rotate(-15 35 15)" className="opacity-90" />
      <rect x="45" y="15" width="30" height="42" rx="2" fill="white" stroke="#2563eb" strokeWidth="2" transform="rotate(15 45 15)" className="opacity-90" />
      <rect x="35" y="10" width="30" height="42" rx="2" fill="white" stroke="#1d4ed8" strokeWidth="2" className="opacity-100" />
      <path d="M10 45C10 22.9086 27.9086 5 50 5C72.0914 5 90 22.9086 90 45H70C70 33.9543 61.0457 25 50 25C38.9543 25 30 33.9543 30 45H10Z" fill="url(#ball_top)" />
      <path d="M10 55C10 77.0914 27.9086 95 50 95C72.0914 95 90 77.0914 90 55H70C70 66.0457 61.0457 75 50 75C38.9543 75 30 66.0457 30 55H10Z" fill="white" />
      <text x="50" y="20" fontSize="12" fontWeight="900" fill="#67e8f9" textAnchor="middle" className="font-sans">M</text>
      <circle cx="50" cy="50" r="8" fill="white" stroke="#0f172a" strokeWidth="2" />
      <circle cx="50" cy="50" r="4" fill="#2563eb" />
      <defs>
        <linearGradient id="ball_top" x1="50" y1="5" x2="50" y2="45" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4338ca" />
          <stop offset="1" stopColor="#1e1b4b" />
        </linearGradient>
      </defs>
    </svg>
  </div>
);

const TRANSLATIONS = {
  [Language.FR]: {
    home: 'Accueil', explorer: 'Explorer', grading: 'Grading', collection: 'Portfolio',
    settings: 'Réglages', syncTitle: 'Cloud Sync', syncDesc: 'Synchronisez votre collection sur tous vos appareils.',
    generateId: 'Générer mon Code', enterId: 'J\'ai déjà un code', syncIdPlaceholder: 'TCG-XXXX-XXXX',
    connect: 'Connecter', totalValue: 'Valeur Totale', cardCount: 'Possédées', avgPrice: 'Prix Moyen',
    performance: 'Marché', backToSets: 'Extensions', backToBlocks: 'Blocs', backToList: 'Retour',
    scanInstructions: 'Cadrez la carte pour l\'identifier.', searchPlaceholder: 'Pikachu, Dracaufeu...',
    allRarities: 'Toutes', ownedProgress: 'Ma Collection', globalSearchPlaceholder: 'Rechercher une carte...',
    categories: 'Parcourir les Blocs'
  }
};

const useCloudSync = (collection: Card[], setCollection: (c: Card[]) => void) => {
  const [sync, setSync] = useState<SyncState>({
    syncId: localStorage.getItem('tcg_sync_id'),
    lastSync: localStorage.getItem('tcg_last_sync'),
    status: 'idle'
  });
  const syncTimeoutRef = useRef<any>(null);

  const fetchCollection = async (id: string) => {
    try {
      setSync(prev => ({ ...prev, status: 'syncing' }));
      const res = await fetch(`https://kvdb.io/8xGvXv5D7GqZ9W9q9Q9q/${id}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setCollection(data);
          const now = new Date().toISOString();
          setSync(prev => ({ ...prev, lastSync: now, status: 'success' }));
          localStorage.setItem('tcg_last_sync', now);
        }
      }
    } catch (e) { setSync(prev => ({ ...prev, status: 'error' })); }
  };

  const pushCollection = async (id: string, data: Card[]) => {
    try {
      setSync(prev => ({ ...prev, status: 'syncing' }));
      await fetch(`https://kvdb.io/8xGvXv5D7GqZ9W9q9Q9q/${id}`, { method: 'POST', body: JSON.stringify(data) });
      setSync(prev => ({ ...prev, lastSync: new Date().toISOString(), status: 'success' }));
    } catch (e) { setSync(prev => ({ ...prev, status: 'error' })); }
  };

  useEffect(() => {
    if (sync.syncId && collection.length > 0) {
      if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
      syncTimeoutRef.current = setTimeout(() => pushCollection(sync.syncId!, collection), 3000);
    }
  }, [collection, sync.syncId]);

  return { sync, setSync, fetchCollection };
};

const App: React.FC = () => {
  const [lang] = useState<Language>(Language.FR);
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('pokewealth_theme') as Theme) || 'dark');
  const [cardSize, setCardSize] = useState<'small' | 'medium' | 'large'>(() => (localStorage.getItem('pokewealth_card_size') as any) || 'medium');
  const [activeView, setActiveView] = useState<AppView>(AppView.DASHBOARD);
  const [collection, setCollection] = useState<Card[]>(() => {
    const saved = localStorage.getItem('pokewealth_collection');
    return saved ? JSON.parse(saved) : [];
  });
  
  const { sync, setSync, fetchCollection } = useCloudSync(collection, setCollection);
  const [tempSyncId, setTempSyncId] = useState('');
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [tcgHierarchy, setTcgHierarchy] = useState<TCGBlock[]>([]);
  const [selectedBlock, setSelectedBlock] = useState<TCGBlock | null>(null);
  const [selectedSet, setSelectedSet] = useState<TCGSet | null>(null);
  const [cardsInSet, setCardsInSet] = useState<CatalogCard[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedCatalogCard, setSelectedCatalogCard] = useState<CatalogCard | null>(null);
  const [globalSearchTerm, setGlobalSearchTerm] = useState('');
  const [globalSearchResults, setGlobalSearchResults] = useState<CatalogCard[]>([]);
  
  const cleanUrl = useMemo(() => {
    try {
      const url = new URL(window.location.href);
      // Nettoyage agressif pour éviter les doublons et paramètres de session
      return url.origin + url.pathname.replace(/\/$/, '');
    } catch (e) {
      return window.location.origin;
    }
  }, []);

  const isCloudEnv = window.location.hostname.includes('usercontent.goog');

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    localStorage.setItem('pokewealth_theme', theme);
  }, [theme]);

  useEffect(() => localStorage.setItem('pokewealth_collection', JSON.stringify(collection)), [collection]);
  
  useEffect(() => { 
    if (activeView === AppView.BROWSE && tcgHierarchy.length === 0) {
      getTCGHierarchy(lang).then(setTcgHierarchy);
    } 
  }, [activeView]);

  const handleGlobalSearch = async () => {
    if (!globalSearchTerm.trim()) return;
    setIsLoading(true);
    try {
      const results = await searchCardsByName(globalSearchTerm, lang);
      setGlobalSearchResults(results);
    } finally { setIsLoading(false); }
  };

  const isWizardSet = (setId: string) => {
    const wotcSetIds = ['basep', 'base1', 'base2', 'base3', 'base4', 'base5', 'gym1', 'gym2', 'neo1', 'neo2', 'neo3', 'neo4', 'base6', 'ecard1', 'ecard2', 'ecard3'];
    return wotcSetIds.includes(setId);
  };

  const checkWizardPermission = (setId: string) => {
    if (isWizardSet(setId)) {
      const pwd = prompt("ACCÈS SÉCURISÉ (Wizards) : Entrez le mot de passe 'TcgCollect' :");
      return pwd === "TcgCollect";
    }
    return true;
  };

  const handleAddCard = (catalogCard: CatalogCard) => {
    const setId = (catalogCard as any).setId || selectedSet?.id || "unknown";
    if (!checkWizardPermission(setId)) return;

    const existing = collection.find(c => c.number === catalogCard.number && c.setId === setId);
    if (existing) {
      setCollection(collection.map(c => c.id === existing.id ? { ...c, quantity: c.quantity + 1, lastUpdated: new Date().toISOString() } : c));
    } else {
      setCollection([{
        id: Math.random().toString(36).substr(2, 9),
        name: catalogCard.name,
        set: (catalogCard as any).set || selectedSet?.name || '',
        setId,
        block: '',
        number: catalogCard.number,
        rarity: catalogCard.rarity,
        imageUrl: catalogCard.imageUrl,
        marketPrice: catalogCard.marketPrice,
        lowPrice: catalogCard.marketPrice * 0.9,
        highPrice: catalogCard.marketPrice * 1.1,
        lastUpdated: new Date().toISOString(),
        quantity: 1,
        condition: 'NM',
        priceHistory: catalogCard.priceHistory
      }, ...collection]);
    }
  };

  const handleDeleteCard = (id: string) => {
    const card = collection.find(c => c.id === id);
    if (card && card.setId && !checkWizardPermission(card.setId)) return;
    setCollection(collection.filter(c => c.id !== id));
  };

  const handleGradingScan = async (base64: string) => {
    setIsScannerOpen(false);
    setActiveView(AppView.DASHBOARD);
    alert("Analyse de grading simulée lancée...");
  };

  const stats = useMemo(() => {
    const totalValue = collection.reduce((acc, card) => acc + (card.marketPrice * card.quantity), 0);
    return { totalValue, cardCount: collection.reduce((acc, card) => acc + card.quantity, 0) };
  }, [collection]);

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'TcgCollect Portfolio',
          text: 'Suis ma collection Pokémon sur mon appli !',
          url: cleanUrl,
        });
      } catch (err) {
        navigator.clipboard.writeText(cleanUrl);
        alert('Lien copié dans le presse-papier !');
      }
    } else {
      navigator.clipboard.writeText(cleanUrl);
      alert('Lien copié dans le presse-papier !');
    }
  };

  const NavBtn = ({ active, onClick, label, icon }: any) => (
    <button onClick={onClick} className={`flex-1 flex flex-col items-center justify-center h-full transition-all duration-300 ${active ? 'text-blue-500 scale-110' : 'text-slate-400 opacity-70 hover:opacity-100'}`}>
        <div className="mb-0.5">{icon}</div>
        <span className="text-[9px] font-black uppercase tracking-wider">{label}</span>
    </button>
  );

  const getGridCols = () => {
    if (cardSize === 'small') return 'grid-cols-3 md:grid-cols-5 lg:grid-cols-8';
    if (cardSize === 'medium') return 'grid-cols-2 md:grid-cols-4 lg:grid-cols-6';
    return 'grid-cols-1 md:grid-cols-3 lg:grid-cols-4';
  };

  const getOwnedQuantity = (number: string, setId?: string) => {
    return collection.filter(c => c.number === number && c.setId === setId).reduce((sum, item) => sum + item.quantity, 0);
  };

  return (
    <div className="min-h-screen pb-32 bg-slate-50 dark:bg-slate-950 transition-colors duration-500">
      <header className="sticky top-0 z-40 nav-glass px-6 py-3 flex justify-between items-center border-b border-white/5">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveView(AppView.DASHBOARD)}>
            <MasterballLogo />
            <h1 className="text-xl font-black tracking-tight gradient-text">TcgCollect</h1>
        </div>
        <div className="flex items-center gap-2">
            <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors">
                {theme === 'dark' ? <svg className="w-5 h-5 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707M16.243 17.657l.707.707M7.757 6.364l.707.707M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg> : <svg className="w-5 h-5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/></svg>}
            </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4">
        {activeView === AppView.DASHBOARD && (
          <div className="animate-in space-y-8">
            <CollectionStatsComp totalValue={stats.totalValue} cardCount={stats.cardCount} lang={lang} translations={{ totalValue: t.totalValue, cardCount: t.cardCount, avgPrice: t.avgPrice, performance: t.performance }} />
            <div className={`grid ${getGridCols()} gap-4`}>
              {collection.map(card => <CardItem key={card.id} card={card} size={cardSize} showDelete onDelete={handleDeleteCard} onClick={() => { setSelectedCatalogCard(card as any); setActiveView(AppView.CARD_DETAILS); }} />)}
              {collection.length === 0 && (
                <div className="col-span-full py-20 flex flex-col items-center opacity-30 text-center">
                    <svg className="w-20 h-20 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/></svg>
                    <p className="font-bold text-xl">Portfolio vide</p>
                    <p className="text-sm">Explorez pour ajouter vos premières cartes !</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeView === AppView.BROWSE && (
          <div className="animate-in space-y-6">
            <div className="relative max-w-2xl mx-auto">
              <input type="text" placeholder={t.globalSearchPlaceholder} value={globalSearchTerm} onChange={(e) => setGlobalSearchTerm(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleGlobalSearch()} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-full py-5 pl-14 pr-32 font-bold outline-none focus:ring-4 focus:ring-blue-500/20 shadow-xl" />
              <button onClick={handleGlobalSearch} className="absolute right-3 top-1/2 -translate-y-1/2 bg-blue-600 text-white px-6 py-2.5 rounded-full text-xs font-black uppercase hover:bg-blue-700 transition-all">Chercher</button>
            </div>
            {globalSearchResults.length > 0 && (
              <div className="space-y-4">
                <div className="flex justify-between items-center"><h3 className="text-xs font-black uppercase text-blue-500">Résultats</h3><button onClick={() => { setGlobalSearchResults([]); setGlobalSearchTerm(''); }} className="text-xs font-bold text-red-500">Effacer ×</button></div>
                <div className={`grid ${getGridCols()} gap-4`}>{globalSearchResults.map((c, i) => <CardItem key={i} card={{...c, quantity: getOwnedQuantity(c.number, (c as any).setId)} as any} size={cardSize} showAdd onAdd={handleAddCard} onClick={(card) => { setSelectedCatalogCard(card); setActiveView(AppView.CARD_DETAILS); }} />)}</div>
              </div>
            )}
            {!selectedBlock ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {tcgHierarchy.map((block) => {
                  const theme = BLOCK_THEMES[block.name] || BLOCK_THEMES["Écarlate et Violet"];
                  return (
                    <div key={block.name} onClick={() => setSelectedBlock(block)} className={`relative glass p-6 rounded-[32px] cursor-pointer hover:scale-[1.03] transition-all border-2 ${theme.accent} flex items-center min-h-[140px] overflow-hidden group`}>
                      <img src={theme.emblem} className="absolute -right-4 -bottom-8 w-40 opacity-[0.1] group-hover:opacity-20 transition-all grayscale group-hover:grayscale-0" alt="" />
                      <div className="relative z-10"><h3 className={`text-2xl font-black ${theme.text}`}>{block.name}</h3><p className="text-[11px] font-black opacity-60 uppercase">{block.sets.length} Extensions</p></div>
                    </div>
                  );
                })}
              </div>
            ) : !selectedSet ? (
              <div className="space-y-4">
                <button onClick={() => setSelectedBlock(null)} className="flex items-center gap-2 text-slate-500 font-black text-xs uppercase">← Retour</button>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {selectedBlock.sets.map(set => (
                    <div key={set.id} onClick={() => { setSelectedSet(set); setIsLoading(true); getCardsInSet(set.id, set.name, lang).then(c => { setCardsInSet(c); setIsLoading(false); }); }} className="glass p-5 rounded-[24px] flex items-center justify-between cursor-pointer hover:border-blue-500/50 group">
                      <div><p className="font-bold text-lg group-hover:text-blue-500 transition-colors">{set.name}</p><p className="text-[10px] opacity-50 uppercase font-black">{set.totalCards} cartes • {new Date(set.releaseDate).getFullYear()}</p></div>
                      <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-all">→</div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <button onClick={() => setSelectedSet(null)} className="flex items-center gap-2 text-blue-500 font-black text-xs uppercase">← Extensions</button>
                <h2 className="text-3xl font-black">{selectedSet.name}</h2>
                {isLoading ? <div className="flex flex-col items-center py-20 gap-4"><div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div><p className="text-[10px] font-black uppercase opacity-40 tracking-widest">Chargement...</p></div> : <div className={`grid ${getGridCols()} gap-4`}>{cardsInSet.map((c, i) => <CardItem key={i} card={{...c, quantity: getOwnedQuantity(c.number, selectedSet.id)} as any} size={cardSize} showAdd onAdd={handleAddCard} onClick={(card) => { setSelectedCatalogCard(card); setActiveView(AppView.CARD_DETAILS); }} />)}</div>}
              </div>
            )}
          </div>
        )}

        {activeView === AppView.SETTINGS && (
          <div className="animate-in max-w-2xl mx-auto space-y-12">
            <h2 className="text-4xl font-black mb-8">Réglages</h2>

            {/* DIAGNOSTIC SOS */}
            <div className="bg-red-500/10 border-2 border-red-500/40 p-8 rounded-[40px] space-y-6 shadow-2xl overflow-hidden relative">
               <div className="absolute top-0 right-0 p-4 opacity-10 rotate-12"><svg className="w-20 h-20" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg></div>
               <div className="relative z-10 space-y-2">
                  <h3 className="text-2xl font-black text-red-600 dark:text-red-400">SOS : Erreur 404 sur mobile ?</h3>
                  <p className="text-xs font-bold uppercase opacity-60">Le lien que vous utilisez est un "tunnel privé".</p>
               </div>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative z-10">
                  <div className="bg-white/40 dark:bg-black/40 p-5 rounded-3xl border border-white/10 text-xs">
                     <p className="font-black uppercase text-slate-500 mb-2">Pourquoi ?</p>
                     {isCloudEnv ? (
                        <p className="text-amber-600 font-bold">⚠️ Lien privé détecté. Pour que votre mobile accède aux données, utilisez le **Cloud Sync** ci-dessous.</p>
                     ) : (
                        <p className="text-emerald-600 font-bold">✓ Lien public détecté. La synchronisation devrait être fluide.</p>
                     )}
                  </div>
                  <div className="bg-white/40 dark:bg-black/40 p-5 rounded-3xl border border-white/10 text-xs space-y-3">
                     <p className="font-black uppercase text-slate-500">Comment faire ?</p>
                     <p>Copiez l'URL propre ou utilisez le QR Code sur votre mobile.</p>
                     <button onClick={handleNativeShare} className="w-full py-3 bg-red-600 text-white font-black text-[10px] uppercase rounded-xl hover:bg-red-700 transition-all">Partager Link Propre</button>
                  </div>
               </div>
               <div className="p-4 bg-black/5 rounded-2xl text-[10px] font-mono break-all opacity-50">URL Actuelle : {cleanUrl}</div>
            </div>

            {/* ACCÈS MOBILE */}
            <div className="glass-panel p-10 rounded-[48px] border border-blue-500/30 bg-white dark:bg-slate-900 shadow-2xl flex flex-col items-center space-y-8">
               <div className="text-center space-y-2">
                  <span className="px-5 py-2 bg-blue-600 text-white text-[11px] font-black rounded-full uppercase tracking-widest">Connecter Mobile</span>
                  <h3 className="text-3xl font-black">Scanner l'appli</h3>
               </div>
               <div className="bg-white p-6 rounded-[40px] shadow-2xl border-4 border-blue-500/10 transition-transform hover:scale-105 duration-500">
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(cleanUrl)}&bgcolor=ffffff&color=000000&margin=2&format=png&ecc=H`} 
                    alt="QR Code" 
                    className="w-56 h-56 md:w-72 md:h-72"
                  />
               </div>
               <p className="text-center text-xs font-bold opacity-50 max-w-xs">Une fois sur mobile, n'oubliez pas d'utiliser votre **Code Cloud Sync** pour récupérer votre collection !</p>
            </div>

            {/* CLOUD SYNC */}
            <div className="glass-panel p-8 rounded-[40px] border border-white/5 shadow-xl relative overflow-hidden group">
              <h3 className="text-2xl font-black mb-2">{t.syncTitle}</h3>
              <p className="text-sm opacity-60 mb-8">{t.syncDesc}</p>
              {sync.syncId ? (
                <div className="space-y-6">
                  <div className="bg-slate-900/50 p-6 rounded-2xl text-center border border-white/5">
                    <p className="text-xs font-black text-blue-500 mb-2 uppercase tracking-tighter">Votre Code Unique</p>
                    <p className="text-4xl font-mono font-black text-white tracking-widest">{sync.syncId}</p>
                  </div>
                  <div className="flex flex-col gap-2 text-center">
                    <p className="text-[10px] font-bold opacity-40">Dernière Sync : {sync.lastSync ? new Date(sync.lastSync).toLocaleString() : 'En cours...'}</p>
                    <button onClick={() => { setSync({ syncId: null, lastSync: null, status: 'idle' }); localStorage.removeItem('tcg_sync_id'); }} className="w-full py-4 text-red-500 font-bold hover:bg-red-500/5 rounded-2xl transition-all">Déconnecter ce compte</button>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <button onClick={() => { const id = "TCG-" + Math.random().toString(36).substr(2,4).toUpperCase() + "-" + Math.random().toString(36).substr(2,4).toUpperCase(); setSync(prev => ({ ...prev, syncId: id })); localStorage.setItem('tcg_sync_id', id); }} className="w-full py-4 bg-blue-600 text-white font-black rounded-2xl shadow-lg hover:bg-blue-700 transition-all">Créer un nouveau Code Sync</button>
                  <div className="relative flex items-center gap-4"><div className="h-px flex-1 bg-white/10"></div><span className="text-[10px] font-black opacity-30">Ou</span><div className="h-px flex-1 bg-white/10"></div></div>
                  <div className="space-y-4">
                    <input type="text" placeholder={t.syncIdPlaceholder} onChange={(e) => setTempSyncId(e.target.value.toUpperCase())} className="w-full bg-slate-900/50 border border-white/10 p-5 rounded-2xl text-center font-mono font-bold outline-none focus:ring-2 focus:ring-blue-500 transition-all" />
                    <button onClick={() => { if (tempSyncId.trim()) { setSync(prev => ({ ...prev, syncId: tempSyncId.trim() })); localStorage.setItem('tcg_sync_id', tempSyncId.trim()); fetchCollection(tempSyncId.trim()); } }} className="w-full py-4 glass text-white font-black rounded-2xl hover:bg-white/5 transition-all">Restaurer un Portfolio Existant</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeView === AppView.CARD_DETAILS && selectedCatalogCard && (
          <div className="animate-in max-w-4xl mx-auto space-y-6">
            <button onClick={() => setActiveView(AppView.BROWSE)} className="text-slate-500 font-bold text-xs uppercase">← Retour</button>
            <div className="glass-panel p-8 rounded-[40px] flex flex-col md:flex-row gap-8 shadow-2xl border border-white/5 overflow-hidden">
              <div className="w-64 aspect-[2/3] mx-auto md:mx-0 shadow-2xl rounded-2xl overflow-hidden border border-white/10"><img src={selectedCatalogCard.imageUrl} className="w-full h-full object-cover" alt="" /></div>
              <div className="flex-1 space-y-6">
                <div><h2 className="text-4xl font-black">{selectedCatalogCard.name}</h2><p className="font-bold opacity-50">{selectedCatalogCard.rarity} • #{selectedCatalogCard.number}</p></div>
                <div className="bg-blue-600/10 p-6 rounded-3xl border border-blue-500/20"><p className="text-xs font-black text-blue-500 uppercase mb-1">Cote Marché</p><p className="text-5xl font-black text-blue-600 tracking-tighter">{selectedCatalogCard.marketPrice.toFixed(2)} €</p></div>
                <button onClick={() => { handleAddCard(selectedCatalogCard); alert('Ajouté !'); }} className="w-full bg-blue-600 text-white font-black py-5 rounded-[24px] shadow-xl hover:bg-blue-700 active:scale-95 transition-all flex items-center justify-center gap-2">Ajouter au Portfolio</button>
              </div>
            </div>
          </div>
        )}
      </main>

      <nav className="fixed bottom-6 left-4 right-4 h-20 nav-glass rounded-[2rem] flex items-center justify-between px-6 z-40 border border-white/10 shadow-2xl">
        <NavBtn active={activeView === AppView.DASHBOARD} onClick={() => setActiveView(AppView.DASHBOARD)} label={t.home} icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>} />
        <NavBtn active={activeView === AppView.BROWSE} onClick={() => { setSelectedBlock(null); setSelectedSet(null); setGlobalSearchResults([]); setActiveView(AppView.BROWSE); }} label={t.explorer} icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>} />
        <div className="w-16"></div>
        <NavBtn active={activeView === AppView.GRADING_PROCESS} onClick={() => { setIsScannerOpen(true); }} label={t.grading} icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>} />
        <NavBtn active={activeView === AppView.SETTINGS} onClick={() => setActiveView(AppView.SETTINGS)} label={t.settings} icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>} />
      </nav>

      <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50">
        <button onClick={() => { setIsScannerOpen(true); }} className="w-16 h-16 rounded-full bg-blue-600 text-white shadow-2xl flex items-center justify-center border-4 border-slate-50 dark:border-slate-950 hover:scale-110 active:scale-90 transition-all">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" strokeWidth="3" strokeLinecap="round"/></svg>
        </button>
      </div>

      {isScannerOpen && <Scanner onScanComplete={activeView === AppView.GRADING_PROCESS ? handleGradingScan : (data) => { setIsScannerOpen(false); setSelectedCatalogCard(data); setActiveView(AppView.CARD_DETAILS); }} onClose={() => setIsScannerOpen(false)} lang={lang} instructions={activeView === AppView.GRADING_PROCESS ? "Scannez la carte pour analyse de grading" : t.scanInstructions} mode={activeView === AppView.GRADING_PROCESS ? "raw" : "identify"} />}
    </div>
  );
};

export default App;