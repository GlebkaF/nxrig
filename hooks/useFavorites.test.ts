import { afterEach, expect, it, vi } from "vitest";
import { setFavorite } from "./useFavorites";

vi.mock("../lib/env", () => ({ isProduction: true, isDevelopment: false }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function setup() {
  let stored = '["existing"]';
  const getItem = () => stored;
  const setItem = vi.fn((_key: string, value: string) => {
    stored = value;
  });
  const explee = vi.fn();
  vi.stubGlobal("localStorage", { getItem, setItem });
  const dataLayer: unknown[] = [];
  vi.stubGlobal("window", { explee, dataLayer, dispatchEvent: vi.fn() });
  return { getItem, setItem, explee, dataLayer };
}

it("tracks saved favorites as engagement without reporting cart events", () => {
  const { getItem, explee, dataLayer } = setup();
  setFavorite("existing", "Existing", true);
  expect(explee).not.toHaveBeenCalled();

  setFavorite("new", "New tone", true);
  expect(getItem()).toBe('["existing","new"]');
  setFavorite("new", "New tone", true);
  setFavorite("new", "New tone", false);
  expect(getItem()).toBe('["existing"]');

  setFavorite("new", "New tone", true);
  expect(dataLayer).toEqual([
    expect.objectContaining({ event_action: "add_to_favorites" }),
    expect.objectContaining({ event_action: "remove_from_favorites" }),
    expect.objectContaining({ event_action: "add_to_favorites" }),
  ]);
  expect(explee).not.toHaveBeenCalled();
});

it("does not track when localStorage rejects the write", () => {
  const { setItem, explee, dataLayer } = setup();
  vi.spyOn(console, "error").mockImplementation(() => {});
  setItem.mockImplementation(() => {
    throw new Error("Storage quota exceeded");
  });
  setFavorite("new", "New tone", true);
  expect(setItem).toHaveBeenCalledOnce();
  expect(dataLayer).toHaveLength(0);
  expect(explee).not.toHaveBeenCalled();
});
