import React,{useEffect,useState} from 'react';
import {View,Text,TouchableOpacity,ScrollView} from 'react-native';
import {api} from '../api/client';

export interface ColdChainLiveTrackerProps {
  scheduledDate?: string;
  timeSlot?: string;
  onClose?: () => void;
  visitId?: string;
  nurseName?: string;
  nurseRole?: string;
  nurseAvatar?: string;
  carrierId?: string;
  currentTemp?: number;
  targetSite?: string;
  patientConfirmedDone?: boolean;
  nurseConfirmedDone?: boolean;
  onPatientDone?: (visitId: string) => Promise<void> | void;
  onNurseDone?: (visitId: string) => Promise<void> | void;
  onAdministered?: (visitId: string) => Promise<void> | void;
}

export function ColdChainLiveTracker({onClose}:ColdChainLiveTrackerProps){
  const [rows,setRows]=useState<Awaited<ReturnType<typeof api.myShipments>>>([]);
  const [loading,setLoading]=useState(true),[error,setError]=useState(''),[refresh,setRefresh]=useState(0);
  useEffect(()=>{
    let active=true,busy=false;
    async function load(){if(busy)return;busy=true;
      try{const result=await api.myShipments();if(active){setRows(result);setError('')}}
      catch{if(active)setError('Could not refresh shipment readings. Check the recorded time.')}
      finally{busy=false;if(active)setLoading(false)}
    }
    void load();const timer=setInterval(()=>void load(),30000);
    return ()=>{active=false;clearInterval(timer)};
  },[refresh]);
  return <ScrollView contentContainerStyle={{padding:20,gap:14,backgroundColor:'white'}}>
    <Text style={{fontSize:22,fontWeight:'600'}}>Shipment temperature</Text>
    {error && <Text accessibilityRole="alert">{error}</Text>}
    {loading?<Text>Loading shipments…</Text>:!rows.length && !error && <Text>No temperature-controlled shipment has been assigned.</Text>}
    {rows.map(s=><View key={s.id} style={{gap:8,paddingVertical:12}}><Text style={{fontWeight:'600'}}>{s.awbNumber || s.id.slice(-6)} · {s.status.replace(/_/g,' ')}</Text>
      {s.events.length?s.events.map(r=><Text key={r.id}>{r.tempCelsius} °C · {new Date(r.timestamp).toLocaleString()}</Text>):<Text>Awaiting the first sensor reading.</Text>}</View>)}
    <TouchableOpacity accessibilityRole="button" onPress={()=>setRefresh(v=>v+1)}><Text>Refresh readings</Text></TouchableOpacity>
    {onClose && <TouchableOpacity accessibilityRole="button" onPress={onClose}><Text>Close</Text></TouchableOpacity>}
  </ScrollView>;
}
