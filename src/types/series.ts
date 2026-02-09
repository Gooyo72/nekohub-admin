export interface Series {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  type: 'chat' | 'text';
  tags: string[];
  episodesCount: number;
  duration: string;
  createdAt: Date;
  format: string;
  isPublished: boolean;
  latestEpisodeNumber: number;
  latestPublishedAt: Date;
}

export interface CreateSeriesInput {
  title: string;
  description: string;
  thumbnail: string;
  type: 'chat' | 'text';
  tags: string[];
  duration: string;
  format: string;
  isPublished: boolean;
}

export interface UpdateSeriesInput extends Partial<CreateSeriesInput> {
  id: string;
  latestEpisodeNumber?: number;
}
