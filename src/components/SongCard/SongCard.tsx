import React from 'react';
import { Play, Pause } from 'lucide-react';
import { Song } from '../../types';
import { usePlayer } from '../../store/playerContext';

interface SongCardProps {
  song: Song;
  playlistContext?: Song[];
}

export const SongCard: React.FC<SongCardProps> = ({ song, playlistContext }) => {
  const { currentSong, isPlaying, playSong, togglePlay } = usePlayer();
  const isCurrent = currentSong?.id === song.id;

  const handleClick = () => {
    if (isCurrent) {
      togglePlay();
    } else {
      playSong(song, playlistContext);
    }
  };

  return (
    <div
      onClick={handleClick}
      className="group relative flex flex-col p-3 rounded-2xl bg-[#121622]/60 hover:bg-[#181e2e] border border-slate-800/60 hover:border-slate-700/80 transition-all duration-300 cursor-pointer shadow-lg hover:shadow-emerald-950/20"
    >
      <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-slate-800 mb-3 shadow-md">
        <img
          src={song.album.artwork}
          alt={song.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        {/* Play overlay button */}
        <div
          className={`absolute bottom-2.5 right-2.5 flex items-center justify-center h-10 w-10 rounded-full bg-emerald-500 text-slate-950 shadow-xl transition-all duration-300 transform ${
            isCurrent
              ? 'opacity-100 scale-100'
              : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 group-hover:scale-100'
          } hover:scale-110 active:scale-95`}
        >
          {isCurrent && isPlaying ? (
            <Pause className="w-5 h-5 fill-current" />
          ) : (
            <Play className="w-5 h-5 fill-current translate-x-0.5" />
          )}
        </div>
      </div>

      <div className="min-w-0">
        <h4 className={`text-xs font-bold truncate ${isCurrent ? 'text-emerald-400' : 'text-white'}`}>
          {song.title}
        </h4>
        <p className="text-[11px] text-slate-400 truncate mt-0.5">{song.artist.name}</p>
      </div>
    </div>
  );
};
