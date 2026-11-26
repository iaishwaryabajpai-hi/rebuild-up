import { randomUUID } from 'node:crypto';

interface Drug {id:string;genericName:string;strength:string;route:string}
interface Draft {sigText:string;doseValue:number;doseUnit:string;frequency:string;startDate:string}
export async function screenDraft(actorId:string,patientId:string,drug:Drug,regimen:Drug[],allergies:string[],draft:Draft) {
  const endpoint=process.env.CDS_ORDER_SIGN_URL;
  const token=process.env.CDS_ORDER_SIGN_TOKEN;
  if(!endpoint || !token) return {status:'unconfigured',cards:[]};
  try {
    const url=new URL(endpoint);
    if(url.protocol!=='https:' || url.username || url.password)throw new Error();
    const subject={reference:'Patient/'+patientId};
    const medication=(item:Drug,status:string)=>({resourceType:'MedicationRequest',id:item.id,status,intent:'order',subject,
      medicationCodeableConcept:{text:[item.genericName,item.strength].join(' ')}});
    const resource={...medication(drug,'draft'),dosageInstruction:[{text:draft.sigText,route:{text:drug.route},
      timing:{code:{text:draft.frequency},repeat:{boundsPeriod:{start:draft.startDate}}},doseAndRate:[{doseQuantity:{value:draft.doseValue,unit:draft.doseUnit}}]}]};
    const bundle=(resources:object[])=>({resourceType:'Bundle',type:'collection',entry:resources.map(resource=>({resource}))});
    const response=await fetch(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify({hook:'order-sign',hookInstance:randomUUID(),context:{userId:'Practitioner/'+actorId,patientId,draftOrders:bundle([resource])},
        prefetch:{activeMedications:bundle(regimen.filter(m=>m.id!==drug.id).map(m=>medication(m,'active'))),
          allergies:bundle(allergies.map(text=>({resourceType:'AllergyIntolerance',patient:subject,code:{text}})))}})});
    if(!response.ok)throw new Error();
    const result=await response.json() as {cards?:{summary:string;detail?:string;indicator:string;source?:{label?:string}}[]};
    if(!Array.isArray(result.cards) || result.cards.some(c=>!c || typeof c.summary!=='string' || !['info','warning','critical'].includes(c.indicator) || (c.detail!=null && typeof c.detail!=='string')))throw new Error();
    return {status:'received',cards:result.cards.map(c=>({summary:c.summary,detail:c.detail,indicator:c.indicator,source:typeof c.source?.label==='string'?c.source.label:undefined}))};
  }catch{return {status:'unavailable',cards:[]}}
}
