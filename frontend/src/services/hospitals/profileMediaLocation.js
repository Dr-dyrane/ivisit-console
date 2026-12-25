import { supabase } from '../../lib/supabase';
import { updateHospital } from './commands';
import { getHospital } from './queries';

export const hospitalPhotoWriteEnabled = process.env.REACT_APP_HOSPITAL_PHOTO_WRITE_ENABLED === 'true';
export const hospitalLocationWriteEnabled = process.env.REACT_APP_HOSPITAL_LOCATION_WRITE_ENABLED === 'true';
export const isSyntheticProfileDemo = process.env.REACT_APP_IVISIT_SYNTHETIC_DEMO === 'true' &&
  typeof window !== 'undefined' && window.location.hostname === '127.0.0.1';

export const PHOTO_TYPES = ['image/jpeg','image/png','image/webp'];
export function validateHospitalPhoto(file) {
  if (!file || !PHOTO_TYPES.includes(file.type)) throw new Error('Choose a JPEG, PNG or WebP photo.');
  if (!file.size || file.size > 5 * 1024 * 1024) throw new Error('Choose a photo up to 5 MB.');
  return file;
}
export function locationPayload(candidate) {
  const address = typeof candidate?.address === 'string' ? candidate.address.trim() : '';
  const { latitude, longitude } = candidate || {};
  if (!address || !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
    Math.abs(latitude)>90 || Math.abs(longitude)>180) throw new Error('Choose and confirm a location.');
  return { address, latitude, longitude };
}
export function geometryMatches(value, latitude, longitude) {
  let pair;
  if (value?.type==='Point') pair=value.coordinates;
  else if (typeof value==='string') {
    try {
      // PostgREST may return EWKB. Point coordinates are longitude, latitude.
      const hex=value.replace(/^\\x/i,'');
      if (!/^[0-9a-f]+$/i.test(hex) || hex.length%2) return false;
      const bytes=Uint8Array.from(hex.match(/../g), x=>parseInt(x,16));
      const view=new DataView(bytes.buffer);
      const byteOrder=view.getUint8(0); if(byteOrder!==0&&byteOrder!==1)return false;
      const little=byteOrder===1, raw=view.getUint32(1,little);
      if ((raw&0x0fffffff)!==1) return false;
      const hasSrid=Boolean(raw&0x20000000), offset=hasSrid?9:5;
      if (hasSrid&&view.getUint32(5,little)!==4326)return false;
      pair=[view.getFloat64(offset,little),view.getFloat64(offset+8,little)];
    } catch { return false; }
  }
  return Array.isArray(pair) && pair.length>=2 && Math.abs(pair[0]-longitude)<1e-6 && Math.abs(pair[1]-latitude)<1e-6;
}
export async function saveHospitalLocation(hospitalId,candidate) {
  if (!hospitalLocationWriteEnabled) throw new Error('Location editing is unavailable.');
  const payload=locationPayload(candidate);
  const row=await updateHospital(hospitalId,payload);
  if(row?.id!==hospitalId || row.address!==payload.address || !Number.isFinite(row.latitude) || !Number.isFinite(row.longitude) ||
    Math.abs(Number(row.latitude)-payload.latitude)>1e-6 ||
    Math.abs(Number(row.longitude)-payload.longitude)>1e-6 ||
    !geometryMatches(row.coordinates,payload.latitude,payload.longitude)) {
    throw new Error('Location could not be confirmed. Refresh before trying again.');
  }
  return row;
}
export async function replaceHospitalPhoto(hospital,file) {
  if (!hospitalPhotoWriteEnabled || !hospital?.id) throw new Error('Photo editing is unavailable.');
  validateHospitalPhoto(file);
  const body=new FormData();
  body.append('hospital_id',hospital.id);
  body.append('expected_image',hospital.image||'');
  body.append('photo',file);
  const {data,error}=await supabase.functions.invoke('hospital-media-upload',{body});
  if(error || !data?.success || data.id!==hospital.id || data.image_source!=='hospital_upload' || !data.image) {
    throw new Error('Photo update could not be confirmed. Refresh before trying again.');
  }
  const row=await getHospital(hospital.id);
  if(row?.id!==hospital.id || row.image!==data.image || row.image_source!=='hospital_upload') {
    throw new Error('Photo update could not be confirmed. Refresh before trying again.');
  }
  return row;
}
