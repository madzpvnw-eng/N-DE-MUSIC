import React, { useState, useEffect } from 'react';
import { Search, X, Music2, Disc, Mic2, ListMusic, Globe, Cloud, Sparkles, Loader2, ChevronDown, Youtube, AlertCircle } from 'lucide-react';
import { SearchResults, Song } from '../../types';
import { musicService } from '../../services/musicService';
import { AUDIUS_GENRES } from '../../services/audiusMusicProvider';
import { SongRow } from '../../components/SongRow/SongRow';
import { AlbumCard } from '../../components/AlbumCard/AlbumCard';
import { ArtistCard } from '../../components/ArtistCard/ArtistCard';
import { NavView } from '../../components/Sidebar/Sidebar';

interface SearchPageProps {
  initialQuery?: string;
  onNavigate: (view: NavView, param?: string) => void;
  onOpenAddToPlaylist: (song: Song) => void;
  onShowToast: (title: string, desc?: string, type?: 'success' | 'error' | 'info') => void;
}

const GENRE_CARDS = [
  { name: 'Lo-Fi Chill', color: 'from-slate-600/80 to-slate-800/80', query: 'lo-fi' },
  { name: 'Synthwave', color: 'from-indigo-600/80 to-slate-800/80', query: 'synthwave' },
  { name: 'Electronic', color: 'from-cyan-700/80 to-slate-900/80', query: 'electronic' },
  { name: 'Deep Ambient', color: 'from-teal-700/80 to-emerald-900/80', query: 'ambient' },
  { name: 'Acoustic', color: 'from-sky-700/80 to-slate-900/80', query: 'acoustic' },
  { name: 'Midnight Jazz', color: 'from-blue-800/80 to-slate-900/80', query: 'jazz' },
];

const TRENDING_PAGE_SIZE = 12;
const SEARCH_PAGE_SIZE = 25;

export const SearchPage: React.FC<SearchPageProps> = ({
  initialQuery = '',
  onNavigate,
  onOpenAddToPlaylist,
  onShowToast,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [activeFilter, setActiveFilter] = useState<'all' | 'songs' | 'albums' | 'artists' | 'playlists'>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'youtube' | 'audius' | 'demo' | 'local'>('all');
  const [results, setResults] = useState<SearchResults>({ songs: [], albums: [], artists: [], playlists: [] });
  const [isSearching, setIsSearching] = useState(false);
  const [youtubeConfigured, setYoutubeConfigured] = useState<boolean | null>(null);
  const [youtubeError, setYoutubeError] = useState<string | null>(null);

  // Audius Trending state with genre filter + pagination
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [audiusTrending, setAudiusTrending] = useState<Song[]>([]);
  const [isLoadingTrending, setIsLoadingTrending] = useState(false);
  const [isLoadingMoreTrending, setIsLoadingMoreTrending] = useState(false);
  const [hasMoreTrending, setHasMoreTrending] = useState(true);

  // Search results Load More pagination
  const [isLoadingMoreResults, setIsLoadingMoreResults] = useState(false);
  const [hasMoreResults, setHasMoreResults] = useState(false);

  useEffect(() => {
    let mounted = true;
    musicService.getYouTubeStatus(true).then((configured) => {
      if (mounted) {
        setYoutubeConfigured(configured);
        if (configured) setSourceFilter('youtube');
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    const loadTrending = async () => {
      setIsLoadingTrending(true);
      const tracks = await musicService.getAudiusTrending(TRENDING_PAGE_SIZE, 0, selectedGenre);
      if (mounted) {
        setAudiusTrending(tracks);
        setHasMoreTrending(tracks.length >= TRENDING_PAGE_SIZE);
        setIsLoadingTrending(false);
      }
    };
    loadTrending();
    return () => {
      mounted = false;
    };
  }, [selectedGenre]);

  useEffect(() => {
    if (!query.trim()) {
      setResults({ songs: [], albums: [], artists: [], playlists: [] });
      setHasMoreResults(false);
      setIsSearching(false);
      return;
    }

    let isCurrent = true;
    const handleSearch = async () => {
      setIsSearching(true);
      setYoutubeError(null);
      const res = await musicService.search(query, activeFilter, sourceFilter);
      if (isCurrent) {
        setResults(res);
        const supportsMore =
          (sourceFilter === 'audius' || sourceFilter === 'all') &&
          (activeFilter === 'all' || activeFilter === 'songs') &&
          res.songs.filter((s) => s.source === 'audius').length >= SEARCH_PAGE_SIZE;
        setHasMoreResults(supportsMore);
        const ytErr = musicService.getYouTubeLastError();
        if (ytErr.message && (sourceFilter === 'youtube' || ytErr.code === 'QUOTA_EXCEEDED')) {
          setYoutubeError(ytErr.message);
        }
        setIsSearching(false);
      }
    };

    const timer = setTimeout(() => {
      handleSearch();
    }, 250);

    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [query, activeFilter, sourceFilter]);

  const handleLoadMoreTrending = async () => {
    if (isLoadingMoreTrending || !hasMoreTrending) return;
    setIsLoadingMoreTrending(true);
    const nextTracks = await musicService.getAudiusTrending(
      TRENDING_PAGE_SIZE,
      audiusTrending.length,
      selectedGenre
    );
    setAudiusTrending((prev) => {
      const seen = new Set(prev.map((s) => s.id));
      return [...prev, ...nextTracks.filter((s) => !seen.has(s.id))];
    });
    setHasMoreTrending(nextTracks.length >= TRENDING_PAGE_SIZE);
    setIsLoadingMoreTrending(false);
  };

  const handleLoadMoreResults = async () => {
    if (isLoadingMoreResults || !hasMoreResults || !query.trim()) return;
    setIsLoadingMoreResults(true);
    const audiusCount = results.songs.filter((s) => s.source === 'audius').length;
    const nextTracks = await musicService.searchAudiusTracks(query, SEARCH_PAGE_SIZE, audiusCount);
    setResults((prev) => {
      const seen = new Set(prev.songs.map((s) => s.id));
      const unique = nextTracks.filter((s) => !seen.has(s.id));
      return {
        ...prev,
        songs: [...prev.songs, ...unique],
      };
    });
    setHasMoreResults(nextTracks.length >= SEARCH_PAGE_SIZE);
    setIsLoadingMoreResults(false);
  };

  const hasResults =
    results.songs.length > 0 ||
    results.albums.length > 0 ||
    results.artists.length > 0 ||
    results.playlists.length > 0;

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Search Bar Input */}
      <div className="relative max-w-2xl">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search songs, artists, or viral tracks (YouTube & Audius)..."
          className="w-full rounded-2xl bg-white/5 border border-white/10 pl-12 pr-10 py-3.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-[#7ee8a8] focus:bg-white/10 shadow-xl transition"
          autoFocus
        />
        <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center gap-2">
          {isSearching && <Loader2 className="w-4 h-4 text-[#7ee8a8] animate-spin" />}
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 rounded-lg text-white/40 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Filter Row: Source Providers & Content Types */}
      <div className="space-y-3">
        {/* Source Provider Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest shrink-0 mr-1">Source:</span>
          {(
            [
              { id: 'all', label: 'All Sources', icon: Globe },
              { id: 'youtube', label: 'YouTube API', icon: Youtube },
              { id: 'audius', label: 'Audius Cloud', icon: Cloud },
              { id: 'demo', label: 'Curated NØDE', icon: Disc },
              { id: 'local', label: 'Local Files', icon: Music2 },
            ] as const
          ).map((src) => {
            const Icon = src.icon;
            const isSelected = sourceFilter === src.id;
            return (
              <button
                key={src.id}
                onClick={() => setSourceFilter(src.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition shrink-0 ${
                  isSelected
                    ? 'bg-[#7ee8a8] text-black shadow-lg shadow-[#7ee8a8]/20'
                    : 'bg-white/5 border border-white/5 text-white/50 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{src.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Type Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {(['all', 'songs', 'albums', 'artists', 'playlists'] as const).map((filter) => (
            <button
              key={filter}
              onClick={() => setActiveFilter(filter)}
              className={`px-3 py-1 rounded-lg text-[11px] font-black uppercase tracking-wider transition shrink-0 ${
                activeFilter === filter
                  ? 'bg-white text-black shadow-md shadow-white/10'
                  : 'bg-white/5 border border-white/5 text-white/40 hover:text-white'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {/* YouTube Setup / Error Notice */}
      {sourceFilter === 'youtube' && youtubeConfigured === false && (
        <div className="flex items-start gap-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 text-xs text-amber-200 max-w-2xl">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold uppercase tracking-wide text-amber-300">
              YOUTUBE_API_KEY belum terdeteksi
            </p>
            <p className="text-amber-100/80 leading-relaxed">
              Tambahkan API Key YouTube Data API v3 Anda di panel Secrets dengan nama <span className="font-mono font-bold text-white">YOUTUBE_API_KEY</span>, lalu refresh halaman ini.
            </p>
          </div>
        </div>
      )}

      {youtubeError && !(sourceFilter === 'youtube' && youtubeConfigured === false) && (
        <div className="flex items-start gap-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 p-4 text-xs text-rose-200 max-w-2xl">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <p>{youtubeError}</p>
        </div>
      )}

      {/* Genre Exploration & Audius Trending (Shown when search query is empty) */}
      {!query.trim() && (
        <div className="space-y-8 pt-2">
          {/* Genre Explorer */}
          <section className="space-y-4">
            <h3 className="text-xs font-bold text-white/40 uppercase tracking-[0.15em]">Browse Moods & Genres</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {GENRE_CARDS.map((card) => (
                <div
                  key={card.name}
                  onClick={() => setQuery(card.query)}
                  className={`relative h-24 rounded-2xl p-4 bg-gradient-to-br ${card.color} border border-white/10 shadow-lg cursor-pointer hover:scale-[1.02] active:scale-95 transition-all overflow-hidden`}
                >
                  <h4 className="text-sm font-black uppercase tracking-tight text-white">{card.name}</h4>
                  <div className="absolute -bottom-2 -right-2 opacity-20 text-white">
                    <Music2 className="w-16 h-16" />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Trending from Audius Cloud with Genre Pills & Load More */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#7ee8a8]" />
                <h3 className="text-lg font-bold uppercase tracking-tight text-white">
                  Trending on Audius
                </h3>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20 font-mono font-bold uppercase">
                Live Full Stream
              </span>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {AUDIUS_GENRES.map((genre) => (
                <button
                  key={genre}
                  onClick={() => setSelectedGenre(genre)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider transition shrink-0 ${
                    selectedGenre === genre
                      ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                      : 'bg-white/5 border border-white/5 text-white/40 hover:text-white'
                  }`}
                >
                  {genre}
                </button>
              ))}
            </div>

            {isLoadingTrending ? (
              <div className="flex items-center justify-center py-10 text-white/40 gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#7ee8a8]" />
                <span className="text-xs font-bold uppercase tracking-wider">Loading trending...</span>
              </div>
            ) : audiusTrending.length > 0 ? (
              <>
                <div className="space-y-1">
                  {audiusTrending.map((song, i) => (
                    <SongRow
                      key={song.id}
                      song={song}
                      index={i}
                      playlistContext={audiusTrending}
                      onOpenAddToPlaylist={onOpenAddToPlaylist}
                      onShowToast={onShowToast}
                      onNavigateToAlbum={(id) => onNavigate('album', id)}
                      onNavigateToArtist={(id) => onNavigate('artist', id)}
                    />
                  ))}
                </div>

                {hasMoreTrending && (
                  <div className="pt-2 flex justify-center">
                    <button
                      onClick={handleLoadMoreTrending}
                      disabled={isLoadingMoreTrending}
                      className="flex items-center gap-2 px-5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold uppercase tracking-wider text-white transition disabled:opacity-50"
                    >
                      {isLoadingMoreTrending ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7ee8a8]" />
                          <span>Loading...</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-3.5 h-3.5 text-[#7ee8a8]" />
                          <span>Load More Trending</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-10 text-white/40 text-xs uppercase font-bold tracking-wider">
                No tracks available for {selectedGenre}.
              </div>
            )}
          </section>
        </div>
      )}

      {/* Search Results */}
      {query.trim() && (
        <div className="space-y-8">
          {!hasResults && !isSearching && (
            <div className="text-center py-16 text-white/40 space-y-2">
              <Search className="w-10 h-10 mx-auto opacity-30 stroke-1" />
              <p className="text-sm font-bold uppercase tracking-wide">No results found for &ldquo;{query}&rdquo;</p>
              <p className="text-xs text-white/30">
                Try genres like &quot;lo-fi&quot;, &quot;techno&quot;, &quot;house&quot;, &quot;synthwave&quot;, or artists on Audius.
              </p>
            </div>
          )}

          {/* Songs Section */}
          {results.songs.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Music2 className="w-4 h-4 text-[#7ee8a8]" />
                  <h3 className="text-lg font-bold uppercase tracking-tight text-white">Songs ({results.songs.length})</h3>
                </div>
                <span className="text-xs text-white/40 uppercase tracking-wider font-bold">
                  {sourceFilter === 'youtube'
                    ? 'Official YouTube Player'
                    : sourceFilter === 'audius'
                      ? 'Audius API Streams'
                      : 'YouTube & Audius Ready'}
                </span>
              </div>
              <div className="space-y-1">
                {results.songs.map((song, i) => (
                  <SongRow
                    key={song.id}
                    song={song}
                    index={i}
                    playlistContext={results.songs}
                    onOpenAddToPlaylist={onOpenAddToPlaylist}
                    onShowToast={onShowToast}
                    onNavigateToAlbum={(id) => onNavigate('album', id)}
                    onNavigateToArtist={(id) => onNavigate('artist', id)}
                  />
                ))}
              </div>

              {hasMoreResults && (
                <div className="pt-2 flex justify-center">
                  <button
                    onClick={handleLoadMoreResults}
                    disabled={isLoadingMoreResults}
                    className="flex items-center gap-2 px-5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold uppercase tracking-wider text-white transition disabled:opacity-50"
                  >
                    {isLoadingMoreResults ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7ee8a8]" />
                        <span>Loading...</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3.5 h-3.5 text-[#7ee8a8]" />
                        <span>Load More Songs</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Albums Section */}
          {results.albums.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Disc className="w-4 h-4 text-[#7ee8a8]" />
                <h3 className="text-lg font-bold uppercase tracking-tight text-white">Albums ({results.albums.length})</h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {results.albums.map((album) => (
                  <AlbumCard
                    key={album.id}
                    album={album}
                    onClick={() => onNavigate('album', album.id)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Artists Section */}
          {results.artists.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Mic2 className="w-4 h-4 text-[#7ee8a8]" />
                <h3 className="text-lg font-bold uppercase tracking-tight text-white">Artists ({results.artists.length})</h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {results.artists.map((artist) => (
                  <ArtistCard
                    key={artist.id}
                    artist={artist}
                    onClick={() => onNavigate('artist', artist.id)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Playlists Section */}
          {results.playlists.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <ListMusic className="w-4 h-4 text-[#7ee8a8]" />
                <h3 className="text-lg font-bold uppercase tracking-tight text-white">Playlists ({results.playlists.length})</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {results.playlists.map((playlist) => (
                  <div
                    key={playlist.id}
                    onClick={() => onNavigate('playlist', playlist.id)}
                    className="flex items-center gap-3.5 p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 cursor-pointer transition-colors shadow-md"
                  >
                    <img
                      src={playlist.coverUrl}
                      alt={playlist.name}
                      className="w-14 h-14 rounded-lg object-cover bg-[#222]"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white uppercase tracking-tight truncate">{playlist.name}</p>
                      <p className="text-xs text-white/40 italic mt-0.5">
                        {playlist.songs.length > 0 ? `${playlist.songs.length} songs` : 'Audius Playlist'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
