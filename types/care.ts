// Types for features that are UI-only / placeholder for this version
// (patient<->guardian requests, wheelchair remote control, home automation,
// cameras, profiles, history log). None of this is wired to a real backend
// yet - see ControlsContext.tsx. Real sensor data lives in types/sensor.ts
// and must never be mixed with this file's mock state.

export type RequestType =
  | "water"
  | "food"
  | "bathroom"
  | "assistance"
  | "call"
  | "emergency"
  | "general";

export interface PatientRequest {
  id: string;
  type: RequestType;
  label: string;
  timestamp: number;
  status: "pending" | "acknowledged" | "resolved";
}

export type DeviceKind = "light" | "fan" | "ac" | "outlet" | "other";

export interface HomeDevice {
  id: string;
  room: string;
  name: string;
  kind: DeviceKind;
  on: boolean;
}

export interface CameraFeed {
  id: string;
  name: string;
  location: string;
  connected: boolean; // always false for now - never fake a live feed
}

export type WheelchairMode = "manual" | "assisted" | "auto";

export interface WheelchairControlState {
  enabled: boolean;
  mode: WheelchairMode;
  motorLeft: "ready" | "fault";
  motorRight: "ready" | "fault";
  emergencyStopped: boolean;
}

export interface EmergencyContact {
  id: string;
  name: string;
  relation: string;
  phone: string;
}

export interface GuardianProfile {
  name: string;
  relation: string;
  phone: string;
  email: string;
}

export interface PatientProfile {
  name: string;
  age: number;
  condition: string;
  wheelchairId: string;
}

export type HistoryCategory =
  | "health"
  | "alert"
  | "request"
  | "wheelchair"
  | "battery"
  | "location";

export interface HistoryEvent {
  id: string;
  category: HistoryCategory;
  title: string;
  detail: string;
  timestamp: number;
}
