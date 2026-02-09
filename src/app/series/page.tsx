'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Series } from '@/types/series';
import { getAllSeries, deleteSeries, searchSeriesByTitle } from '@/services/seriesService';

export default function SeriesPage() {
  const [series, setSeries] = useState<Series[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadSeries();
  }, []);

  const loadSeries = async () => {
    try {
      setLoading(true);
      const data = await getAllSeries();
      setSeries(data);
    } catch (error) {
      console.error('Error loading series:', error);
      alert('Failed to load series');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (term: string) => {
    setSearchTerm(term);
    if (term.trim() === '') {
      loadSeries();
    } else {
      try {
        const results = await searchSeriesByTitle(term);
        setSeries(results);
      } catch (error) {
        console.error('Error searching:', error);
      }
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to delete "${title}"?`)) return;

    try {
      await deleteSeries(id);
      setSeries(series.filter((s) => s.id !== id));
      alert('Series deleted successfully');
    } catch (error) {
      console.error('Error deleting series:', error);
      alert('Failed to delete series');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white p-4 sm:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Series</h1>
            <p className="text-gray-900 mt-1">Manage your content series</p>
          </div>
          <Link
            href="/series/create"
            className="bg-blue-600 text-white px-6 py-2.5 rounded-lg hover:bg-blue-700 transition font-medium"
          >
            + Create Series
          </Link>
        </div>

        <div className="mb-8">
          <input
            type="text"
            placeholder="Search by title..."
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
          />
        </div>

        {series.length === 0 ? (
          <div className="text-center py-16 bg-gray-50 rounded-lg border border-gray-200">
            <p className="text-gray-900 text-lg font-medium">No series found</p>
            <p className="text-gray-600 mt-2">Create your first series to get started</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {series.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:border-gray-300 hover:shadow-lg transition-all"
              >
                <div className="relative h-48 bg-gradient-to-br from-gray-100 to-gray-200">
                  {item.thumbnail ? (
                    <img
                      src={item.thumbnail}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">
                      <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  )}
                  <div className="absolute top-3 right-3 flex gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold backdrop-blur-sm ${
                        item.isPublished
                          ? 'bg-green-100/90 text-green-700'
                          : 'bg-gray-100/90 text-gray-700'
                      }`}
                    >
                      {item.isPublished ? 'Published' : 'Draft'}
                    </span>
                  </div>
                  <div className="absolute top-3 left-3">
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100/90 text-blue-700 backdrop-blur-sm capitalize">
                      {item.type}
                    </span>
                  </div>
                </div>

                <div className="p-5">
                  <h3 className="text-lg font-bold text-gray-900 mb-2 truncate">{item.title}</h3>
                  {item.description && (
                    <p className="text-gray-700 text-sm mb-4 line-clamp-2">
                      {item.description}
                    </p>
                  )}

                  {item.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {item.tags.slice(0, 3).map((tag, index) => (
                        <span
                          key={index}
                          className="px-2 py-0.5 bg-gray-100 text-gray-800 text-xs rounded font-medium"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-4 text-sm text-gray-700 mb-4 pb-4 border-b border-gray-100">
                    <div className="flex items-center gap-1">
                      <span className="font-semibold">{item.episodesCount}</span>
                      <span>eps</span>
                    </div>
                    {item.duration && (
                      <>
                        <span className="text-gray-300">•</span>
                        <div>{item.duration}</div>
                      </>
                    )}
                    {item.format && (
                      <>
                        <span className="text-gray-300">•</span>
                        <div className="truncate">{item.format}</div>
                      </>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <Link
                      href={`/series/${item.id}/episodes`}
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg text-center hover:bg-blue-700 transition font-medium text-sm"
                    >
                      Episodes
                    </Link>
                    <Link
                      href={`/series/edit/${item.id}`}
                      className="bg-gray-900 text-white px-4 py-2 rounded-lg text-center hover:bg-gray-800 transition font-medium text-sm"
                    >
                      Edit
                    </Link>
                    <button
                      onClick={() => handleDelete(item.id, item.title)}
                      className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 hover:border-gray-400 transition font-medium text-sm"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
