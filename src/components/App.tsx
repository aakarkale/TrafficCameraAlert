"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AlertBanner from "@/components/AlertBanner";
import BottomSheet from "@/components/BottomSheet";
import CameraList from "@/components/CameraList";
import { useAlerts } from "@/hooks/useAlerts";
import { useCameras } from "@/hooks/useCameras";
import { useGeolocation } from "@/hooks/useGeolocation";
import { unlockAudio } from "@/lib/audio";

// Leaflet touches `window` at import time — client-only, no SSR.
const CameraMap = dynamic(() => import("@/components/CameraMap"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center text-sm text-gray-400">
      Loading map…
    </div>
  ),
});

export type View = "map" | "list";

function AppInner() {
  const [view, setView] = useState<View>("map");
  const [muted, setMuted] = useState(false);

  const geo = useGeolocation();
  const { cameras, isScanning, isLoading } = useCameras(geo.position);
  const activeAlert = useAlerts(geo.position, cameras, muted);

  // Audio can only start after a user gesture — unlock on the first one.
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  return (
    <main className="relative h-dvh w-full overflow-hidden">
      <div className="absolute inset-0">
        {view === "map" ? (
          <CameraMap
            cameras={cameras}
            position={geo.position}
            accuracy={geo.accuracy}
            activeAlert={activeAlert}
          />
        ) : (
          <CameraList cameras={cameras} position={geo.position} />
        )}
      </div>

      <AlertBanner alert={activeAlert} />

      <BottomSheet
        view={view}
        onViewChange={setView}
        muted={muted}
        onMutedChange={setMuted}
        speedMph={geo.speedMph}
        accuracy={geo.accuracy}
        geoError={geo.error}
        cameraCount={cameras.length}
        isScanning={isScanning}
        isLoadingCameras={isLoading}
        hasFix={geo.position !== null}
      />
    </main>
  );
}

export default function App() {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <AppInner />
    </QueryClientProvider>
  );
}
