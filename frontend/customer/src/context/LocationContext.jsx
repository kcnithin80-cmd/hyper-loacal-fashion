import { createContext, useContext, useState } from "react";

const DEFAULT_LAT = Number(import.meta.env.VITE_DEFAULT_LAT || 12.9719);
const DEFAULT_LNG = Number(import.meta.env.VITE_DEFAULT_LNG || 77.6412);

const LocationContext = createContext(null);

export function LocationProvider({ children }) {
  const [coords, setCoords] = useState({
    lat: DEFAULT_LAT,
    lng: DEFAULT_LNG,
    label: "Town center",
    isGps: false,
  });
  const [radiusKm, setRadiusKm] = useState(15);
  const [locating, setLocating] = useState(false);

  const useDeviceLocation = () =>
    new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve({ ok: false, message: "Geolocation is not supported in this browser." });
        return;
      }
      setLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCoords({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            label: "Near you",
            isGps: true,
          });
          setLocating(false);
          resolve({ ok: true });
        },
        () => {
          setLocating(false);
          resolve({ ok: false, message: "Location access declined — showing town center." });
        },
        { enableHighAccuracy: false, timeout: 8000 }
      );
    });

  return (
    <LocationContext.Provider
      value={{ coords, radiusKm, setRadiusKm, locating, useDeviceLocation }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useLocationCoords() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error("useLocationCoords must be used inside LocationProvider");
  return ctx;
}
