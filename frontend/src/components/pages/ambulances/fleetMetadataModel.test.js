import {canEditMetadata,parseMetadataDraft,metadataValueMatches,duplicateMetadata,exactMetadataPayload} from './fleetMetadataModel';
test('only authorized metadata, idle change guard and structured crew preservation',()=>{
 const record={status:'offline',current_call:null,crew:{members:[{id:'staff',name:'Name'}]}};
 expect(canEditMetadata(record,'crew')).toBe(false);
 expect(canEditMetadata(record,'type')).toBe(true);
 expect(canEditMetadata({...record,current_call:'request'},'type')).toBe(false);
 expect(canEditMetadata({status:null},'call_sign')).toBe(false);
 expect(canEditMetadata(record,'status')).toBe(false);
 expect(parseMetadataDraft('type','unknown').valid).toBe(false);
 expect(parseMetadataDraft('vehicle_number','')).toEqual({valid:true,value:''});
 expect(parseMetadataDraft('crew','Alpha, Beta').value).toEqual(['Alpha','Beta']);
 expect(metadataValueMatches({crew:['Alpha','Beta']},'crew',['Alpha','Beta'])).toBe(true);
 expect(metadataValueMatches(record,'crew',['Name'])).toBe(false);
 expect(duplicateMetadata([{id:'other',hospital_id:'h',call_sign:'a1'}],'one','h','call_sign','A1')).toBe(true);
 expect(()=>exactMetadataPayload({id:'one',status:'available'})).toThrow();
 expect(()=>exactMetadataPayload({id:'one',type:'ALS',license_plate:'X'})).toThrow();
 expect(exactMetadataPayload({id:'one',type:'ALS'})).toEqual({id:'one',payload:{type:'ALS'}});
});
