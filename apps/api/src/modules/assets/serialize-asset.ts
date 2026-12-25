export function serializeAsset(asset: {
  _id: string;
  type: string;
  location?: { lat: number; lng: number } | null;
  fuelPct: number;
  lastServiceDate: Date;
  faultCodes: string[];
  status: string;
  statusReasons: Array<{ ruleId: string; severity: string; message: string }>;
  version: number;
}) {
  if (!asset.location) {
    throw new Error("Asset location is missing");
  }

  return {
    id: asset._id,
    type: asset.type,
    location: asset.location,
    fuelPct: asset.fuelPct,
    lastServiceDate: asset.lastServiceDate.toISOString().slice(0, 10),
    faultCodes: asset.faultCodes,
    status: asset.status,
    statusReasons: asset.statusReasons,
    version: asset.version,
  };
}
