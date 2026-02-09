'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CreateEpisodeInput, ChatMessage } from '@/types/episode';
import { Series } from '@/types/series';
import { createEpisode, getEpisodesBySeriesId } from '@/services/episodeService';
import { getSeriesById } from '@/services/seriesService';

export default function CreateEpisodePage({ params }: { params: Promise<{ id: string }> }) {
  const { id: seriesId } = use(params);
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [series, setSeries] = useState<Series | null>(null);
  const [nextEpisodeNumber, setNextEpisodeNumber] = useState(1);
  const [formData, setFormData] = useState<CreateEpisodeInput>({
    seriesId,
    episodeNumber: 1,
    title: '',
    readTimeSec: 0,
    contentType: 'text',
    contentText: '',
    chatMessages: [],
    chatParticipants: [],
    thumbnail: '',
    isPublished: false,
  });
  const [chatInput, setChatInput] = useState({ from: 'me', text: '' });
  const [participantInput, setParticipantInput] = useState('');

  useEffect(() => {
    loadSeriesData();
  }, [seriesId]);

  const loadSeriesData = async () => {
    try {
      const [seriesData, episodes] = await Promise.all([
        getSeriesById(seriesId),
        getEpisodesBySeriesId(seriesId),
      ]);
      setSeries(seriesData);

      const maxEpisodeNum = episodes.length > 0
        ? Math.max(...episodes.map((e) => e.episodeNumber))
        : 0;
      const nextNum = maxEpisodeNum + 1;
      setNextEpisodeNumber(nextNum);
      setFormData((prev) => ({ ...prev, episodeNumber: nextNum }));
    } catch (error) {
      console.error('Error loading series:', error);
      alert('Failed to load series data');
      router.push('/series');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title.trim()) {
      alert('Title is required');
      return;
    }

    if (formData.contentType === 'text' && !formData.contentText.trim()) {
      alert('Content is required for text type');
      return;
    }

    if (formData.contentType === 'chat' && formData.chatMessages.length === 0) {
      alert('At least one chat message is required');
      return;
    }

    try {
      setLoading(true);
      await createEpisode(formData);
      alert('Episode created successfully');
      router.push(`/series/${seriesId}/episodes`);
    } catch (error) {
      console.error('Error creating episode:', error);
      alert('Failed to create episode');
    } finally {
      setLoading(false);
    }
  };

  const handleAddChatMessage = () => {
    if (!chatInput.text.trim()) return;
    if (!chatInput.from.trim()) {
      alert('Please select or enter a participant name');
      return;
    }

    setFormData({
      ...formData,
      chatMessages: [...formData.chatMessages, { ...chatInput }],
    });
    setChatInput({ from: chatInput.from, text: '' });
  };

  const handleRemoveChatMessage = (index: number) => {
    setFormData({
      ...formData,
      chatMessages: formData.chatMessages.filter((_, i) => i !== index),
    });
  };

  const handleAddParticipant = () => {
    if (!participantInput.trim()) return;
    if (formData.chatParticipants?.includes(participantInput.trim())) {
      alert('This participant already exists');
      return;
    }
    const newParticipants = [...(formData.chatParticipants || []), participantInput.trim()];
    setFormData({
      ...formData,
      chatParticipants: newParticipants,
    });
    // Set as default for next message if it's the first participant
    if (newParticipants.length === 1) {
      setChatInput({ ...chatInput, from: participantInput.trim() });
    }
    setParticipantInput('');
  };

  const handleRemoveParticipant = (name: string) => {
    setFormData({
      ...formData,
      chatParticipants: formData.chatParticipants?.filter((p) => p !== name) || [],
    });
  };

  if (!series) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl text-gray-900">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white p-4 sm:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="text-gray-700 hover:text-gray-900 mb-4 inline-flex items-center gap-2 font-medium"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Episodes
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Create New Episode</h1>
          <p className="text-gray-700 mt-2">Add a new episode to {series.title}</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Episode Number <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={formData.episodeNumber}
                onChange={(e) => setFormData({ ...formData, episodeNumber: parseInt(e.target.value) })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                min="1"
                required
              />
              <p className="text-xs text-gray-600 mt-1">Suggested: {nextEpisodeNumber}</p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">Content Type</label>
              <select
                value={formData.contentType}
                onChange={(e) => setFormData({ ...formData, contentType: e.target.value as 'text' | 'chat' })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
              >
                <option value="text">Text</option>
                <option value="chat">Chat</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">Read Time (sec)</label>
              <input
                type="number"
                value={formData.readTimeSec}
                onChange={(e) => setFormData({ ...formData, readTimeSec: parseInt(e.target.value) || 0 })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                min="0"
                placeholder="0"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
              placeholder="Enter episode title"
              required
            />
          </div>

          {formData.contentType === 'text' ? (
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Content <span className="text-red-500">*</span>
              </label>
              <textarea
                value={formData.contentText}
                onChange={(e) => setFormData({ ...formData, contentText: e.target.value })}
                rows={16}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 resize-none"
                placeholder="Enter episode content..."
                required
              />
              <p className="text-xs text-gray-600 mt-1">{formData.contentText.length} characters</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Participants Section */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Chat Participants
                </label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {formData.chatParticipants?.map((participant) => (
                    <div
                      key={participant}
                      className="inline-flex items-center gap-2 bg-gray-100 border border-gray-300 px-3 py-1 rounded-full"
                    >
                      <span className="text-sm text-gray-900 font-medium">{participant}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveParticipant(participant)}
                        className="text-gray-500 hover:text-red-600 font-bold"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={participantInput}
                    onChange={(e) => setParticipantInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddParticipant())}
                    className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                    placeholder="Add participant name..."
                  />
                  <button
                    type="button"
                    onClick={handleAddParticipant}
                    className="bg-gray-900 text-white px-6 py-3 rounded-lg hover:bg-gray-800 transition font-medium"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Chat Messages Section */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Chat Messages <span className="text-red-500">*</span>
                </label>
                <div className="space-y-3 mb-3">
                  {formData.chatMessages.map((msg, index) => (
                    <div
                      key={index}
                      className={`p-3 rounded-lg flex justify-between items-start gap-3 ${
                        msg.from.toLowerCase() === 'me' ? 'bg-blue-50 border border-blue-200' : 'bg-gray-50 border border-gray-200'
                      }`}
                    >
                      <div className="flex-1">
                        <div className="text-xs font-semibold text-gray-600 mb-1">
                          {msg.from}
                        </div>
                        <div className="text-sm text-gray-900">{msg.text}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveChatMessage(index)}
                        className="text-gray-400 hover:text-red-600 font-bold text-lg"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  {formData.chatParticipants && formData.chatParticipants.length > 0 ? (
                    <select
                      value={chatInput.from}
                      onChange={(e) => setChatInput({ ...chatInput, from: e.target.value })}
                      className="w-40 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                    >
                      {formData.chatParticipants.map((participant) => (
                        <option key={participant} value={participant}>
                          {participant}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={chatInput.from}
                      onChange={(e) => setChatInput({ ...chatInput, from: e.target.value })}
                      className="w-40 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                      placeholder="Name"
                    />
                  )}
                  <input
                    type="text"
                    value={chatInput.text}
                    onChange={(e) => setChatInput({ ...chatInput, text: e.target.value })}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddChatMessage())}
                    className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                    placeholder="Enter message..."
                  />
                  <button
                    type="button"
                    onClick={handleAddChatMessage}
                    className="bg-gray-900 text-white px-6 py-3 rounded-lg hover:bg-gray-800 transition font-medium"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">Thumbnail URL</label>
            <input
              type="url"
              value={formData.thumbnail}
              onChange={(e) => setFormData({ ...formData, thumbnail: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
              placeholder="https://example.com/image.jpg"
            />
          </div>

          <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg border border-gray-200">
            <input
              type="checkbox"
              id="isPublished"
              checked={formData.isPublished}
              onChange={(e) => setFormData({ ...formData, isPublished: e.target.checked })}
              className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
            />
            <label htmlFor="isPublished" className="text-sm font-medium text-gray-900 cursor-pointer">
              Publish immediately
            </label>
          </div>

          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed font-semibold"
            >
              {loading ? 'Creating...' : 'Create Episode'}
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
