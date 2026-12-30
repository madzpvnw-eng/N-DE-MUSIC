import React from 'react';
import { X, Trash2, ArrowUp, ArrowDown, Music2, ListMusic } from 'lucide-react';
import { usePlayer } from '../../store/playerContext';

export const QueueDrawer: React.FC = () => {
  const {
    isQueueOpen,
    setIsQueueOpen,
    queue,
    queueIndex,
    currentSong,
    playSong,
    removeFromQueue,
    reorderQueue,
    clearQueue,
  } = usePlayer();

  if (!isQueueOpen) return null;

  const upcomingQueue = queue.slice(queueIndex + 1);

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-sm apple-glass-modal border-l border-white/20 flex flex-col animate-in slide-in-from-right duration-200">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/15">
        <div className="flex items-center gap-2">
          <ListMusic className="w-4 h-4 text-[#7ee8a8]" />
          <h3 className="text-sm font-semibold text-white">Play Queue</h3>
          <span className="text-xs tabular-nums text-white/55">· {queue.length}</span>
        </div>
        <div className="flex items-center gap-2">
          {queue.length > 1 && (
            <button
              onClick={clearQueue}
              className="text-xs font-medium text-rose-300 hover:text-rose-200 hover:bg-rose-500/15 px-2.5 py-1 rounded-lg transition"
              title="Clear all upcoming tracks"
            >
              Clear
            </button>
          )}
          <button
            onClick={() => setIsQueueOpen(false)}
            className="p-1.5 rounded-full bg-white/10 text-white/70 hover:text-white hover:bg-white/20 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Currently Playing */}
        <div>
          <span className="text-xs font-medium text-[#7ee8a8] block mb-2">Now Playing</span>
          {currentSong ? (
            <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-white/12 border border-white/15">
              <img
                src={currentSong.album.artwork}
                alt={currentSong.title}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-xl object-cover bg-slate-800/60"
              />
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold text-[#7ee8a8] truncate">{currentSong.title}</p>
                <p className="text-[11px] text-white/60 truncate mt-0.5">{currentSong.artist.name}</p>
              </div>
              <div className="flex items-end gap-[2px] h-3.5 w-3.5 shrink-0">
                <span className="w-[3px] h-full bg-[#7ee8a8] rounded-full eq-bar" style={{ animationDelay: '-0.2s' }} />
                <span className="w-[3px] h-full bg-[#7ee8a8] rounded-full eq-bar" style={{ animationDelay: '-0.5s' }} />
                <span className="w-[3px] h-full bg-[#7ee8a8] rounded-full eq-bar" style={{ animationDelay: '-0.8s' }} />
              </div>
            </div>
          ) : (
            <p className="text-xs text-white/45">No track playing</p>
          )}
        </div>

        {/* Up Next */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-white/55">
              Up Next ({upcomingQueue.length})
            </span>
          </div>

          {upcomingQueue.length === 0 ? (
            <div className="text-center py-10 text-white/45 space-y-2">
              <Music2 className="w-8 h-8 mx-auto opacity-40" />
              <p className="text-xs font-semibold text-white/70">No upcoming tracks</p>
              <p className="text-[11px] text-white/45">Select any song to add to your queue.</p>
            </div>
          ) : (
            <div className="space-y-1">
              {upcomingQueue.map((song, i) => {
                const actualIndex = queueIndex + 1 + i;
                return (
                  <div
                    key={`${song.id}-${actualIndex}`}
                    className="group flex items-center gap-2.5 p-2 rounded-xl hover:bg-white/10 transition"
                  >
                    <img
                      src={song.album.artwork}
                      alt={song.title}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-lg object-cover bg-slate-800/60 shrink-0 cursor-pointer"
                      onClick={() => playSong(song)}
                    />
                    <div
                      className="flex-1 min-w-0 cursor-pointer"
                      onClick={() => playSong(song)}
                    >
                      <p className="text-[13px] font-medium text-white truncate">{song.title}</p>
                      <p className="text-[11px] text-white/55 truncate">{song.artist.name}</p>
                    </div>

                    <div className="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition shrink-0">
                      {i > 0 && (
                        <button
                          onClick={() => reorderQueue(actualIndex, actualIndex - 1)}
                          className="p-1 rounded text-white/55 hover:text-white hover:bg-white/10"
                          title="Move up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {i < upcomingQueue.length - 1 && (
                        <button
                          onClick={() => reorderQueue(actualIndex, actualIndex + 1)}
                          className="p-1 rounded text-white/55 hover:text-white hover:bg-white/10"
                          title="Move down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => removeFromQueue(actualIndex)}
                        className="p-1 rounded text-white/55 hover:text-rose-300 hover:bg-white/10"
                        title="Remove from queue"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
