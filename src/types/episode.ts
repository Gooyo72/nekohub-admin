export interface ChatMessage {
  from: string; // Name of the sender (e.g., 'me', 'John', 'Sarah', etc.)
  text: string;
  imageUrl?: string;
}

export interface Episode {
  id: string;
  seriesId: string;
  episodeNumber: number;
  title: string;
  readTimeSec: number;
  contentType: 'text' | 'chat';
  contentText: string;
  chatMessages: ChatMessage[];
  chatParticipants?: string[]; // List of participant names for chat episodes
  thumbnail?: string;
  isPublished: boolean;
  publishedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateEpisodeInput {
  seriesId: string;
  episodeNumber: number;
  title: string;
  readTimeSec: number;
  contentType: 'text' | 'chat';
  contentText: string;
  chatMessages: ChatMessage[];
  chatParticipants?: string[];
  thumbnail?: string;
  isPublished: boolean;
}

export interface UpdateEpisodeInput extends Partial<CreateEpisodeInput> {
  id: string;
}
