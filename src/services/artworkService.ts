import axios from 'axios';
import type { ArtworkApiResponse } from '../types/Artwork';

const API_URL = 'https://api.artic.edu/api/v1/artworks';

export const fetchArtworks = async (page: number = 1, limit: number = 12): Promise<ArtworkApiResponse> => {
  const response = await axios.get(API_URL, {
    params: {
      page,
      limit,
      fields: 'id,title,place_of_origin,artist_display,inscriptions,date_start,date_end'
    }
  });
  return response.data;
};