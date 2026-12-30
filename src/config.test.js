import { getApiBaseUrl } from "./config";

describe("getApiBaseUrl", () => {
  it("prefers VITE_API_BASE_URL and strips trailing slash", () => {
    expect(
      getApiBaseUrl({ VITE_API_BASE_URL: "https://x.test/api/v1/", BASE_API_URL: "other" }),
    ).toBe("https://x.test/api/v1");
  });
  it("falls back to legacy names, then empty", () => {
    expect(getApiBaseUrl({ BASE_API_URL: "https://legacy.test" })).toBe("https://legacy.test");
    expect(getApiBaseUrl({})).toBe("");
  });
});
