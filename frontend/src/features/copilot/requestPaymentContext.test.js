import {explainRequestPayment} from './requestPaymentContext';
import {COPILOT_ACTION_IDS} from './model/copilotContracts';
const proposal={actionId:COPILOT_ACTION_IDS.EMERGENCY_EXPLAIN_NEXT_ACTION,evidence:[{label:'Payment',value:'Cash owed · $45.00 · Pending'}]};
test.each(['What does the $45 recorded payment total cover?','Could you break down this charge?','How was the cash total calculated?','Which fees are included?'])('payment explanation is grounded and does not infer line items: %s',question=>{
 const answer=explainRequestPayment(question,proposal);
 expect(answer.body).toContain('$45.00');
 expect(answer.body).toContain('itemized breakdown isn’t available');
 expect(answer.body).not.toContain('Check the payment details');
});
test('question amount is never evidence, and a how-to action is not executed',()=>{
 expect(explainRequestPayment('What does the $999 total cover?',proposal).body).not.toContain('999');
 expect(explainRequestPayment('How do I refund the payment?',proposal)).toBeNull();
 expect(explainRequestPayment('What is the payment total?',{...proposal,evidence:[]}).body).toContain('aren’t available');
 expect(explainRequestPayment('What is the payment total?',null)).toBeNull();
});

test('uses the rendered numeric currency format from the request mapper',()=>{
 const answer=explainRequestPayment('What does this amount include?',{...proposal,evidence:[{label:'Payment',value:'Cash owed · 45.00 USD · Pending'}]});
 expect(answer.body).toContain('45.00 USD');
});
