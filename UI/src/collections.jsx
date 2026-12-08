import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "./api.js";
import { useAuth } from "./auth.jsx";

// Favorites (saved in the database) and the Compare tray (kept in the browser),
// shared by every page so the heart / compare buttons stay in sync everywhere.
const CollectionsContext = createContext(null);
const COMPARE_KEY = "ski-compare";
export const MAX_COMPARE = 4;

function loadCompare() {
  try {
    const saved = JSON.parse(localStorage.getItem(COMPARE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function CollectionsProvider({ children }) {
  const { user } = useAuth();
  const [favoriteIds, setFavoriteIds] = useState(new Set());
  const [favoritesLoaded, setFavoritesLoaded] = useState(false);
  const [compareIds, setCompareIds] = useState(loadCompare);

  // Load the user's favorites whenever someone logs in
  useEffect(() => {
    setFavoritesLoaded(false);
    if (!user) {
      setFavoriteIds(new Set());
      return;
    }
    api.getFavorites(user.UserID)
      .then((rows) => setFavoriteIds(new Set(rows.map((r) => r.ResortID))))
      .catch(() => {})
      .finally(() => setFavoritesLoaded(true));
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem(COMPARE_KEY, JSON.stringify(compareIds));
    } catch {
      /* ignore */
    }
  }, [compareIds]);

  const toggleFavorite = useCallback(
    async (resort) => {
      const isFavorite = favoriteIds.has(resort.ResortID);
      try {
        if (isFavorite) {
          await api.removeFavorite(user.UserID, resort.ResortID);
          toast(`Removed ${resort.ResortName} from favorites`);
        } else {
          await api.addFavorite(user.UserID, resort.ResortID);
          toast.success(`Saved ${resort.ResortName} to favorites`);
        }
        setFavoriteIds((current) => {
          const next = new Set(current);
          isFavorite ? next.delete(resort.ResortID) : next.add(resort.ResortID);
          return next;
        });
      } catch (err) {
        toast.error(err.message);
      }
    },
    [favoriteIds, user]
  );

  const toggleCompare = useCallback((resort) => {
    setCompareIds((current) => {
      if (current.includes(resort.ResortID)) return current.filter((id) => id !== resort.ResortID);
      if (current.length >= MAX_COMPARE) {
        toast.error(`You can compare up to ${MAX_COMPARE} resorts at once.`);
        return current;
      }
      return [...current, resort.ResortID];
    });
  }, []);

  return (
    <CollectionsContext.Provider
      value={{ favoriteIds, favoritesLoaded, toggleFavorite, compareIds, setCompareIds, toggleCompare }}
    >
      {children}
    </CollectionsContext.Provider>
  );
}

export const useCollections = () => useContext(CollectionsContext);
