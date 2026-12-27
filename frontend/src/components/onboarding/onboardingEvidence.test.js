import {evidenceValid,evidenceFileError,evidenceKey} from './onboardingEvidence';
test('evidence rejects zero bytes, unsupported MIME, oversize and backend-invalid names',()=>{
 const file={name:'valid.pdf',type:'application/pdf',size:10,lastModified:1};
 expect(evidenceValid([{file}])).toBe(true);
 for(const invalid of [{...file,size:0},{...file,size:10485761},{...file,type:'text/plain'},{...file,name:'x'.repeat(181)}]){
  expect(evidenceFileError(invalid)).not.toBe('');
  expect(evidenceValid([{file:invalid}])).toBe(false);
 }
 expect(evidenceValid(Array(4).fill({file}))).toBe(false);
 expect(evidenceKey(file)).toBe(evidenceKey({...file}));
});
