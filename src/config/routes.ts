/**
 * Centralized routes configuration
 * This file contains all the application routes for better maintainability
 */

export const ROUTES = {
  HOME: '/',
  LAB_NIVEL_1: '/lab/nivel-1',
  ROOM_PLAN: '/room-plan1',
  LOGIN: '/login',
  ROOMS: '/rooms',
  ABOUT: '/about',
  // Add more routes as needed
} as const;

// Type for route keys
export type RouteKey = keyof typeof ROUTES;

// Helper function to get route by key
export const getRoute = (key: RouteKey): string => {
  return ROUTES[key];
};
