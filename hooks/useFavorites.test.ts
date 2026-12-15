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
  vi.stubGlobal("window", { explee, dispatchEvent: vi.fn() });
  return { getItem, setItem, explee };
}

it("tracks each saved addition once, without sending preset data", () => {
  const { getItem, explee } = setup();
  setFavorite("existing", "Existing", true);
  expect(explee).not.toHaveBeenCalled();

  setFavorite("new", "New tone", true);
  expect(getItem()).toBe('["existing","new"]');
  setFavorite("new", "New tone", true);
  setFavorite("new", "New tone", false);
  expect(getItem()).toBe('["existing"]');
  expect(explee.mock.calls).toEqual([["add_to_cart"]]);

  setFavorite("new", "New tone", true);
  expect(explee.mock.calls).toEqual([["add_to_cart"], ["add_to_cart"]]);
});

it("does not track when localStorage rejects the write", () => {
  const { setItem, explee } = setup();
  vi.spyOn(console, "error").mockImplementation(() => {});
  setItem.mockImplementation(() => {
    throw new Error("Storage quota exceeded");
  });
  setFavorite("new", "New tone", true);
  expect(setItem).toHaveBeenCalledOnce();
  expect(explee).not.toHaveBeenCalled();
});
