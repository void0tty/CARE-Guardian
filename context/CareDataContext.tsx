"use client";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useMQTT } from "@/hooks/useMQTT";
import { useAlerts } from "@/hooks/useAlerts";
import { useLive } from "./LiveContext";
import { AlertItem, DEFAULT_THRESHOLDS, SensorState, Thresholds } from "@/types/sensor";
export type CareHistory = { time:number; hr:number|null; spo2:number|null; roomTemp:number|null; humidity:number|null; deviceTemp:number|null };
interface CareDataContextValue { state:SensorState; mode:"live"|"demo"; setMode:(m:"live"|"demo")=>void; brokerStatus:"connecting"|"connected"|"disconnected"|"error"; rawLast:unknown; alerts:AlertItem[]; acknowledge:(id:string)=>void; thresholds:Thresholds; setThresholds:(t:Thresholds)=>void; history:CareHistory[]; }
const CareDataContext=createContext<CareDataContextValue|null>(null);
export function CareDataProvider({children}:{children:React.ReactNode}){
  const { sensors, bridge, settings, saveSettings, canWrite } = useLive();
  const [thresholds,setT]=useState<Thresholds>(DEFAULT_THRESHOLDS);
  const loaded = React.useRef(false);
  useEffect(()=>{ if(settings && !loaded.current){ loaded.current=true; if(settings.thresholds) setT(t=>({...t,...settings.thresholds as Partial<Thresholds>})); } },[settings]);
  const setThresholds=useCallback((t:Thresholds)=>{ setT(t); if(canWrite) saveSettings({thresholds:t as unknown as Record<string,number>}); },[saveSettings,canWrite]);
  const bs = bridge.state==="connected"?"connected":bridge.state==="error"?"error":bridge.state==="connecting"?"connecting":"disconnected";
  const {state,mode,setMode,brokerStatus,rawLast}=useMQTT(thresholds, sensors, bs);
  const {alerts,acknowledge}=useAlerts(state,thresholds);
  const [history,setHistory]=useState<CareHistory[]>([]);
  useEffect(()=>{ if(!state.lastUpdate) return; setHistory(prev=>{ const next=[...prev,{time:state.lastUpdate!,hr:state.heartRate.value,spo2:state.spo2.value,roomTemp:state.roomTemp.value,humidity:state.humidity.value,deviceTemp:state.deviceTemp.value}]; return next.slice(-48); }); },[state.lastUpdate]);
  return <CareDataContext.Provider value={{state,mode,setMode,brokerStatus,rawLast,alerts,acknowledge,thresholds,setThresholds,history}}>{children}</CareDataContext.Provider> }
export function useCareData(){ const ctx=useContext(CareDataContext); if(!ctx) throw new Error("useCareData must be used within CareDataProvider"); return ctx; }
