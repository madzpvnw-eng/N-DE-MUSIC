import React, { useEffect, useState } from 'react';
import { Play, ArrowLeft, Mic2, Disc, Users } from 'lucide-react';
import { Artist, Song } from '../../types';
import { musicService } from '../../services/musicService';
import { usePlayer } from '../../store/playerContext';
import { SongRow } from '../../components/SongRow/SongRow';
import { AlbumCard } from '../../components/AlbumCard/AlbumCard';
import { NavView } from '../../components/Sidebar/Sidebar';

interface ArtistPageProps {
  artistId: string;
  onNavigate: (view: NavView, param?: string) => void;
  onOpenAddToPlaylist: (song: Song) => void;
  onShowToast: (title: string, desc?: string, type?: 'success' | 'error' | 'info') => void;
}

export const ArtistPage: React.FC<ArtistPageProps> = ({
  artistId,
  onNavigate,
  onOpenAddToPlaylist,
  onShowToast,
}) => {
  const [artist, setArtist] = useState<Artist | null>(null);
  const { playSong } = usePlayer();

  useEffect(() => {
    const fetchArtist = async () => {
      const data = await musicService.getArtist(artistId);
      setArtist(data);
    };
    fetchArtist();
  }, [artistId]);

  if (!artist) {
    return (
      <div className="py-20 text-center text-white/40">
        <Mic2 className="w-10 h-10 mx-auto animate-pulse opacity-40 mb-2 text-[#7ee8a8]" />
        <p className="text-xs uppercase tracking-widest font-bold">Loading artist profile...</p>
      </div>
    );
  }

  const handlePlayPopular = () => {
    if (artist.popularSongs.length > 0) {
      playSong(artist.popularSongs[0], artist.popularSongs);
    }
  };

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-300">
      <button
        onClick={() => onNavigate('home')}
        className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-white/40 hover:text-white transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back</span>
      </button>

      {/* Artist Profile Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-white/10 via-white/5 to-transparent p-6 sm:p-10 border border-white/10 shadow-xl">
        <div className="flex flex-col sm:flex-row items-center gap-6 relative z-10">
          <img
            src={artist.avatar}
            alt={artist.name}
            className="w-36 h-36 sm:w-44 sm:h-44 rounded-full object-cover shadow-2xl border-4 border-white/10 shrink-0 bg-[#222]"
          />
          <div className="space-y-2 text-center sm:text-left flex-1">
            <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-[#7ee8a8]">
              Verified Artist
            </span>
            <h1 className="text-3xl sm:text-5xl font-black uppercase text-white tracking-tight">
              {artist.name}
            </h1>
            <p className="text-xs sm:text-sm text-white/60 max-w-xl leading-relaxed">
              {artist.bio}
            </p>
            {artist.monthlyListeners && (
              <p className="text-xs text-white/40 uppercase tracking-wider flex items-center justify-center sm:justify-start gap-1.5 pt-1 font-medium">
                <Users className="w-3.5 h-3.5 text-[#7ee8a8]" />
                <span>{artist.monthlyListeners.toLocaleString()} monthly listeners</span>
              </p>
            )}

            <div className="pt-4 flex justify-center sm:justify-start">
              <button
                onClick={handlePlayPopular}
                className="flex items-center gap-2 rounded-xl bg-white text-black px-6 py-2.5 text-xs font-black uppercase tracking-wider shadow-lg hover:scale-105 active:scale-95 transition"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Play Popular</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Popular Songs */}
      <section className="space-y-3">
        <h3 className="text-lg font-bold uppercase tracking-tight text-white">Popular Tracks</h3>
        <div className="space-y-1">
          {artist.popularSongs.map((song, i) => (
            <SongRow
              key={song.id}
              song={song}
              index={i}
              playlistContext={artist.popularSongs}
              onOpenAddToPlaylist={onOpenAddToPlaylist}
              onShowToast={onShowToast}
              onNavigateToAlbum={(id) => onNavigate('album', id)}
            />
          ))}
        </div>
      </section>

      {/* Albums */}
      {artist.albums && artist.albums.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Disc className="w-4 h-4 text-[#7ee8a8]" />
            <h3 className="text-lg font-bold uppercase tracking-tight text-white">Discography</h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {artist.albums.map((album) => (
              <AlbumCard
                key={album.id}
                album={album}
                onClick={() => onNavigate('album', album.id)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
