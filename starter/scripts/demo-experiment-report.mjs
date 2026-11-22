import { experimentReport } from './experiment-report.mjs'
import { getVariant, PRICING_EXPERIMENT } from '../shared/experiment.mjs'
let sequence=0
const uuid=()=>`${(++sequence).toString(16).padStart(8,'0')}-1111-4111-8111-111111111111`
const ids={control:[],variant:[]}
while(ids.control.length<4||ids.variant.length<4){const id=uuid(),variant=getVariant(PRICING_EXPERIMENT,id);if(ids[variant].length<4)ids[variant].push(id)}
const events=[]
const add=(id,event,ts,props={})=>events.push({schema_version:2,anon_id:id,session_id:id,event_id:uuid(),event,ts,path:'/',props})
for(const [variant,group] of Object.entries(ids)) for(let i=0;i<group.length;i++){
 const id=group[i],pending=i===3
 add(id,'experiment_eligible',pending?'2026-08-14T00:00:00Z':'2026-08-01T00:00:00Z',{experiment:PRICING_EXPERIMENT,variant})
 if(pending)continue
 if(i<2)add(id,'experiment_exposure','2026-08-01T00:01:00Z',{experiment:PRICING_EXPERIMENT,variant})
 if(i<(variant==='variant'?2:1))add(id,'add_to_cart','2026-08-02T00:00:00Z',{sku:'DRIFT-COVER-QUEEN',quantity:1})
 if(i===0)add(id,'email_capture','2026-08-02T00:00:00Z',{capture_id:uuid(),placement:'after_pricing',subscription:'product_updates'})
}
console.log(JSON.stringify({synthetic:true,description:'Tiny deterministic fixture to verify report behavior, never evidence of uplift.',...experimentReport(events,{now:'2026-08-15T00:00:00Z'})},null,2))
