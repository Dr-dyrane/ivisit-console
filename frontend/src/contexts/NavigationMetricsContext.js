import { createContext, useContext } from 'react';
// Deliberately dependency-light: route tests can mount a controller without
// bootstrapping an authenticated shell, and then publishing becomes a no-op.
export const NavigationMetricsContext = createContext({});
export const useNavigationMetrics = () => useContext(NavigationMetricsContext);
