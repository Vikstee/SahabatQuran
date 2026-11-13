'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Check, Search, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '@/components/app-provider';
import { FeatureIcon } from '@/components/feature-icon';
import { appFeatures, defaultHomeFeatures } from '@/lib/features';

export default function FeatureLibrary() {
  const { data, setData, toast } = useApp();
  const [editing, setEditing] = useState(false),
    [query, setQuery] = useState(''),
    [selected, setSelected] = useState(data.homeFeatures ?? defaultHomeFeatures);
  const matches = appFeatures.filter((feature) =>
    `${feature.label} ${feature.id}`.toLowerCase().includes(query.toLowerCase()),
  );
  function move(index: number, step: number) {
    setSelected((current) => {
      const next = [...current];
      [next[index], next[index + step]] = [next[index + step], next[index]];
      return next;
    });
  }
  return (
    <div className="feature-library">
      <header className="feature-library-heading">
        <h1>Semua fitur</h1>
        <button
          className="text-link"
          onClick={() => {
            setSelected(data.homeFeatures ?? defaultHomeFeatures);
            setEditing((value) => !value);
          }}
        >
          <SlidersHorizontal size={16} />
          {editing ? 'Batal' : 'Atur beranda'}
        </button>
      </header>
      {editing && (
        <section className="home-feature-editor" aria-label="Atur pintasan beranda">
          <div className="between">
            <h2>Pintasan beranda</h2>
            <span className="badge">{selected.length}/3</span>
          </div>
          <p>Pilih 3 fitur. Lihat semua tetap tersedia.</p>
          <ol>
            {selected.map((id, index) => {
              const feature = appFeatures.find((item) => item.id === id)!;
              return (
                <li key={id}>
                  <FeatureIcon name={feature.art} />
                  <span>{feature.label}</span>
                  <div>
                    <button
                      className="icon-button"
                      disabled={index === 0}
                      aria-label={`Geser ${feature.label} ke kiri`}
                      onClick={() => move(index, -1)}
                    >
                      <ArrowLeft size={15} />
                    </button>
                    <button
                      className="icon-button"
                      disabled={index === selected.length - 1}
                      aria-label={`Geser ${feature.label} ke kanan`}
                      onClick={() => move(index, 1)}
                    >
                      <ArrowRight size={15} />
                    </button>
                    <button
                      className="icon-button"
                      aria-label={`Hapus ${feature.label} dari beranda`}
                      onClick={() =>
                        setSelected((current) => current.filter((value) => value !== id))
                      }
                    >
                      <X size={15} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
          <div className="home-feature-editor-actions">
            <button className="text-link" onClick={() => setSelected(defaultHomeFeatures)}>
              Pilihan awal
            </button>
            <button
              className="button"
              disabled={selected.length !== 3}
              onClick={() => {
                setData((current) => ({ ...current, homeFeatures: [...selected] }));
                setEditing(false);
                toast('Pintasan beranda diperbarui.');
              }}
            >
              <Check size={16} />
              Simpan
            </button>
          </div>
        </section>
      )}
      <label className="search-field">
        <Search size={18} />
        <input
          type="search"
          aria-label="Cari fitur"
          placeholder="Cari fitur"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      {[...new Set(appFeatures.map((feature) => feature.group))].map((group) => {
        const found = matches.filter((feature) => feature.group === group);
        return (
          found.length > 0 && (
            <section className="feature-library-group" key={group}>
              <h2>{group}</h2>
              <div className="feature-library-grid">
                {found.map((feature) =>
                  editing ? (
                    <label
                      className={`feature-library-item ${selected.includes(feature.id) ? 'is-selected' : ''}`}
                      key={feature.id}
                    >
                      <input
                        type="checkbox"
                        aria-label={`Tampilkan ${feature.label} di beranda`}
                        checked={selected.includes(feature.id)}
                        disabled={selected.length >= 3 && !selected.includes(feature.id)}
                        onChange={(event) =>
                          setSelected((current) =>
                            event.target.checked
                              ? [...current, feature.id]
                              : current.filter((id) => id !== feature.id),
                          )
                        }
                      />
                      <FeatureIcon name={feature.art} />
                      <span>{feature.label}</span>
                    </label>
                  ) : (
                    <Link
                      prefetch={false}
                      href={feature.href}
                      className="feature-library-item"
                      key={feature.id}
                    >
                      <FeatureIcon name={feature.art} />
                      <span>{feature.label}</span>
                    </Link>
                  ),
                )}
              </div>
            </section>
          )
        );
      })}
      {matches.length === 0 && (
        <p className="muted" role="status">
          Fitur tidak ditemukan.
        </p>
      )}
    </div>
  );
}
