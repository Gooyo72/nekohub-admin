'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Episode, UpdateEpisodeInput, ChatMessage } from '@/types/episode';
import { Series } from '@/types/series';
import { getEpisodeById, updateEpisode } from '@/services/episodeService';
import { getSeriesById } from '@/services/seriesService';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '@/lib/firebase';

export default function EditEpisodePage({
  params,
}: {
  params: Promise<{ id: string; episodeId: string }>;
}) {
  const { id: seriesId, episodeId } = use(params);
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [episode, setEpisode] = useState<Episode | null>(null);
  const [series, setSeries] = useState<Series | null>(null);
  const [chatInput, setChatInput] = useState({ from: 'me', text: '', imageUrl: '' });
  const [participantInput, setParticipantInput] = useState('');
  const [uploadingIndex, setUploadingIndex] = useState<number | 'new' | null>(null);

  useEffect(() => {
    loadData();
  }, [seriesId, episodeId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [episodeData, seriesData] = await Promise.all([
        getEpisodeById(episodeId, seriesId),
        getSeriesById(seriesId),
      ]);

      if (!episodeData) {
        alert('Episode not found');
        router.push(`/series/${seriesId}/episodes`);
        return;
      }

      setEpisode(episodeData);
      setSeries(seriesData);

      // Initialize chatInput with first participant if available
      if (episodeData.chatParticipants && episodeData.chatParticipants.length > 0) {
        setChatInput({ from: episodeData.chatParticipants[0], text: '', imageUrl: '' });
      }
    } catch (error) {
      console.error('Error loading data:', error);
      alert('Failed to load episode');
      router.push(`/series/${seriesId}/episodes`);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!episode) return;

    if (!episode.title.trim()) {
      alert('Title is required');
      return;
    }

    if (episode.contentType === 'text' && !episode.contentText.trim()) {
      alert('Content is required for text type');
      return;
    }

    if (episode.contentType === 'chat' && episode.chatMessages.length === 0) {
      alert('At least one chat message is required');
      return;
    }

    try {
      setSaving(true);
      const updateData: UpdateEpisodeInput = {
        id: episode.id,
        episodeNumber: episode.episodeNumber,
        title: episode.title,
        readTimeSec: episode.readTimeSec,
        contentType: episode.contentType,
        contentText: episode.contentText,
        chatMessages: episode.chatMessages,
        chatParticipants: episode.chatParticipants ?? [],
        thumbnail: episode.thumbnail,
        isPublished: episode.isPublished,
      };
      await updateEpisode(updateData, seriesId);
      alert('Episode updated successfully');
      router.push(`/series/${seriesId}/episodes`);
    } catch (error) {
      console.error('Error updating episode:', error);
      alert('Failed to update episode');
    } finally {
      setSaving(false);
    }
  };

  const handleAddChatMessage = () => {
    const hasContent = chatInput.text.trim() || chatInput.imageUrl.trim();
    if (!episode || !hasContent) return;

    setEpisode({
      ...episode,
      chatMessages: [...episode.chatMessages, { ...chatInput }],
    });
    setChatInput({ from: chatInput.from, text: '', imageUrl: '' });
  };

  const handleRemoveChatMessage = (index: number) => {
    if (!episode) return;
    setEpisode({
      ...episode,
      chatMessages: episode.chatMessages.filter((_, i) => i !== index),
    });
  };

  const handleUpdateChatMessage = (index: number, nextMessage: ChatMessage) => {
    if (!episode) return;
    setEpisode({
      ...episode,
      chatMessages: episode.chatMessages.map((msg, i) => (i === index ? nextMessage : msg)),
    });
  };

  const uploadChatImage = async (file: File) => {
    const fileRef = ref(
      storage,
      `chat-images/${seriesId}/${episodeId}/${Date.now()}-${file.name}`
    );
    await uploadBytes(fileRef, file);
    return getDownloadURL(fileRef);
  };

  const handleUploadForMessage = async (index: number, file: File | null) => {
    if (!file || !episode) return;
    try {
      setUploadingIndex(index);
      const url = await uploadChatImage(file);
      setEpisode((prev) => {
        if (!prev) return prev;
        const nextMessages = [...prev.chatMessages];
        nextMessages[index] = { ...nextMessages[index], imageUrl: url };
        return { ...prev, chatMessages: nextMessages };
      });
    } catch (error) {
      console.error('Error uploading image:', error);
      alert('Failed to upload image');
    } finally {
      setUploadingIndex(null);
    }
  };

  const handleUploadForNewMessage = async (file: File | null) => {
    if (!file) return;
    try {
      setUploadingIndex('new');
      const url = await uploadChatImage(file);
      setChatInput((prev) => ({ ...prev, imageUrl: url }));
    } catch (error) {
      console.error('Error uploading image:', error);
      alert('Failed to upload image');
    } finally {
      setUploadingIndex(null);
    }
  };

  const handleAddParticipant = () => {
    if (!episode || !participantInput.trim()) return;
    if (episode.chatParticipants?.includes(participantInput.trim())) {
      alert('This participant already exists');
      return;
    }
    const newParticipants = [...(episode.chatParticipants || []), participantInput.trim()];
    setEpisode({
      ...episode,
      chatParticipants: newParticipants,
    });
    // Set as default for next message if it's the first participant
    if (newParticipants.length === 1) {
      setChatInput({ ...chatInput, from: participantInput.trim() });
    }
    setParticipantInput('');
  };

  const handleRemoveParticipant = (name: string) => {
    if (!episode) return;
    setEpisode({
      ...episode,
      chatParticipants: episode.chatParticipants?.filter((p) => p !== name) || [],
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl text-gray-900">Loading...</div>
      </div>
    );
  }

  if (!episode || !series) {
    return null;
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
          <h1 className="text-3xl font-bold text-gray-900">Edit Episode</h1>
          <p className="text-gray-700 mt-2">
            Episode {episode.episodeNumber} of {series.title}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Episode Number <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={episode.episodeNumber}
                onChange={(e) => {
                  const nextValue = e.currentTarget.valueAsNumber;
                  setEpisode({
                    ...episode,
                    episodeNumber: Number.isNaN(nextValue) ? episode.episodeNumber : nextValue,
                  });
                }}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                min="1"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">Content Type</label>
              <select
                value={episode.contentType}
                onChange={(e) => setEpisode({ ...episode, contentType: e.target.value as 'text' | 'chat' })}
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
                value={episode.readTimeSec}
                onChange={(e) => setEpisode({ ...episode, readTimeSec: parseInt(e.target.value) || 0 })}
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
              value={episode.title}
              onChange={(e) => setEpisode({ ...episode, title: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
              placeholder="Enter episode title"
              required
            />
          </div>

          {episode.contentType === 'text' ? (
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Content <span className="text-red-500">*</span>
              </label>
              <textarea
                value={episode.contentText}
                onChange={(e) => setEpisode({ ...episode, contentText: e.target.value })}
                rows={16}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 resize-none"
                placeholder="Enter episode content..."
                required
              />
              <p className="text-xs text-gray-600 mt-1">{episode.contentText.length} characters</p>
            </div>
          ) : (
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Chat Messages <span className="text-red-500">*</span>
              </label>
              <div className="space-y-3 mb-3">
                {episode.chatMessages.map((msg, index) => {
                  const normalizedFrom = msg.from.trim().toLowerCase();
                  const isSystem = normalizedFrom === '';
                  const isMe = normalizedFrom === 'me';

                  return (
                    <div
                      key={index}
                      className={`p-3 rounded-lg flex flex-col gap-3 ${
                        isSystem
                          ? 'bg-amber-50 border border-amber-200'
                          : isMe
                            ? 'bg-blue-50 border border-blue-200'
                            : 'bg-gray-50 border border-gray-200'
                      }`}
                    >
                    <div className="flex items-start justify-between gap-3">
                      <div className="text-xs font-semibold text-gray-600">From</div>
                      <button
                        type="button"
                        onClick={() => handleRemoveChatMessage(index)}
                        className="text-gray-400 hover:text-red-600 font-bold text-lg leading-none"
                      >
                        ×
                      </button>
                    </div>
                    {episode.chatParticipants && episode.chatParticipants.length > 0 ? (
                      <select
                        value={msg.from}
                        onChange={(e) =>
                          handleUpdateChatMessage(index, { ...msg, from: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="">System</option>
                        {!episode.chatParticipants.includes(msg.from) && (
                          <option value={msg.from}>{msg.from}</option>
                        )}
                        {episode.chatParticipants.map((participant) => (
                          <option key={participant} value={participant}>
                            {participant}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={msg.from}
                        onChange={(e) =>
                          handleUpdateChatMessage(index, { ...msg, from: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Sender (optional)"
                      />
                    )}
                    <div className="text-xs font-semibold text-gray-600">Message</div>
                    <textarea
                      value={msg.text}
                      onChange={(e) =>
                        handleUpdateChatMessage(index, { ...msg, text: e.target.value })
                      }
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-y"
                      placeholder="Message text..."
                    />
                    <div className="text-xs font-semibold text-gray-600">Image URL (optional)</div>
                    <input
                      type="url"
                      value={msg.imageUrl || ''}
                      onChange={(e) =>
                        handleUpdateChatMessage(index, { ...msg, imageUrl: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="https://example.com/image.jpg"
                    />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleUploadForMessage(index, e.target.files?.[0] || null)}
                      className="text-sm text-gray-700"
                    />
                    {uploadingIndex === index ? (
                      <div className="text-xs text-gray-500">Uploading image...</div>
                    ) : null}
                    {msg.imageUrl ? (
                      <img
                        src={msg.imageUrl}
                        alt="Message attachment"
                        className="h-32 rounded-lg object-cover border border-gray-200"
                        onError={(e) => {
                          e.currentTarget.src = '';
                          e.currentTarget.alt = 'Invalid image URL';
                        }}
                      />
                    ) : null}
                    </div>
                  );
                })}
              </div>

              {/* Participants Section */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Chat Participants
                </label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {episode.chatParticipants?.map((participant) => (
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

              <div className="flex gap-2">
                {episode.chatParticipants && episode.chatParticipants.length > 0 ? (
                  <select
                    value={chatInput.from}
                    onChange={(e) => setChatInput({ ...chatInput, from: e.target.value })}
                    className="w-40 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                  >
                    <option value="">System</option>
                    {episode.chatParticipants.map((participant) => (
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
              <div>
                <input
                  type="url"
                  value={chatInput.imageUrl}
                  onChange={(e) => setChatInput({ ...chatInput, imageUrl: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                  placeholder="Image URL (optional)"
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleUploadForNewMessage(e.target.files?.[0] || null)}
                  className="mt-2 text-sm text-gray-700"
                />
                {uploadingIndex === 'new' ? (
                  <div className="text-xs text-gray-500 mt-1">Uploading image...</div>
                ) : null}
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">Thumbnail URL</label>
            <input
              type="url"
              value={episode.thumbnail}
              onChange={(e) => setEpisode({ ...episode, thumbnail: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
              placeholder="https://example.com/image.jpg"
            />
          </div>

          <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-5 rounded-xl border border-gray-200">
            <h3 className="font-semibold text-gray-900 mb-4">Episode Statistics</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              <div className="bg-white p-3 rounded-lg">
                <div className="text-gray-600 text-xs mb-1">Created</div>
                <div className="font-medium text-gray-900">{episode.createdAt.toLocaleDateString()}</div>
              </div>
              <div className="bg-white p-3 rounded-lg">
                <div className="text-gray-600 text-xs mb-1">Updated</div>
                <div className="font-medium text-gray-900">{episode.updatedAt.toLocaleDateString()}</div>
              </div>
              <div className="bg-white p-3 rounded-lg">
                <div className="text-gray-600 text-xs mb-1">Type</div>
                <div className="font-medium text-gray-900 capitalize">{episode.contentType}</div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg border border-gray-200">
            <input
              type="checkbox"
              id="isPublished"
              checked={episode.isPublished}
              onChange={(e) => setEpisode({ ...episode, isPublished: e.target.checked })}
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
