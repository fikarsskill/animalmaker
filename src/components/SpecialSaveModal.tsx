import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import {
  computeCustomSpecialPatch,
  computeSpecialOverridePatch,
  makeCustomSpecialId,
  makeTierSpecialId,
  makeVariantSpecialId,
  summarizePatch,
  type SpecialOverrideEntry,
  type TreeNodeOverridePatch,
} from '../data/presetPersistence';
import type { AnimalVariantId } from '../data/variants';
import type { AnimalNode } from '../types/animal';

export type SpecialSaveChoice = 'updateCustom' | 'tier' | 'variant' | 'newCustom';

interface SpecialSaveModalProps {
  open: boolean;
  presetId: string;
  presetLabel: string;
  hybridId: string;
  hybridLabel: string;
  variant: AnimalVariantId;
  variantLabel: string;
  activeSpecial: SpecialOverrideEntry | null;
  editedTree: AnimalNode;
  onClose: () => void;
  onSave: (entry: SpecialOverrideEntry) => Promise<void>;
}

export const SpecialSaveModal: React.FC<SpecialSaveModalProps> = ({
  open,
  presetId,
  presetLabel,
  hybridId,
  hybridLabel,
  variant,
  variantLabel,
  activeSpecial,
  editedTree,
  onClose,
  onSave,
}) => {
  const [choice, setChoice] = useState<SpecialSaveChoice>('tier');
  const [customName, setCustomName] = useState<string>('');
  const [customAllGenders, setCustomAllGenders] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    if (!open) return;
    if (activeSpecial) {
      setChoice('updateCustom');
      setCustomName(`${activeSpecial.name} (Baru)`);
      setCustomAllGenders(activeSpecial.variant === 'all');
    } else {
      setChoice(hybridId && hybridId !== 'tier1' ? 'tier' : 'newCustom');
      setCustomName(`${presetLabel} Special`);
      setCustomAllGenders(true);
    }
    setSaving(false);
  }, [open, activeSpecial, hybridId, presetLabel]);

  const computed = useMemo<{
    targetId: string;
    patch: TreeNodeOverridePatch;
    refTree: AnimalNode;
    targetTree: AnimalNode;
  } | null>(() => {
    if (!open) return null;
    if (choice === 'updateCustom' && activeSpecial) {
      const res = computeCustomSpecialPatch({
        presetId,
        hybridId: activeSpecial.hybridId,
        variant,
        applyToAllGenders: activeSpecial.variant === 'all',
        activeSpecialId: activeSpecial.id,
        targetSpecialId: activeSpecial.id,
        editedVariantTree: editedTree,
      });
      return { targetId: activeSpecial.id, ...res };
    }
    if (choice === 'tier') {
      const targetId = makeTierSpecialId(presetId, hybridId);
      const res = computeSpecialOverridePatch({
        presetId,
        hybridId,
        variant,
        activeSpecialId: activeSpecial?.id,
        targetKind: 'tier',
        targetSpecialId: targetId,
        editedVariantTree: editedTree,
      });
      return { targetId, ...res };
    }
    if (choice === 'variant') {
      const targetId = makeVariantSpecialId(presetId, hybridId, variant);
      const res = computeSpecialOverridePatch({
        presetId,
        hybridId,
        variant,
        activeSpecialId: activeSpecial?.id,
        targetKind: 'variant',
        targetSpecialId: targetId,
        editedVariantTree: editedTree,
      });
      return { targetId, ...res };
    }
    const targetId = makeCustomSpecialId(presetId, customName || 'Special');
    const res = computeCustomSpecialPatch({
      presetId,
      hybridId,
      variant,
      applyToAllGenders: customAllGenders,
      activeSpecialId: activeSpecial?.id,
      targetSpecialId: targetId,
      editedVariantTree: editedTree,
    });
    return { targetId, ...res };
  }, [
    open,
    choice,
    activeSpecial,
    presetId,
    hybridId,
    variant,
    editedTree,
    customName,
    customAllGenders,
  ]);

  const summary = useMemo(() => {
    if (!computed) return null;
    return summarizePatch(computed.patch, computed.refTree, computed.targetTree);
  }, [computed]);

  if (!open || !computed || !summary) return null;

  const handleConfirm = async () => {
    if (saving || summary.isEmpty) return;
    if (choice === 'newCustom' && !customName.trim()) return;
    setSaving(true);
    try {
      let entry: SpecialOverrideEntry;
      const now = new Date().toISOString();
      if (choice === 'updateCustom' && activeSpecial) {
        entry = {
          ...activeSpecial,
          patch: computed.patch,
          updatedAt: now,
        };
      } else if (choice === 'tier') {
        entry = {
          id: computed.targetId,
          presetId,
          hybridId: hybridId || 'tier1',
          variant: 'all',
          name: `${hybridLabel} (Special Override)`,
          kind: 'tier',
          patch: computed.patch,
          updatedAt: now,
        };
      } else if (choice === 'variant') {
        entry = {
          id: computed.targetId,
          presetId,
          hybridId: hybridId || 'tier1',
          variant,
          name: `${hybridLabel} · ${variantLabel}`,
          kind: 'variant',
          patch: computed.patch,
          updatedAt: now,
        };
      } else {
        entry = {
          id: computed.targetId,
          presetId,
          hybridId: hybridId || 'tier1',
          variant: customAllGenders ? 'all' : variant,
          name: customName.trim(),
          kind: 'custom',
          patch: computed.patch,
          updatedAt: now,
        };
      }
      await onSave(entry);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-xl bg-[#18191D] border border-white/12 shadow-2xl overflow-hidden text-[#ECEAE4]">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-white/8 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#E58B49]" />
            <div>
              <h2 className="text-sm font-semibold text-white">
                Update Special (Sparse Override)
              </h2>
              <p className="text-[11px] text-neutral-400">
                {presetLabel} · Hanya menyimpan part yang diubah, sisanya ikut Tipe Sapi
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="p-1.5 rounded-md text-neutral-400 hover:text-white hover:bg-white/10 disabled:opacity-40"
            aria-label="Tutup dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto studio-scroll">
          {/* Target Choice */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-medium text-neutral-300">
              Target Simpan Special
            </label>
            <div className="space-y-1.5">
              {activeSpecial && (
                <button
                  type="button"
                  onClick={() => setChoice('updateCustom')}
                  className={`w-full text-left px-3 py-2 rounded-md border transition-colors ${
                    choice === 'updateCustom'
                      ? 'bg-[#E58B49]/18 border-[#E58B49] text-white'
                      : 'bg-[#212328] border-white/8 text-neutral-300 hover:border-white/20'
                  }`}
                >
                  <div className="text-xs font-semibold">
                    Update Special Aktif: {activeSpecial.name}
                  </div>
                  <div className="text-[11px] text-neutral-400 mt-0.5">
                    Perbarui override milik Special ini ({activeSpecial.variant === 'all' ? 'Semua Gender' : activeSpecial.variant})
                  </div>
                </button>
              )}

              <button
                type="button"
                onClick={() => setChoice('tier')}
                className={`w-full text-left px-3 py-2 rounded-md border transition-colors ${
                  choice === 'tier'
                    ? 'bg-[#E58B49]/18 border-[#E58B49] text-white'
                    : 'bg-[#212328] border-white/8 text-neutral-300 hover:border-white/20'
                }`}
              >
                <div className="text-xs font-semibold">
                  Override Sub-Tipe Aktif: {hybridLabel} (Semua Gender)
                </div>
                <div className="text-[11px] text-neutral-400 mt-0.5">
                  Berlaku otomatis untuk Betina, Jantan, Anak Jantan & Anak Betina pada tier ini
                </div>
              </button>

              <button
                type="button"
                onClick={() => setChoice('variant')}
                className={`w-full text-left px-3 py-2 rounded-md border transition-colors ${
                  choice === 'variant'
                    ? 'bg-[#E58B49]/18 border-[#E58B49] text-white'
                    : 'bg-[#212328] border-white/8 text-neutral-300 hover:border-white/20'
                }`}
              >
                <div className="text-xs font-semibold">
                  Override Khusus Varian Ini: {hybridLabel} · {variantLabel}
                </div>
                <div className="text-[11px] text-neutral-400 mt-0.5">
                  Hanya menimpa varian umur & gender yang sedang dipilih sekarang
                </div>
              </button>

              <button
                type="button"
                onClick={() => setChoice('newCustom')}
                className={`w-full text-left px-3 py-2 rounded-md border transition-colors ${
                  choice === 'newCustom'
                    ? 'bg-[#E58B49]/18 border-[#E58B49] text-white'
                    : 'bg-[#212328] border-white/8 text-neutral-300 hover:border-white/20'
                }`}
              >
                <div className="text-xs font-semibold">
                  Buat Special Custom Baru (Untuk {presetLabel})
                </div>
                <div className="text-[11px] text-neutral-400 mt-0.5">
                  Tipe sapi sama dengan settingan khusus tersendiri yang bisa dipilih terpisah
                </div>
              </button>
            </div>
          </div>

          {choice === 'newCustom' && (
            <div className="p-3 rounded-lg bg-[#212328] border border-white/10 space-y-2.5">
              <div>
                <label className="block text-[11px] text-neutral-400 mb-1">
                  Nama Special Baru
                </label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Misal: Holstein Tanduk Emas"
                  className="w-full bg-[#141518] border border-white/12 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#E58B49]"
                />
              </div>
              <label className="flex items-center gap-2 text-[11px] text-neutral-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={customAllGenders}
                  onChange={(e) => setCustomAllGenders(e.target.checked)}
                  className="accent-[#E58B49]"
                />
                <span>Adaptasi otomatis ke semua gender & anak (Betina/Jantan/Anak)</span>
              </label>
            </div>
          )}

          {/* Sparse Override Preview */}
          <div className="p-3 rounded-lg bg-[#212328] border border-white/8 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-neutral-200">
                Ringkasan Yang Di-Override
              </span>
              <span className="font-mono-tabular text-[11px] text-[#E58B49]">
                {summary.totalModifiedNodes} part · {summary.addedNodes.length} tambah ·{' '}
                {summary.removedNodes.length} hapus
              </span>
            </div>

            {summary.isEmpty ? (
              <p className="text-[11px] text-neutral-400">
                Belum ada perubahan dari settingan dasar. Ubah bagian di Scene Tree / Inspector terlebih dahulu.
              </p>
            ) : (
              <div className="max-h-40 overflow-y-auto studio-scroll space-y-1 text-[11px]">
                {summary.modifiedNodes.map((item) => (
                  <div
                    key={item.nodeId}
                    className="flex items-start justify-between gap-2 py-1 border-b border-white/6 last:border-0"
                  >
                    <span className="text-neutral-200 font-medium truncate">
                      {item.nodeName}
                    </span>
                    <span className="text-neutral-400 text-right shrink-0">
                      {item.fields.join(', ')}
                    </span>
                  </div>
                ))}
                {summary.addedNodes.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between gap-2 py-1 border-b border-white/6 last:border-0 text-emerald-300"
                  >
                    <span className="truncate">+ {a.name}</span>
                    <span className="text-[10px] shrink-0">Node Baru</span>
                  </div>
                ))}
                {summary.removedNodes.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between gap-2 py-1 border-b border-white/6 last:border-0 text-rose-300"
                  >
                    <span className="truncate">- {r.name}</span>
                    <span className="text-[10px] shrink-0">Dihapus</span>
                  </div>
                ))}
              </div>
            )}

            <p className="text-[10px] text-neutral-500 pt-1">
              Semua part & properti lain yang tidak ada di daftar ini akan otomatis mengikuti JSON{' '}
              <span className="text-neutral-300">{presetLabel}</span> saat tipe sapi tersebut di-update.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-white/8 flex items-center justify-end gap-2 bg-[#141518]/60">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium rounded-md bg-white/8 text-neutral-300 hover:bg-white/14 transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={
              saving ||
              summary.isEmpty ||
              (choice === 'newCustom' && !customName.trim())
            }
            onClick={handleConfirm}
            className="px-4 py-1.5 text-xs font-semibold rounded-md bg-[#E58B49] text-[#141518] hover:bg-[#EDA067] disabled:opacity-40 transition-colors flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Special Permanen'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
