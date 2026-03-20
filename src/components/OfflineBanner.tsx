import { WifiOff, Wifi } from 'lucide-react';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { useState, useEffect } from 'react';

export function OfflineBanner() {
  const { online } = useNetworkStatus();
  const [showReconnected, setShowReconnected] = useState(false);
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    if (!online) {
      setWasOffline(true);
    }

    if (online && wasOffline) {
      setShowReconnected(true);
      const timeout = setTimeout(() => {
        setShowReconnected(false);
        setWasOffline(false);
      }, 3000);

      return () => clearTimeout(timeout);
    }
  }, [online, wasOffline]);

  if (online && !showReconnected) {
    return null;
  }

  if (showReconnected) {
    return (
      <div className="fixed top-0 left-0 right-0 bg-green-500 text-white py-2 px-4 z-50 animate-slide-down">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2">
          <Wifi className="w-4 h-4" />
          <span className="text-sm font-medium">Connection restored</span>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed top-0 left-0 right-0 bg-red-500 text-white py-2 px-4 z-50">
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2">
        <WifiOff className="w-4 h-4" />
        <span className="text-sm font-medium">No internet connection</span>
        <span className="text-xs opacity-90">Some features may be unavailable</span>
      </div>
    </div>
  );
}
