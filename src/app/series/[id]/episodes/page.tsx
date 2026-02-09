'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Episode } from '@/types/episode';
import { Series } from '@/types/series';
import { getEpisodesBySeriesId, deleteEpisode } from '@/services/episodeService';
import { getSeriesById } from '@/services/seriesService';

export default function EpisodesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: seriesId } = use(params);
  const router = useRouter();
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [series, setSeries] = useState<Series | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [seriesId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [seriesData, episodesData] = await Promise.all([
        getSeriesById(seriesId),
        getEpisodesBySeriesId(seriesId),
      ]);
      setSeries(seriesData);
      setEpisodes(episodesData);
    } catch (error) {
      console.error('Error loading data:', error);
      alert('Failed to load episodes');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (episodeId: string, title: string) => {
    if (!confirm(`Are you sure you want to delete "${title}"?`)) return;

    try {
      await deleteEpisode(episodeId, seriesId);
      setEpisodes(episodes.filter((e) => e.id !== episodeId));
      alert('Episode deleted successfully');
    } catch (error) {
      console.error('Error deleting episode:', error);
      alert('Failed to delete episode');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl text-gray-900">Loading...</div>
      </div>
    );
  }

  if (!series) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl text-gray-900">Series not found</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white p-4 sm:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <Link
            href="/series"
            className="text-gray-700 hover:text-gray-900 mb-4 inline-flex items-center gap-2 font-medium"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Series
          </Link>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mt-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{series.title}</h1>
              <p className="text-gray-700 mt-1">Manage episodes</p>
            </div>
            <Link
              href={`/series/${seriesId}/episodes/create`}
              className="bg-blue-600 text-white px-6 py-2.5 rounded-lg hover:bg-blue-700 transition font-medium"
            >
              + Create Episode
            </Link>
          </div>
        </div>

        {episodes.length === 0 ? (
          <div className="text-center py-16 bg-gray-50 rounded-lg border border-gray-200">
            <p className="text-gray-900 text-lg font-medium">No episodes yet</p>
            <p className="text-gray-600 mt-2">Create your first episode to get started</p>
          </div>
        ) : (
          <div className="space-y-3">
            {episodes.map((episode) => (
              <div
                key={episode.id}
                className="bg-white border border-gray-200 rounded-lg p-5 hover:border-gray-300 hover:shadow-md transition-all"
              >
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-16 h-16 bg-gradient-to-br from-blue-100 to-blue-200 rounded-lg flex items-center justify-center">
                    <span className="text-2xl font-bold text-blue-700">{episode.episodeNumber}</span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-bold text-gray-900 mb-1 truncate">
                          {episode.title}
                        </h3>
                        <p className="text-sm text-gray-700 mb-2 line-clamp-2">
                          {episode.contentType === 'text'
                            ? episode.contentText.substring(0, 150) + '...'
                            : `${episode.chatMessages.length} chat messages`}
                        </p>
                        <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              episode.contentType === 'text'
                                ? 'bg-purple-100 text-purple-700'
                                : 'bg-blue-100 text-blue-700'
                            }`}
                          >
                            {episode.contentType === 'text' ? 'Text' : 'Chat'}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              episode.isPublished
                                ? 'bg-green-100 text-green-700'
                                : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {episode.isPublished ? 'Published' : 'Draft'}
                          </span>
                          <span>•</span>
                          <span>{episode.readTimeSec}s read</span>
                          <span>•</span>
                          <span>Updated {episode.updatedAt.toLocaleDateString()}</span>
                        </div>
                      </div>

                      <div className="flex gap-2 flex-shrink-0">
                        <Link
                          href={`/series/${seriesId}/episodes/edit/${episode.id}`}
                          className="bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition font-medium text-sm"
                        >
                          Edit
                        </Link>
                        <button
                          onClick={() => handleDelete(episode.id, episode.title)}
                          className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 hover:border-gray-400 transition font-medium text-sm"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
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
