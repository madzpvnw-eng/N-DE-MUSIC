import React, { useState, useEffect } from 'react';
import { Play, Pause, BadgeCheck, Loader2, ChevronDown, Compass } from 'lucide-react';
import { Song, Album, Artist, Playlist } from '../../types';
import { musicService } from '../../services/musicService';
import { AUDIUS_GENRES } from '../../services/audiusMusicProvider';
import { SongRow } from '../../components/SongRow/SongRow';
import { AlbumCard } from '../../components/AlbumCard/AlbumCard';
import { ArtistCard } from '../../components/ArtistCard/ArtistCard';
import { usePlayer } from '../../store/playerContext';
import { NavView } from '../../components/Sidebar/Sidebar';
import heroMusicStudio from '../../assets/images/hero_music_studio_1798641929572.jpg';

interface HomePageProps {
  onNavigate: (view: NavView, param?: string) => void;
  onOpenAddToPlaylist: (song: Song) => void;
  onShowToast: (title: string, desc?: string, type?: 'success' | 'error' | 'info') => void;
}

const HOME_PAGE_SIZE = 12;

export const HomePage: React.FC<HomePageProps> = ({
  onNavigate,
  onOpenAddToPlaylist,
  onShowToast,
}) => {
  const { currentSong, isPlaying, playSong, togglePlay } = usePlayer();
  const [albums, setAlbums] = useState<Album[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [audiusTracks, setAudiusTracks] = useState<Song[]>([]);
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [isLoadingTracks, setIsLoadingTracks] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [hasMoreTracks, setHasMoreTracks] = useState<boolean>(true);

  useEffect(() => {
    const loadStaticCatalog = async () => {
      const [a, ar, p] = await Promise.all([
        musicService.getRecentAlbums(),
        musicService.getTopArtists(),
        musicService.getFeaturedPlaylists(),
      ]);
      setAlbums(a);
      setArtists(ar);
      setPlaylists(p);
    };
    loadStaticCatalog();
  }, []);

  useEffect(() => {
    let mounted = true;
    const loadTrending = async () => {
      setIsLoadingTracks(true);
      const tracks = await musicService.getAudiusTrending(HOME_PAGE_SIZE, 0, selectedGenre);
      if (mounted) {
        setAudiusTracks(tracks);
        setHasMoreTracks(tracks.length >= HOME_PAGE_SIZE);
        setIsLoadingTracks(false);
      }
    };
    loadTrending();
    return () => {
      mounted = false;
    };
  }, [selectedGenre]);

  const handleLoadMore = async () => {
    if (isLoadingMore || !hasMoreTracks) return;
    setIsLoadingMore(true);
    const nextTracks = await musicService.getAudiusTrending(
      HOME_PAGE_SIZE,
      audiusTracks.length,
      selectedGenre
    );
    setAudiusTracks((prev) => {
      const seen = new Set(prev.map((s) => s.id));
      const unique = nextTracks.filter((s) => !seen.has(s.id));
      return [...prev, ...unique];
    });
    setHasMoreTracks(nextTracks.length >= HOME_PAGE_SIZE);
    setIsLoadingMore(false);
  };

  const featuredTrack = audiusTracks[0] || null;
  const isHeroPlaying =
    featuredTrack && currentSong?.id === featuredTrack.id && isPlaying;

  const handlePlayAll = () => {
    if (!featuredTrack) return;
    if (currentSong?.id === featuredTrack.id) {
      togglePlay();
    } else {
      playSong(featuredTrack, audiusTracks);
    }
  };

  return (
    <div className="space-y-6 pb-6">
      {/* Apple-Style Featured Hero Banner */}
      <section className="relative overflow-hidden rounded-[22px] min-h-[210px] sm:min-h-[235px] flex items-end shadow-2xl border border-white/15">
        <img
          src={heroMusicStudio}
          alt="Featured music stream"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/15" />

        <div className="relative z-10 w-full p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-1.5 text-[12px] font-medium text-white/85">
              <BadgeCheck className="w-4 h-4 text-sky-400 shrink-0" />
              <span>{featuredTrack ? 'Featured Stream' : 'Live Audio Network'}</span>
            </div>
            <h1 className="text-3xl sm:text-[42px] font-bold tracking-tight text-white leading-[1.08] truncate">
              {featuredTrack ? featuredTrack.artist.name : 'Discover Music'}
            </h1>
            <p className="text-[12px] sm:text-[13px] text-white/75 truncate">
              {featuredTrack
                ? `${featuredTrack.title} · Audius Trending · Free full-length stream`
                : 'Stream trending music from Audius, YouTube, and your local library.'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => onNavigate('search')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/40 bg-white/10 hover:bg-white/20 backdrop-blur-md text-[12px] font-medium text-white transition whitespace-nowrap"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Discover</span>
            </button>

            <button
              onClick={handlePlayAll}
              disabled={!featuredTrack}
              className="w-11 h-11 rounded-full bg-white text-[#14252e] flex items-center justify-center shadow-xl hover:scale-105 active:scale-95 transition disabled:opacity-50"
              title={isHeroPlaying ? 'Pause' : 'Play Trending'}
            >
              {isHeroPlaying ? (
                <Pause className="w-5 h-5 fill-current" />
              ) : (
                <Play className="w-5 h-5 fill-current translate-x-[1px]" />
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Genre Segmented Bar + Track List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[17px] font-semibold tracking-tight text-white/95">
            Trending Tracks
          </h2>
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none max-w-full">
            {AUDIUS_GENRES.slice(0, 6).map((genre) => {
              const isActive = selectedGenre === genre;
              return (
                <button
                  key={genre}
                  onClick={() => setSelectedGenre(genre)}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium transition shrink-0 whitespace-nowrap ${
                    isActive
                      ? 'bg-white/90 text-[#14252e] shadow-sm'
                      : 'text-white/65 hover:text-white hover:bg-white/12'
                  }`}
                >
                  {genre}
                </button>
              );
            })}
          </div>
        </div>

        {isLoadingTracks ? (
          <div className="flex items-center justify-center py-12 text-white/65 gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#7ee8a8]" />
            <span className="text-xs font-medium">Loading trending tracks...</span>
          </div>
        ) : audiusTracks.length === 0 ? (
          <div className="text-center py-12 rounded-2xl apple-glass-card text-white/60 text-xs">
            No trending tracks found for {selectedGenre}. Try another genre.
          </div>
        ) : (
          <>
            <div className="space-y-0.5">
              {audiusTracks.map((song, i) => (
                <SongRow
                  key={song.id}
                  song={song}
                  index={i}
                  playlistContext={audiusTracks}
                  onOpenAddToPlaylist={onOpenAddToPlaylist}
                  onShowToast={onShowToast}
                  onNavigateToAlbum={(id) => onNavigate('album', id)}
                  onNavigateToArtist={(id) => onNavigate('artist', id)}
                />
              ))}
            </div>

            {hasMoreTracks && (
              <div className="pt-2 flex justify-center">
                <button
                  onClick={handleLoadMore}
                  disabled={isLoadingMore}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/12 hover:bg-white/20 border border-white/15 text-[12px] font-medium text-white transition disabled:opacity-50"
                >
                  {isLoadingMore ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7ee8a8]" />
                      <span>Loading...</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3.5 h-3.5" />
                      <span>Load more tracks</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Trending Playlists */}
      {playlists.length > 0 && (
        <section className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-semibold tracking-tight text-white/95">Playlists</h2>
            <button
              onClick={() => onNavigate('library-playlists')}
              className="text-[12px] font-medium text-white/60 hover:text-white transition"
            >
              See all
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {playlists.slice(0, 6).map((playlist) => (
              <div
                key={playlist.id}
                onClick={() => onNavigate('playlist', playlist.id)}
                className="group flex items-center gap-3 p-2.5 rounded-2xl bg-white/10 hover:bg-white/16 border border-white/10 transition cursor-pointer"
              >
                <img
                  src={playlist.coverUrl || heroMusicStudio}
                  alt={playlist.name}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    if (e.currentTarget.src !== heroMusicStudio) e.currentTarget.src = heroMusicStudio;
                  }}
                  className="w-12 h-12 rounded-xl object-cover shrink-0 bg-slate-800/60"
                />
                <div className="min-w-0 flex-1">
                  <h4 className="text-[13px] font-semibold text-white truncate">{playlist.name}</h4>
                  <p className="text-[11px] text-white/55 truncate">
                    {playlist.songs.length > 0 ? `${playlist.songs.length} songs` : 'Playlist'}
                  </p>
                </div>
                {playlist.songs.length > 0 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      playSong(playlist.songs[0], playlist.songs);
                    }}
                    className="w-8 h-8 rounded-full bg-white text-[#14252e] flex items-center justify-center opacity-0 group-hover:opacity-100 transition shrink-0 shadow"
                    title="Play Playlist"
                  >
                    <Play className="w-3.5 h-3.5 fill-current translate-x-[0.5px]" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Curated Albums */}
      <section className="space-y-3 pt-2">
        <h2 className="text-[17px] font-semibold tracking-tight text-white/95">Curated Albums</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {albums.map((album) => (
            <AlbumCard
              key={album.id}
              album={album}
              onClick={() => onNavigate('album', album.id)}
            />
          ))}
        </div>
      </section>

      {/* Curated Artists (shown below on smaller screens where RightPanel is hidden) */}
      <section className="lg:hidden space-y-3 pt-2">
        <h2 className="text-[17px] font-semibold tracking-tight text-white/95">Top Artists</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {artists.map((artist) => (
            <ArtistCard
              key={artist.id}
              artist={artist}
              onClick={() => onNavigate('artist', artist.id)}
            />
          ))}
        </div>
      </section>
    </div>
  );
};
