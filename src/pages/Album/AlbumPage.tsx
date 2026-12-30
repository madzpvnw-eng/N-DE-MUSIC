import React, { useEffect, useState } from 'react';
import { Play, Shuffle, ArrowLeft, Disc } from 'lucide-react';
import { Album, Song } from '../../types';
import { musicService } from '../../services/musicService';
import { usePlayer } from '../../store/playerContext';
import { SongRow } from '../../components/SongRow/SongRow';
import { NavView } from '../../components/Sidebar/Sidebar';

interface AlbumPageProps {
  albumId: string;
  onNavigate: (view: NavView, param?: string) => void;
  onOpenAddToPlaylist: (song: Song) => void;
  onShowToast: (title: string, desc?: string, type?: 'success' | 'error' | 'info') => void;
}

export const AlbumPage: React.FC<AlbumPageProps> = ({
  albumId,
  onNavigate,
  onOpenAddToPlaylist,
  onShowToast,
}) => {
  const [album, setAlbum] = useState<Album | null>(null);
  const { playSong, toggleShuffle } = usePlayer();

  useEffect(() => {
    const fetchAlbum = async () => {
      const data = await musicService.getAlbum(albumId);
      setAlbum(data);
    };
    fetchAlbum();
  }, [albumId]);

  if (!album) {
    return (
      <div className="py-20 text-center text-white/40">
        <Disc className="w-10 h-10 mx-auto animate-spin opacity-40 mb-2 text-[#7ee8a8]" />
        <p className="text-xs uppercase tracking-widest font-bold">Loading album...</p>
      </div>
    );
  }

  const totalDuration = album.songs.reduce((acc, s) => acc + s.duration, 0);
  const totalMins = Math.floor(totalDuration / 60);

  const handlePlayAll = () => {
    if (album.songs.length > 0) {
      playSong(album.songs[0], album.songs);
    }
  };

  const handleShufflePlay = () => {
    if (album.songs.length > 0) {
      const randomIdx = Math.floor(Math.random() * album.songs.length);
      toggleShuffle();
      playSong(album.songs[randomIdx], album.songs);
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

      {/* Album Header Banner */}
      <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6 pb-6 border-b border-white/10">
        <img
          src={album.artwork}
          alt={album.title}
          className="w-48 h-48 sm:w-56 sm:h-56 rounded-2xl object-cover shadow-2xl border border-white/10 shrink-0 bg-[#222]"
        />
        <div className="space-y-2 text-center sm:text-left flex-1 min-w-0">
          <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-[#7ee8a8]">
            Album
          </span>
          <h1 className="text-3xl sm:text-5xl font-black uppercase text-white tracking-tight truncate">
            {album.title}
          </h1>
          <p className="text-xs sm:text-sm text-white/50 uppercase tracking-wider font-medium">
            <span
              onClick={() => onNavigate('artist', album.artist.id)}
              className="font-bold text-white hover:text-[#7ee8a8] cursor-pointer transition"
            >
              {album.artist.name}
            </span>{' '}
            • {album.year} • {album.songs.length} songs, approx {totalMins} min
          </p>

          <div className="flex items-center justify-center sm:justify-start gap-3 pt-4">
            <button
              onClick={handlePlayAll}
              className="flex items-center gap-2 rounded-xl bg-white text-black px-6 py-2.5 text-xs font-black uppercase tracking-wider shadow-lg hover:scale-105 active:scale-95 transition"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Play Album</span>
            </button>
            <button
              onClick={handleShufflePlay}
              className="flex items-center gap-2 rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white/80 hover:text-white hover:bg-white/10 transition"
            >
              <Shuffle className="w-4 h-4" />
              <span>Shuffle</span>
            </button>
          </div>
        </div>
      </div>

      {/* Song List */}
      <div className="space-y-1">
        {album.songs.map((song, i) => (
          <SongRow
            key={song.id}
            song={song}
            index={i}
            playlistContext={album.songs}
            onOpenAddToPlaylist={onOpenAddToPlaylist}
            onShowToast={onShowToast}
            onNavigateToArtist={(id) => onNavigate('artist', id)}
          />
        ))}
      </div>
    </div>
  );
};
