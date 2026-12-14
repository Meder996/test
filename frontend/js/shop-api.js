/*
  shop-api.js - every call to the Python backend lives in this file.
  The rest of the frontend never calls fetch() directly.
  Frontend -> Backend -> Database -> Backend -> Frontend.
*/
(function () {
  "use strict";

  // The backend serves this page too, so the API is on the same address.
  const API_BASE = "";

  function messageFrom(body, fallback) {
    if (body && body.detail) {
      if (Array.isArray(body.detail)) {
        return body.detail.map((issue) => issue.msg).join(" ");
      }
      return body.detail;
    }
    return fallback;
  }

  async function request(path, options) {
    const response = await fetch(API_BASE + path, {
      headers: { "Content-Type": "application/json" },
      ...(options || {}),
    });

    let body = null;
    if (response.status !== 204) {
      body = await response.json().catch(() => null);
    }

    if (!response.ok) {
      throw new Error(
        messageFrom(body, `The server answered with error ${response.status}. Please try again.`),
      );
    }
    return body;
  }

  window.ShopAPI = {
    /** All products, or the products that match a search word and a category. */
    listProducts(search, category) {
      const query = new URLSearchParams();
      if (search) query.set("search", search);
      if (category && category !== "All") query.set("category", category);
      const suffix = query.toString() ? `?${query}` : "";
      return request(`/api/products${suffix}`);
    },

    /** The list of categories that the database holds. */
    listCategories() {
      return request("/api/categories");
    },

    /** Saves one checkout as order rows that share one reference. */
    createOrder(order) {
      return request("/api/orders", { method: "POST", body: JSON.stringify(order) });
    },

    /** Reads one order back, with all of its lines. */
    getOrder(reference) {
      return request(`/api/orders/${encodeURIComponent(reference)}`);
    },

    /** Creates an account and signs the new customer in. */
    register(name, email, password) {
      return request("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, password }),
      });
    },

    /** Signs an existing customer in. */
    login(email, password) {
      return request("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
    },

    /** Ends the session on the server. */
    logout() {
      return request("/api/auth/logout", { method: "POST" });
    },

    /** The signed-in customer, or null when nobody is signed in. */
    async currentUser() {
      try {
        const response = await fetch(`${API_BASE}/api/auth/me`);
        return response.ok ? await response.json() : null;
      } catch (error) {
        console.error("Could not check the account:", error);
        return null;
      }
    },
  };
})();
