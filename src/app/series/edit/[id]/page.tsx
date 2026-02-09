'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Series, UpdateSeriesInput } from '@/types/series';
import { getSeriesById, updateSeries } from '@/services/seriesService';

export default function EditSeriesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [series, setSeries] = useState<Series | null>(null);
  const [tagInput, setTagInput] = useState('');

  useEffect(() => {
    loadSeries();
  }, [id]);

  const loadSeries = async () => {
    try {
      setLoading(true);
      const data = await getSeriesById(id);
      if (data) {
        setSeries(data);
      } else {
        alert('Series not found');
        router.push('/series');
      }
    } catch (error) {
      console.error('Error loading series:', error);
      alert('Failed to load series');
      router.push('/series');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!series) return;

    if (!series.title.trim()) {
      alert('Title is required');
      return;
    }

    try {
      setSaving(true);
      const updateData: UpdateSeriesInput = {
        id: series.id,
        title: series.title,
        description: series.description,
        thumbnail: series.thumbnail,
        type: series.type,
        tags: series.tags,
        duration: series.duration,
        format: series.format,
        isPublished: series.isPublished,
        latestEpisodeNumber: series.latestEpisodeNumber,
      };
      await updateSeries(updateData);
      alert('Series updated successfully');
      router.push('/series');
    } catch (error) {
      console.error('Error updating series:', error);
      alert('Failed to update series');
    } finally {
      setSaving(false);
    }
  };

  const handleAddTag = () => {
    if (!series) return;
    if (tagInput.trim() && !series.tags.includes(tagInput.trim())) {
      setSeries({ ...series, tags: [...series.tags, tagInput.trim()] });
      setTagInput('');
    }
  };

  const handleRemoveTag = (tag: string) => {
    if (!series) return;
    setSeries({ ...series, tags: series.tags.filter((t) => t !== tag) });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  if (!series) {
    return null;
  }

  return (
    <div className="min-h-screen bg-white p-4 sm:p-8">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="text-gray-700 hover:text-gray-900 mb-4 inline-flex items-center gap-2 font-medium"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Series
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Edit Series</h1>
          <p className="text-gray-700 mt-2">Update series information</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={series.title}
              onChange={(e) => setSeries({ ...series, title: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
              placeholder="Enter series title"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">Description</label>
            <textarea
              value={series.description}
              onChange={(e) => setSeries({ ...series, description: e.target.value })}
              rows={4}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 resize-none"
              placeholder="Enter series description"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">Thumbnail URL</label>
            <input
              type="url"
              value={series.thumbnail}
              onChange={(e) => setSeries({ ...series, thumbnail: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
              placeholder="https://example.com/image.jpg"
            />
            {series.thumbnail && (
              <div className="mt-2">
                <img
                  src={series.thumbnail}
                  alt="Preview"
                  className="h-40 rounded-lg object-cover"
                  onError={(e) => {
                    e.currentTarget.src = '';
                    e.currentTarget.alt = 'Invalid image URL';
                  }}
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">Type</label>
              <select
                value={series.type}
                onChange={(e) => setSeries({ ...series, type: e.target.value as 'chat' | 'text' })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
              >
                <option value="text">Text</option>
                <option value="chat">Chat</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">Format</label>
              <input
                type="text"
                value={series.format}
                onChange={(e) => setSeries({ ...series, format: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                placeholder="Novel, Comic, etc."
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">Duration</label>
              <input
                type="text"
                value={series.duration}
                onChange={(e) => setSeries({ ...series, duration: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                placeholder="5 min"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">Tags</label>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                placeholder="Add a tag..."
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="bg-gray-900 text-white px-6 py-3 rounded-lg hover:bg-gray-800 transition font-medium"
              >
                Add
              </button>
            </div>
            {series.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {series.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="px-3 py-1.5 bg-gray-100 text-gray-900 rounded-lg text-sm flex items-center gap-2 font-medium"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="text-gray-600 hover:text-gray-900 font-bold text-lg leading-none"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-5 rounded-xl border border-gray-200">
            <h3 className="font-semibold text-gray-900 mb-4">Series Statistics & Settings</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Latest Episode Number
                </label>
                <input
                  type="number"
                  value={series.latestEpisodeNumber}
                  onChange={(e) => setSeries({ ...series, latestEpisodeNumber: parseInt(e.target.value) || 0 })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                  min="0"
                  placeholder="0"
                />
                <p className="text-xs text-gray-600 mt-1">Manually set the latest episode number</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white p-3 rounded-lg">
                  <div className="text-gray-600 text-xs mb-1">Total Episodes</div>
                  <div className="font-bold text-gray-900 text-lg">{series.episodesCount}</div>
                </div>
                <div className="bg-white p-3 rounded-lg">
                  <div className="text-gray-600 text-xs mb-1">Created</div>
                  <div className="font-medium text-gray-900 text-sm">{series.createdAt.toLocaleDateString()}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg border border-gray-200">
            <input
              type="checkbox"
              id="isPublished"
              checked={series.isPublished}
              onChange={(e) => setSeries({ ...series, isPublished: e.target.checked })}
              className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
            />
            <label htmlFor="isPublished" className="text-sm font-medium text-gray-900 cursor-pointer">
              Published
            </label>
          </div>

          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed font-semibold"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            <button
              type="button"
              onClick={() => router.back()}
              className="px-8 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 hover:border-gray-400 transition font-medium"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
