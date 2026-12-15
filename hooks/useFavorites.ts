"use client";

import { useState, useEffect } from "react";
import {
  trackAddToFavorites,
  trackRemoveFromFavorites,
} from "../lib/analytics";

const favoritesChanged = "favorites-changed";

function readFavorites(): string[] {
  const ids: unknown = JSON.parse(localStorage.getItem("favorites") ?? "[]");
  return Array.isArray(ids) && ids.every((id) => typeof id === "string")
    ? ids
    : [];
}

export function setFavorite(
  presetId: string,
  presetName: string,
  add: boolean,
) {
  try {
    // У каждой карточки свой экземпляр хука. Берём актуальный список перед записью.
    const current = readFavorites();
    if (current.includes(presetId) === add) return;

    const next = add
      ? [...current, presetId]
      : current.filter((id) => id !== presetId);
    localStorage.setItem("favorites", JSON.stringify(next));
  } catch (error) {
    console.error("Ошибка сохранения избранных:", error);
    return;
  }

  window.dispatchEvent(new Event(favoritesChanged));
  if (add) {
    trackAddToFavorites(presetId, presetName);
  } else {
    trackRemoveFromFavorites(presetId, presetName);
  }
}

export function useFavorites() {
  const [favorites, setFavorites] = useState<string[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    function refresh(event?: Event) {
      if (
        event instanceof StorageEvent &&
        event.key &&
        event.key !== "favorites"
      ) {
        return;
      }
      try {
        setFavorites(readFavorites());
      } catch (error) {
        console.error("Ошибка загрузки избранных:", error);
      }
    }

    refresh();
    setIsLoaded(true);
    window.addEventListener(favoritesChanged, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(favoritesChanged, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  return { favorites, isLoaded };
}
