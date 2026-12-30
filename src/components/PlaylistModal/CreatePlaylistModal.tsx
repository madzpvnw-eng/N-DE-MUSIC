import React, { useState, useEffect } from 'react';
import { X, ListMusic } from 'lucide-react';
import { useLibrary } from '../../store/libraryContext';

import { Playlist } from '../../types';

interface CreatePlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (name: string) => void;
  onCreated?: (playlist: Playlist) => void;
  editId?: string;
  initialName?: string;
  initialDesc?: string;
}

export const CreatePlaylistModal: React.FC<CreatePlaylistModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  onCreated,
  editId,
  initialName = '',
  initialDesc = '',
}) => {
  const { createPlaylist, renamePlaylist } = useLibrary();
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDesc);

  useEffect(() => {
    if (isOpen) {
      setName(initialName);
      setDescription(initialDesc);
    }
  }, [isOpen, initialName, initialDesc]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (editId) {
      await renamePlaylist(editId, name.trim(), description.trim());
      onSuccess(name.trim());
    } else {
      const created = await createPlaylist(name.trim(), description.trim());
      onSuccess(created.name);
      if (onCreated) onCreated(created);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl apple-glass-modal p-6 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <ListMusic className="w-4 h-4 text-[#7ee8a8]" />
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-white">
              {editId ? 'Edit Playlist' : 'Buat Playlist Baru'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-white/50 mb-1.5">
              Nama Playlist <span className="text-[#7ee8a8]">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Lagu Santai Malam"
              className="w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-xs text-white placeholder-white/30 focus:outline-none focus:border-[#7ee8a8] transition font-bold"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-white/50 mb-1.5">
              Deskripsi (Opsional)
            </label>
            <textarea
              rows={2}
              maxLength={200}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tulis suasana atau catatan playlist..."
              className="w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-xs text-white placeholder-white/30 focus:outline-none focus:border-[#7ee8a8] resize-none transition"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider text-white/50 hover:text-white transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="rounded-xl bg-[#7ee8a8] px-5 py-2 text-xs font-black uppercase tracking-wider text-black hover:scale-105 active:scale-95 transition disabled:opacity-50 shadow-lg shadow-[#7ee8a8]/20"
            >
              {editId ? 'Simpan' : 'Buat Playlist'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
