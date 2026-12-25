jest.mock('../../lib/supabase',()=>({supabase:{functions:{invoke:jest.fn()}}}));
jest.mock('./commands',()=>({updateHospital:jest.fn()}));
jest.mock('./queries',()=>({getHospital:jest.fn()}));
const oldPhoto=process.env.REACT_APP_HOSPITAL_PHOTO_WRITE_ENABLED;
const oldLocation=process.env.REACT_APP_HOSPITAL_LOCATION_WRITE_ENABLED;
process.env.REACT_APP_HOSPITAL_PHOTO_WRITE_ENABLED='true';
process.env.REACT_APP_HOSPITAL_LOCATION_WRITE_ENABLED='true';
const {validateHospitalPhoto,locationPayload,geometryMatches,saveHospitalLocation,replaceHospitalPhoto}=require('./profileMediaLocation');
const {supabase}=require('../../lib/supabase');
const {updateHospital}=require('./commands');
const {getHospital}=require('./queries');
afterAll(()=>{if(oldPhoto===undefined)delete process.env.REACT_APP_HOSPITAL_PHOTO_WRITE_ENABLED;else process.env.REACT_APP_HOSPITAL_PHOTO_WRITE_ENABLED=oldPhoto;if(oldLocation===undefined)delete process.env.REACT_APP_HOSPITAL_LOCATION_WRITE_ENABLED;else process.env.REACT_APP_HOSPITAL_LOCATION_WRITE_ENABLED=oldLocation;});
test('location payload requires a complete valid pair, never changes place ID',()=>{
 expect(locationPayload({address:'  Test Ave ',latitude:0,longitude:1,place_id:'unchanged'})).toEqual({address:'Test Ave',latitude:0,longitude:1});
 for(const candidate of [{address:'x',latitude:null,longitude:1},{address:'x',latitude:91,longitude:0},{address:'',latitude:0,longitude:0}])expect(()=>locationPayload(candidate)).toThrow();
});
test('requires actual spatial readback, rejecting null and stale geometry',async()=>{
 const p={address:'A',latitude:6,longitude:3};
 updateHospital.mockResolvedValueOnce({...p,id:'h',coordinates:null});
 await expect(saveHospitalLocation('h',p)).rejects.toThrow('could not be confirmed');
 updateHospital.mockResolvedValueOnce({...p,id:'h',coordinates:{type:'Point',coordinates:[3,6]}});
 await expect(saveHospitalLocation('h',p)).resolves.toMatchObject(p);
 expect(updateHospital).toHaveBeenLastCalledWith('h',p);
 expect(geometryMatches('0101000020E610000000000000000008400000000000001840',6,3)).toBe(true);
 expect(geometryMatches({type:'Point',coordinates:[6,3]},6,3)).toBe(false);
});
test('photo uses authenticated multipart and verifies canonical record',async()=>{
 const photo=new File(['photo'],'photo.png',{type:'image/png'});
 expect(()=>validateHospitalPhoto(new File(['x'],'x.svg',{type:'image/svg+xml'}))).toThrow();
 supabase.functions.invoke.mockResolvedValue({data:{success:true,id:'h',image:'https://example.test/new',image_source:'hospital_upload'}});
 getHospital.mockResolvedValue({id:'h',image:'https://example.test/new',image_source:'hospital_upload'});
 await expect(replaceHospitalPhoto({id:'h',image:'https://example.test/old'},photo)).resolves.toMatchObject({image_source:'hospital_upload'});
 const [endpoint,{body}]=supabase.functions.invoke.mock.calls[0];expect(endpoint).toBe('hospital-media-upload');expect(body.get('hospital_id')).toBe('h');expect(body.get('expected_image')).toBe('https://example.test/old');expect(body.get('photo')).toBe(photo);
});
