import React from 'react';
import { Play } from 'lucide-react';
import { Album } from '../../types';
import { usePlayer } from '../../store/playerContext';
import heroFallback from '../../assets/images/hero_music_studio_1798641929572.jpg';

interface AlbumCardProps {
  album: Album;
  onClick?: () => void;
}

export const AlbumCard: React.FC<AlbumCardProps> = ({ album, onClick }) => {
  const { playSong } = usePlayer();

  const handleQuickPlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (album.songs.length > 0) {
      playSong(album.songs[0], album.songs);
    }
  };

  return (
    <div
      onClick={onClick}
      className="group relative flex flex-col p-3 rounded-2xl bg-white/10 hover:bg-white/16 border border-white/10 transition-colors cursor-pointer"
    >
      <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-slate-800/60 mb-2.5 shadow-md">
        <img
          src={album.artwork || heroFallback}
          alt={album.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={(e) => {
            if (e.currentTarget.src !== heroFallback) e.currentTarget.src = heroFallback;
          }}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <button
          onClick={handleQuickPlay}
          className="absolute bottom-2.5 right-2.5 flex items-center justify-center w-9 h-9 rounded-full bg-white text-[#14252e] shadow-xl opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all hover:scale-105 active:scale-95"
          title="Play Album"
        >
          <Play className="w-4 h-4 fill-current translate-x-[1px]" />
        </button>
      </div>

      <div className="min-w-0">
        <h4 className="text-[13px] font-semibold text-white truncate">{album.title}</h4>
        <p className="text-[11px] text-white/55 truncate mt-0.5">
          {album.artist.name} · {album.year}
        </p>
      </div>
    </div>
  );
};
