
import { supabase } from "../supabaseClient";
import { Beat, User } from '../types';

const BEATS_TABLE = 'beats';
const PROFILES_TABLE = 'profiles';

const logSupaError = (context: string, error: any) => {
  console.group(`GTL SUPABASE ERROR: ${context}`);
  console.error("Message:", error.message);
  console.error("Code:", error.code);
  console.groupEnd();
};

export const registerUser = async (user: User): Promise<void> => {
  try {
    const { error } = await supabase
      .from(PROFILES_TABLE)
      .upsert({
        id: user.id,
        username: user.username,
        email: user.email.toLowerCase(),
        is_admin: user.isAdmin || false,
        created_at: new Date().toISOString()
      }, { onConflict: 'email' });

    if (error) {
      if (error.code === '42501') throw new Error("PROFILES_RLS_BLOCKED");
      throw error;
    }
  } catch (err: any) {
    if (err.message === "PROFILES_RLS_BLOCKED") throw err;
    throw new Error(err.message || "Failed to register profile.");
  }
};

export const getUser = async (email: string): Promise<User | null> => {
  try {
    const { data, error } = await supabase
      .from(PROFILES_TABLE)
      .select('*')
      .eq('email', email.toLowerCase())
      .maybeSingle();

    if (error) {
      if (error.code === '42501') throw new Error("PROFILES_RLS_BLOCKED");
      throw error;
    }
    return data ? { id: data.id, username: data.username, email: data.email, isAdmin: data.is_admin } : null;
  } catch (err: any) {
    return null;
  }
};

export const saveBeat = async (beat: Beat, audioBlob?: Blob, coverBlob?: Blob): Promise<string> => {
  let audioUrl = beat.audioUrl;
  let coverUrl = beat.coverUrl;
  const timestamp = Date.now();

  try {
    if (audioBlob) {
      const fileName = `audio_${beat.id}_${timestamp}.mp3`;
      const { error: uploadError } = await supabase.storage
        .from('audio')
        .upload(fileName, audioBlob, { upsert: true, contentType: 'audio/mpeg' });
      
      if (uploadError) {
        if (uploadError.message.includes("Bucket not found")) {
          throw new Error("BUCKET_MISSING_AUDIO");
        }
        throw uploadError;
      }
      const { data: publicUrl } = supabase.storage.from('audio').getPublicUrl(fileName);
      audioUrl = publicUrl.publicUrl;
    }

    if (coverBlob) {
      const fileName = `cover_${beat.id}_${timestamp}.jpg`;
      const { error: uploadError } = await supabase.storage
        .from('covers')
        .upload(fileName, coverBlob, { upsert: true, contentType: 'image/jpeg' });

      if (uploadError) {
        if (uploadError.message.includes("Bucket not found")) {
          throw new Error("BUCKET_MISSING_COVERS");
        }
        throw uploadError;
      }
      const { data: publicUrl } = supabase.storage.from('covers').getPublicUrl(fileName);
      coverUrl = publicUrl.publicUrl;
    }

    const { error: dbError } = await supabase
      .from(BEATS_TABLE)
      .insert([{
        id: beat.id,
        title: beat.title,
        producer: beat.producer,
        genre: beat.genre,
        bpm: beat.bpm,
        price: beat.price,
        audio_url: audioUrl,
        cover_url: coverUrl,
        mood: beat.mood,
        description: beat.description,
        is_hot: beat.isHot || false,
        is_trending: beat.isTrending || false,
        created_at: new Date().toISOString()
      }]);

    if (dbError) throw dbError;
    return beat.id;
  } catch (error: any) {
    if (error.message === "BUCKET_MISSING_AUDIO") throw new Error("The 'audio' storage bucket was not found. Create it in Supabase Storage and make it PUBLIC.");
    if (error.message === "BUCKET_MISSING_COVERS") throw new Error("The 'covers' storage bucket was not found. Create it in Supabase Storage and make it PUBLIC.");
    throw error;
  }
};

export const getAllBeats = async (): Promise<Beat[]> => {
  try {
    const { data, error } = await supabase
      .from(BEATS_TABLE)
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      if (error.code === '42501') throw new Error("RLS_ERROR");
      return [];
    }

    return data.map(b => ({
      id: b.id,
      title: b.title,
      producer: b.producer,
      genre: b.genre,
      bpm: b.bpm,
      price: b.price,
      audioUrl: b.audio_url,
      coverUrl: b.cover_url,
      mood: b.mood || [],
      description: b.description,
      isHot: b.is_hot,
      isTrending: b.is_trending,
      key: 'C Minor'
    }));
  } catch (err: any) {
    if (err.message === "RLS_ERROR") throw err;
    return [];
  }
};

export const subscribeToBeats = (callback: (beats: Beat[]) => void) => {
  getAllBeats().then(callback);
  const channel = supabase
    .channel('realtime_beats_changes')
    .on('postgres_changes', { event: '*', table: BEATS_TABLE }, () => {
      getAllBeats().then(callback);
    })
    .subscribe();
  return () => supabase.removeChannel(channel);
};

export const deleteBeat = async (id: string): Promise<void> => {
  const { error } = await supabase.from(BEATS_TABLE).delete().eq('id', id);
  if (error) throw error;
};
