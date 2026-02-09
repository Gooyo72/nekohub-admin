import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  Timestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Episode, CreateEpisodeInput, UpdateEpisodeInput } from '@/types/episode';

// Helper function to convert Firestore data to Episode type
const convertToEpisode = (id: string, data: any): Episode => {
  return {
    id,
    seriesId: data.seriesId || '',
    episodeNumber: data.episodeNumber || 0,
    title: data.title || '',
    readTimeSec: data.readTimeSec || 0,
    contentType: data.contentType || 'text',
    contentText: data.contentText || '',
    chatMessages: data.chatMessages || [],
    chatParticipants: data.chatParticipants || [],
    thumbnail: data.thumbnail || '',
    isPublished: data.isPublished || false,
    publishedAt: data.publishedAt?.toDate() || new Date(),
    createdAt: data.createdAt?.toDate() || new Date(),
    updatedAt: data.updatedAt?.toDate() || new Date(),
  };
};

// Get all episodes for a series (subcollection)
export const getEpisodesBySeriesId = async (seriesId: string): Promise<Episode[]> => {
  try {
    // Episodes are stored as subcollection: series/{seriesId}/episodes
    const episodesRef = collection(db, 'series', seriesId, 'episodes');
    const querySnapshot = await getDocs(episodesRef);
    const episodes = querySnapshot.docs.map((doc) => convertToEpisode(doc.id, doc.data()));

    // Sort on client-side
    return episodes.sort((a, b) => a.episodeNumber - b.episodeNumber);
  } catch (error) {
    console.error('Error fetching episodes:', error);
    throw error;
  }
};

// Get episode by ID
export const getEpisodeById = async (episodeId: string, seriesId?: string): Promise<Episode | null> => {
  try {
    // If seriesId is provided, use subcollection path
    if (seriesId) {
      const docRef = doc(db, 'series', seriesId, 'episodes', episodeId);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        return convertToEpisode(docSnap.id, docSnap.data());
      }
    }
    return null;
  } catch (error) {
    console.error('Error fetching episode:', error);
    throw error;
  }
};

// Helper: Update series episode count and latest episode number
const updateSeriesEpisodeCount = async (seriesId: string): Promise<void> => {
  try {
    const episodesRef = collection(db, 'series', seriesId, 'episodes');
    const snapshot = await getDocs(episodesRef);
    const count = snapshot.size;

    // Find the latest (highest) episode number
    let latestEpisodeNumber = 0;
    snapshot.docs.forEach((doc) => {
      const episodeNum = doc.data().episodeNumber || 0;
      if (episodeNum > latestEpisodeNumber) {
        latestEpisodeNumber = episodeNum;
      }
    });

    const seriesRef = doc(db, 'series', seriesId);
    await updateDoc(seriesRef, {
      episodesCount: count,
      latestEpisodeNumber: latestEpisodeNumber,
    });
  } catch (error) {
    console.error('Error updating series episode count:', error);
    // Don't throw - this is a non-critical update
  }
};

// Create new episode in subcollection
export const createEpisode = async (input: CreateEpisodeInput): Promise<string> => {
  try {
    const now = Timestamp.now();
    const { seriesId, ...episodeData } = input;

    // Create in subcollection: series/{seriesId}/episodes
    const episodesRef = collection(db, 'series', seriesId, 'episodes');
    const docRef = await addDoc(episodesRef, {
      ...episodeData,
      createdAt: now,
      updatedAt: now,
      publishedAt: input.isPublished ? now : null,
    });

    // Update series episode count
    await updateSeriesEpisodeCount(seriesId);

    return docRef.id;
  } catch (error) {
    console.error('Error creating episode:', error);
    throw error;
  }
};

// Update episode in subcollection
export const updateEpisode = async (input: UpdateEpisodeInput, seriesId: string): Promise<void> => {
  try {
    const { id, seriesId: _, ...updateData } = input;
    const docRef = doc(db, 'series', seriesId, 'episodes', id);

    const updates: Record<string, unknown> = {
      ...Object.fromEntries(Object.entries(updateData).filter(([, value]) => value !== undefined)),
      updatedAt: Timestamp.now(),
    };

    // Update publishedAt if publishing for the first time
    if (updateData.isPublished) {
      const currentDoc = await getDoc(docRef);
      if (currentDoc.exists() && !currentDoc.data().isPublished) {
        updates.publishedAt = Timestamp.now();
      }
    }

    await updateDoc(docRef, updates);
  } catch (error) {
    console.error('Error updating episode:', error);
    throw error;
  }
};

// Delete episode from subcollection
export const deleteEpisode = async (episodeId: string, seriesId: string): Promise<void> => {
  try {
    const docRef = doc(db, 'series', seriesId, 'episodes', episodeId);
    await deleteDoc(docRef);

    // Update series episode count
    await updateSeriesEpisodeCount(seriesId);
  } catch (error) {
    console.error('Error deleting episode:', error);
    throw error;
  }
};

// Get published episodes only
export const getPublishedEpisodesBySeriesId = async (seriesId: string): Promise<Episode[]> => {
  try {
    const episodesRef = collection(db, 'series', seriesId, 'episodes');
    const querySnapshot = await getDocs(episodesRef);
    const episodes = querySnapshot.docs.map((doc) => convertToEpisode(doc.id, doc.data()));

    // Filter published and sort on client-side
    return episodes
      .filter((ep) => ep.isPublished)
      .sort((a, b) => a.episodeNumber - b.episodeNumber);
  } catch (error) {
    console.error('Error fetching published episodes:', error);
    throw error;
  }
};
