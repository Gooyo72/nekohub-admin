import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  where,
  Timestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Series, CreateSeriesInput, UpdateSeriesInput } from '@/types/series';

const COLLECTION_NAME = 'series';

// Helper function to convert Firestore data to Series type
const convertToSeries = (id: string, data: any): Series => {
  return {
    id,
    title: data.title || '',
    description: data.description || '',
    thumbnail: data.thumbnail || '',
    type: data.type || 'text',
    tags: data.tags || [],
    episodesCount: data.episodesCount || 0,
    duration: data.duration || '',
    createdAt: data.createdAt?.toDate() || new Date(),
    format: data.format || '',
    isPublished: data.isPublished || false,
    latestEpisodeNumber: data.latestEpisodeNumber || 0,
    latestPublishedAt: data.latestPublishedAt?.toDate() || new Date(),
  };
};

// Get all series
export const getAllSeries = async (): Promise<Series[]> => {
  try {
    const q = query(collection(db, COLLECTION_NAME), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => convertToSeries(doc.id, doc.data()));
  } catch (error) {
    console.error('Error fetching series:', error);
    throw error;
  }
};

// Get series by ID
export const getSeriesById = async (id: string): Promise<Series | null> => {
  try {
    const docRef = doc(db, COLLECTION_NAME, id);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return convertToSeries(docSnap.id, docSnap.data());
    }
    return null;
  } catch (error) {
    console.error('Error fetching series:', error);
    throw error;
  }
};

// Create new series
export const createSeries = async (input: CreateSeriesInput): Promise<string> => {
  try {
    const now = Timestamp.now();
    const docRef = await addDoc(collection(db, COLLECTION_NAME), {
      ...input,
      createdAt: now,
      latestEpisodeNumber: 0,
      episodesCount: 0,
      latestPublishedAt: now,
    });
    return docRef.id;
  } catch (error) {
    console.error('Error creating series:', error);
    throw error;
  }
};

// Update series
export const updateSeries = async (input: UpdateSeriesInput): Promise<void> => {
  try {
    const { id, ...updateData } = input;
    const docRef = doc(db, COLLECTION_NAME, id);
    await updateDoc(docRef, {
      ...updateData,
      latestPublishedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error('Error updating series:', error);
    throw error;
  }
};

// Delete series
export const deleteSeries = async (id: string): Promise<void> => {
  try {
    const docRef = doc(db, COLLECTION_NAME, id);
    await deleteDoc(docRef);
  } catch (error) {
    console.error('Error deleting series:', error);
    throw error;
  }
};

// Search series by title
export const searchSeriesByTitle = async (searchTerm: string): Promise<Series[]> => {
  try {
    const q = query(collection(db, COLLECTION_NAME));
    const querySnapshot = await getDocs(q);
    const allSeries = querySnapshot.docs.map((doc) => convertToSeries(doc.id, doc.data()));

    // Client-side filtering (Firestore doesn't support full-text search)
    return allSeries.filter((series) =>
      series.title.toLowerCase().includes(searchTerm.toLowerCase())
    );
  } catch (error) {
    console.error('Error searching series:', error);
    throw error;
  }
};

// Get series by type
export const getSeriesByType = async (type: 'chat' | 'text'): Promise<Series[]> => {
  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      where('type', '==', type),
      orderBy('createdAt', 'desc')
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => convertToSeries(doc.id, doc.data()));
  } catch (error) {
    console.error('Error fetching series by type:', error);
    throw error;
  }
};

// Get published series only
export const getPublishedSeries = async (): Promise<Series[]> => {
  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      where('isPublished', '==', true),
      orderBy('latestPublishedAt', 'desc')
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => convertToSeries(doc.id, doc.data()));
  } catch (error) {
    console.error('Error fetching published series:', error);
    throw error;
  }
};
