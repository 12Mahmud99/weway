import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { LogOut, MapPin } from "lucide-react";
import clsx from "clsx";
import ErrorBoundary from "./components/ErrorBoundary";
import FallbackMap from "./components/FallbackMap";
import LocateMeButton from "./components/LocateMeButton";
import CoordinateBar from "./components/CoordinateBar";
import MovementBadge from "./components/MovementBadge";
import UsersPanel from "./components/UsersPanel";
import AuthScreen from "./components/auth/AuthScreen";
import ResetPasswordScreen from "./components/auth/ResetPasswordScreen";
import VerifyEmailScreen from "./components/auth/VerifyEmailScreen";
import { useMapStore } from "./store/useMapStore";
import { useAuthStore } from "./store/authStore";
import { createSocketClient } from "./services/realtime";
import { api } from "./services/api";
import type { ApiUser } from "./services/api";
import { useGeolocation } from "./hooks/useGeolocation";
import type {
  Coordinates,
  FocusTarget,
  MapUser,
} from "./types";
import { config } from "./config";

const MAPBOX_TOKEN =
  import.meta.env.REACT_APP_MAPBOX_TOKEN ??
  import.meta.env.VITE_MAPBOX_TOKEN ??
  "";

const MapCanvas = lazy(() => import("./components/MapCanvas"));

export default function App() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const user = useAuthStore((state) => state.user);
  const setSession = useAuthStore((state) => state.setSession);
  const updateUser = useAuthStore((state) => state.updateUser);
  const clearSession = useAuthStore((state) => state.clearSession);
  const [bootstrapping, setBootstrapping] = useState(true);

  useEffect(() => {
    let active = true;

    async function bootstrap(): Promise<void> {
      if (!accessToken) {
        setBootstrapping(false);
        return;
      }
      try {
        const result = await api.me(accessToken);
        if (active) {
          updateUser(result.user);
        }
      } catch {
        if (active) {
          clearSession();
        }
      } finally {
        if (active) {
          setBootstrapping(false);
        }
      }
    }

    void bootstrap();
    return () => {
      active = false;
    };
  }, [accessToken, updateUser, clearSession]);

  const handleLogout = useCallback(async () => {
    try {
      await api.signout();
    } catch {
      // best-effort server-side revocation
    }
    const mapState = useMapStore.getState();
    mapState.clearSelf();
    mapState.setUsers([]);
    clearSession();
  }, [clearSession]);

  if (bootstrapping) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-slate-400">
        Loading…
      </div>
    );
  }

  const pathname = window.location.pathname;
  if (pathname === "/reset-password") {
    return <ResetPasswordScreen />;
  }
  if (pathname === "/verify-email") {
    return <VerifyEmailScreen />;
  }

  if (!user || !accessToken) {
    return <AuthScreen onAuthed={setSession} />;
  }

  return (
    <MapApp
      token={MAPBOX_TOKEN}
      user={user}
      accessToken={accessToken}
      onLogout={handleLogout}
    />
  );
}

interface MapAppProps {
  token: string;
  user: ApiUser;
  accessToken: string;
  onLogout: () => void;
}

function MapApp({
  token,
  user,
  accessToken,
  onLogout,
}: MapAppProps) {
  const [focus, setFocus] = useState<FocusTarget | null>(null);

  const viewState = useMapStore((state) => state.viewState);
  const setViewState = useMapStore((state) => state.setViewState);
  const self = useMapStore((state) => state.self);
  const setSelfLocation = useMapStore((state) => state.setSelfLocation);
  const clearSelf = useMapStore((state) => state.clearSelf);
  const users = useMapStore((state) => state.users);
  const setUsers = useMapStore((state) => state.setUsers);

  const [longitudeInput, setLongitudeInput] = useState("");
  const [latitudeInput, setLatitudeInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [dropPinMode, setDropPinMode] = useState(false);

  const client = useMemo(
    () => createSocketClient(accessToken, user.id),
    [accessToken, user.id],
  );

  useEffect(() => {
    client.connect();
    const unsubscribe = client.subscribe((presence) => setUsers(presence.users));
    return () => {
      unsubscribe();
      client.disconnect();
    };
  }, [client, setUsers]);

  useEffect(() => {
    if (self) {
      client.publishLocation({
        longitude: self.longitude,
        latitude: self.latitude,
        status: self.status,
        heading: self.heading,
      });
    }
  }, [client, self]);

  const focusLocation = useCallback(
    (coords: Coordinates & { heading?: number }) => {
      setSelfLocation(coords);
      setLongitudeInput(coords.longitude.toString());
      setLatitudeInput(coords.latitude.toString());
      setFocus({
        center: [coords.longitude, coords.latitude],
        zoom: 14,
        key: Date.now(),
      });
    },
    [setSelfLocation],
  );

  const locateMe = useGeolocation({
    onLocation: focusLocation,
    onError: (message) => setError(message),
  });

  const handleMapClick = useCallback(
    (coords: Coordinates) => {
      if (!dropPinMode) {
        return;
      }
      setSelfLocation(coords);
      setLongitudeInput(coords.longitude.toString());
      setLatitudeInput(coords.latitude.toString());
      setError(null);
    },
    [dropPinMode, setSelfLocation],
  );

  const handleGeolocate = useCallback(
    (coords: Coordinates) => {
      setSelfLocation(coords);
      setLongitudeInput(coords.longitude.toString());
      setLatitudeInput(coords.latitude.toString());
    },
    [setSelfLocation],
  );

  const handleCoordinateSubmit = useCallback(() => {
    const longitude = Number.parseFloat(longitudeInput);
    const latitude = Number.parseFloat(latitudeInput);
    if (Number.isFinite(longitude) && Number.isFinite(latitude)) {
      focusLocation({ longitude, latitude });
      setError(null);
    }
  }, [longitudeInput, latitudeInput, focusLocation]);

  const handleClear = useCallback(() => {
    clearSelf();
    setLongitudeInput("");
    setLatitudeInput("");
    setError(null);
  }, [clearSelf]);

  const handleSelectUser = useCallback((selected: MapUser) => {
    setSelectedUserId(selected.id);
    setFocus({
      center: [selected.longitude, selected.latitude],
      zoom: 15,
      key: Date.now(),
    });
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden">
      {token ? (
        <Suspense
          fallback={
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              Loading map…
            </div>
          }
        >
          <ErrorBoundary>
            <MapCanvas
              token={token}
              viewState={viewState}
              users={users}
              self={self}
              selfColor={user.color}
              focus={focus}
              onViewStateChange={setViewState}
              onMapClick={handleMapClick}
              onGeolocate={handleGeolocate}
            />
          </ErrorBoundary>
        </Suspense>
      ) : (
        <ErrorBoundary>
          <FallbackMap users={users} focus={focus} onMapClick={handleMapClick} />
        </ErrorBoundary>
      )}

      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
        <div className="flex items-start justify-end gap-4">
          <div className="pointer-events-auto flex max-h-full flex-col items-end gap-2 overflow-y-auto">
            <div className="glass-panel flex items-center gap-2 rounded-2xl px-4 py-2.5 shadow-2xl">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-xl"
                style={{ backgroundColor: user.color }}
              >
                <MapPin className="h-4 w-4 text-white" />
              </span>
              <div className="leading-tight">
                <div className="text-sm font-semibold text-white">
                  {user.name}
                </div>
                <div className="text-[11px] text-slate-400">
                  {config.appName} · live
                </div>
              </div>
              <button
                type="button"
                onClick={onLogout}
                title="Sign out"
                aria-label="Sign out"
                className="ml-2 flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-black/20 text-slate-300 transition hover:border-red-400 hover:text-red-400"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
            <LocateMeButton onClick={locateMe} />
            <button
              type="button"
              onClick={() => setDropPinMode((value) => !value)}
              aria-pressed={dropPinMode}
              title="Drop pin mode"
              aria-label="Drop pin mode"
              className={clsx(
                "glass-panel flex items-center gap-2 rounded-2xl px-3 py-2 text-xs font-medium shadow-2xl transition",
                dropPinMode
                  ? "text-white ring-1 ring-indigo-400/50"
                  : "text-slate-300 hover:text-white",
              )}
            >
              <MapPin className="h-4 w-4" />
              {dropPinMode ? "Click map to drop pin" : "Drop pin"}
            </button>
            <UsersPanel
              users={users}
              selfId={user.id}
              selectedUserId={selectedUserId}
              onSelectUser={handleSelectUser}
            />
          </div>
        </div>

        <div className="flex items-end justify-between gap-4">
          <div className="pointer-events-auto flex flex-col gap-2">
            {error && (
              <div className="glass-panel rounded-xl px-3 py-1.5 text-xs text-red-300 shadow-lg">
                {error}
              </div>
            )}
            <CoordinateBar
              longitude={longitudeInput}
              latitude={latitudeInput}
              onLongitudeChange={setLongitudeInput}
              onLatitudeChange={setLatitudeInput}
              onSubmit={handleCoordinateSubmit}
              onClear={handleClear}
            />
          </div>
          <div className="pointer-events-auto">
            <MovementBadge status={self?.status ?? null} />
          </div>
        </div>
      </div>
    </div>
  );
}