// Theme Injection Service
// Uses Shopify Admin REST API via direct fetch (SDK-version-independent).
const MOCK_MODE = process.env.MOCK_THEME_API === "true";

// Use the version from env, fallback to 2025-07 (latest stable)
const API_VERSION = process.env.SHOPIFY_API_VERSION || "2025-07";

export class ThemeInjectionService {
  constructor(session) {
    this.shop = session.shop;
    this.accessToken = session.accessToken;
    this.baseUrl = `https://${this.shop}/admin/api/${API_VERSION}`;
  }

  // Authenticated Shopify REST API call helper
  async restCall(method, endpoint, body = null) {
    const url = `${this.baseUrl}/${endpoint}`;

    console.log(`[ThemeService] ${method} ${url}`);

    const options = {
      method,
      headers: {
        "X-Shopify-Access-Token": this.accessToken,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    let res;
    try {
      res = await fetch(url, options);
    } catch (networkErr) {
      console.error(`[ThemeService] Network error calling ${url}:`, networkErr);
      throw new Error(`Network error calling Shopify API: ${networkErr.message}`);
    }

    if (res.status === 404) {
      throw new Error(`Shopify API 404: ${url}`);
    }

    if (!res.ok) {
      const errorBody = await res.text();
      throw new Error(`Shopify API error (${res.status}): ${errorBody}`);
    }

    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      return res.json();
    }
    return {};
  }

  async getThemes() {
    if (MOCK_MODE) {
      console.log("[Mock] getThemes()");
      return [
        { id: "mock-1", name: "Dawn (Live)", role: "main" },
        { id: "mock-2", name: "Sense (Draft)", role: "unpublished" },
      ];
    }

    try {
      const data = await this.restCall("GET", "themes.json");
      return data.themes || [];
    } catch (error) {
      console.error("Detailed error fetching themes:", error);
      throw new Error(`Failed to fetch themes from Shopify API. Message: ${error.message}`);
    }
  }

  async checkDuplicate(themeId, handle) {
    if (MOCK_MODE) {
      console.log(`[Mock] checkDuplicate(themeId: ${themeId}, handle: ${handle})`);
      return false;
    }

    try {
      const encodedKey = encodeURIComponent(`sections/${handle}.liquid`);
      await this.restCall("GET", `themes/${themeId}/assets.json?asset[key]=${encodedKey}`);
      return true; // 200 → file exists
    } catch (error) {
      // 404 means the asset doesn't exist (not yet installed)
      if (error.message.includes("404")) return false;
      console.error("Error checking duplicate:", error);
      return false;
    }
  }

  async installSection(themeId, section) {
    const { blockHandle, liquidCode, cssCode, jsCode } = section;

    if (!blockHandle || !liquidCode) {
      throw new Error("Section is missing required code or handle.");
    }

    // Bundle CSS + JS inline in the Liquid file
    let finalLiquid = "";
    if (cssCode) finalLiquid += `<style>\n${cssCode}\n</style>\n`;
    if (jsCode) finalLiquid += `<script>\n(function(){\n${jsCode}\n})();\n</script>\n`;
    finalLiquid += liquidCode;

    if (MOCK_MODE) {
      console.log(`[Mock] installSection(themeId: ${themeId}) sections/${blockHandle}.liquid`);
      return true;
    }

    // Shopify REST Assets API: PUT /admin/api/{version}/themes/{id}/assets.json
    await this.restCall("PUT", `themes/${themeId}/assets.json`, {
      asset: {
        key: `sections/${blockHandle}.liquid`,
        value: finalLiquid,
      },
    });

    console.log(`[ThemeService] Installed sections/${blockHandle}.liquid to theme ${themeId}`);
    return true;
  }

  async updateSection(themeId, section) {
    if (MOCK_MODE) console.log(`[Mock] updateSection(themeId: ${themeId})`);
    return this.installSection(themeId, section);
  }

  async uninstallSection(themeId, handle) {
    const assetKey = `sections/${handle}.liquid`;

    if (MOCK_MODE) {
      console.log(`[Mock] uninstallSection(themeId: ${themeId}) ${assetKey}`);
      return true;
    }

    try {
      const encodedKey = encodeURIComponent(assetKey);
      await this.restCall(
        "DELETE",
        `themes/${themeId}/assets.json?asset[key]=${encodedKey}`
      );
    } catch (err) {
      if (!err.message.includes("404")) {
        console.error(`Error deleting ${assetKey}:`, err);
      }
    }

    return true;
  }

  async verifyInstallation(themeId, handle) {
    return this.checkDuplicate(themeId, handle);
  }
}
