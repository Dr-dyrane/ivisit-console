jest.mock('../../../lib/supabase',()=>({localReviewEnabled:true}));
import {validateIviIntent,reviewIntentFromModel} from './iviIntentService';
const model={kind:'review',topic:'none',action:'oldest',group:'auto',ordinal:-1};
test('strict allowlist rejects extra fields, unauthorized writers and malformed positions',()=>{
  expect(validateIviIntent(model)).toEqual(model);
  for(const item of [{...model,id:'abc'},{...model,action:'delete'},{...model,ordinal:9},{...model,ordinal:0},{...model,kind:'guide'}])expect(validateIviIntent(item)).toBeNull();
});
test('ambiguous groups are clarified and missing groups cannot be invented',()=>{
  expect(reviewIntentFromModel(model,{groups:{requests:2,approvals:2}})).toEqual({action:'clarify',choices:['requests','approvals'],next:{action:'oldest',index:null}});
  expect(reviewIntentFromModel({...model,group:'approvals'},{groups:{requests:2}})).toEqual({action:'clarify',choices:['requests'],next:{action:'oldest',index:null}});
});
test('model-inferred navigation never opens a record directly',()=>{
  expect(reviewIntentFromModel({...model,action:'open',ordinal:1},{groups:{requests:2}})).toEqual({action:'inspect',group:'requests',index:1});
  expect(reviewIntentFromModel({...model,kind:'guide'},{groups:{requests:2}})).toBeNull();
});
