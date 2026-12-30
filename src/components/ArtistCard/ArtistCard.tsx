import React from 'react';
import { Play, BadgeCheck } from 'lucide-react';
import { Artist } from '../../types';
import { usePlayer } from '../../store/playerContext';
import heroFallback from '../../assets/images/hero_music_studio_1798641929572.jpg';

interface ArtistCardProps {
  artist: Artist;
  onClick?: () => void;
}

export const ArtistCard: React.FC<ArtistCardProps> = ({ artist, onClick }) => {
  const { playSong } = usePlayer();

  const handleQuickPlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (artist.popularSongs.length > 0) {
      playSong(artist.popularSongs[0], artist.popularSongs);
    }
  };

  return (
    <div
      onClick={onClick}
      className="group relative flex flex-col items-center text-center p-3 rounded-2xl bg-white/10 hover:bg-white/16 border border-white/10 transition-colors cursor-pointer"
    >
      <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden bg-slate-800/60 mb-2.5 shadow-md">
        <img
          src={artist.avatar || heroFallback}
          alt={artist.name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={(e) => {
            if (e.currentTarget.src !== heroFallback) e.currentTarget.src = heroFallback;
          }}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <button
          onClick={handleQuickPlay}
          className="absolute bottom-1 right-1 flex items-center justify-center w-8 h-8 rounded-full bg-white text-[#14252e] shadow-xl opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all hover:scale-105 active:scale-95"
          title="Play Popular Songs"
        >
          <Play className="w-3.5 h-3.5 fill-current translate-x-[1px]" />
        </button>
      </div>

      <div className="w-full min-w-0">
        <h4 className="text-[13px] font-semibold text-white truncate flex items-center justify-center gap-1">
          <span className="truncate">{artist.name}</span>
          <BadgeCheck className="w-3.5 h-3.5 text-sky-300 shrink-0" />
        </h4>
        <p className="text-[11px] text-white/55 mt-0.5">Artist</p>
      </div>
    </div>
  );
};
