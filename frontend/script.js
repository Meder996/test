const state = {
  products: [],
  categories: [],
  activeCategory: "All",
  search: "",
  cart: {},
};

const elements = {
  grid: document.querySelector("#product-grid"),
  categories: document.querySelector("#category-list"),
  search: document.querySelector("#product-search"),
  resultCount: document.querySelector("#result-count"),
  shopNotice: document.querySelector("#shop-notice"),
  cartDialog: document.querySelector("#cart-dialog"),
  cartCount: document.querySelector("#cart-count"),
  dialogCartCount: document.querySelector("#dialog-cart-count"),
  cartLines: document.querySelector("#cart-lines"),
  cartEmpty: document.querySelector("#cart-empty"),
  cartSummary: document.querySelector("#cart-summary"),
  subtotal: document.querySelector("#cart-subtotal"),
  checkoutForm: document.querySelector("#checkout-form"),
  checkoutTotal: document.querySelector("#checkout-total"),
  checkoutError: document.querySelector("#checkout-error"),
  placeOrder: document.querySelector("#place-order"),
  confirmation: document.querySelector("#order-confirmation"),
  confirmationCopy: document.querySelector("#confirmation-copy"),
  accountDialog: document.querySelector("#account-dialog"),
  accountLabel: document.querySelector("#account-label"),
  accountSignedOut: document.querySelector("#account-signed-out"),
  accountSignedIn: document.querySelector("#account-signed-in"),
  accountName: document.querySelector("#account-name"),
  accountEmail: document.querySelector("#account-email"),
  signInForm: document.querySelector("#sign-in-form"),
  registerForm: document.querySelector("#register-form"),
  signInSwitch: document.querySelector("#sign-in-switch"),
  registerSwitch: document.querySelector("#register-switch"),
};

state.user = null;

function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem("common-ground-cart") || "{}");
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) {
      throw new Error("Saved bag has an unexpected format.");
    }
    return Object.fromEntries(
      Object.entries(saved).filter(
        ([id, quantity]) => typeof id === "string" && Number.isInteger(quantity) && quantity > 0,
      ),
    );
  } catch (error) {
    console.error("Could not restore the saved bag:", error);
    return {};
  }
}

state.cart = readCart();

function money(cents) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

function saveCart() {
  try {
    localStorage.setItem("common-ground-cart", JSON.stringify(state.cart));
  } catch (error) {
    console.error("Could not save the bag in this browser:", error);
    showNotice("Your bag is available for this visit, but could not be saved in this browser.");
  }
}

function showNotice(message) {
  elements.shopNotice.textContent = message;
  elements.shopNotice.hidden = false;
}

function clearNotice() {
  elements.shopNotice.textContent = "";
  elements.shopNotice.hidden = true;
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function getVisibleProducts() {
  const search = state.search.trim().toLocaleLowerCase();
  return state.products.filter((product) => {
    const categoryMatches = state.activeCategory === "All" || product.category === state.activeCategory;
    const searchMatches =
      !search ||
      `${product.name} ${product.description} ${product.category}`.toLocaleLowerCase().includes(search);
    return categoryMatches && searchMatches;
  });
}

function renderCategories() {
  elements.categories.replaceChildren();
  ["All", ...state.categories].forEach((category) => {
    const button = makeElement("button", "category-chip", category);
    button.type = "button";
    button.classList.toggle("is-active", state.activeCategory === category);
    button.setAttribute("aria-pressed", String(state.activeCategory === category));
    button.addEventListener("click", () => {
      state.activeCategory = category;
      renderCategories();
      renderProducts();
    });
    elements.categories.append(button);
  });
}

function renderProducts() {
  const products = getVisibleProducts();
  elements.grid.replaceChildren();
  elements.resultCount.textContent = `${products.length} ${products.length === 1 ? "find" : "finds"}`;

  if (products.length === 0) {
    const empty = makeElement("p", "notice", "Nothing in this little corner just yet. Try another search.");
    elements.grid.append(empty);
    return;
  }

  products.forEach((product) => {
    const card = makeElement("article", "product-card");
    const imageWrap = makeElement("div", "product-image-wrap");
    const image = makeElement("img", "product-image");
    image.src = product.image_url;
    image.alt = product.name;
    image.loading = "lazy";
    image.addEventListener(
      "error",
      () => {
        image.hidden = true;
        imageWrap.classList.add("image-unavailable");
        imageWrap.setAttribute("aria-label", `${product.name} photo unavailable`);
      },
      { once: true },
    );

    const badge = makeElement("span", "product-category", product.category);
    const addButton = makeElement(
      "button",
      "add-to-bag",
      product.stock > 0 ? "Add to bag +" : "Out of stock",
    );
    addButton.type = "button";
    addButton.dataset.productId = product.id;
    addButton.disabled = product.stock < 1;
    addButton.setAttribute(
      "aria-label",
      product.stock > 0 ? `Add ${product.name} to your bag` : `${product.name} is out of stock`,
    );
    imageWrap.append(image, badge, addButton);

    const info = makeElement("div", "product-info");
    const titleRow = makeElement("div", "product-title-row");
    titleRow.append(
      makeElement("h3", "", product.name),
      makeElement("span", "product-price", money(product.price_cents)),
    );
    info.append(titleRow, makeElement("p", "product-description", product.description));
    if (product.stock > 0 && product.stock < 6) {
      info.append(makeElement("p", "product-stock", `Only ${product.stock} left`));
    }
    card.append(imageWrap, info);
    elements.grid.append(card);
  });
}

function cartQuantities() {
  return Object.values(state.cart).reduce((sum, quantity) => sum + quantity, 0);
}

function updateCartCount() {
  const quantity = cartQuantities();
  elements.cartCount.textContent = String(quantity);
  elements.dialogCartCount.textContent = `(${quantity})`;
}

function productById(id) {
  return state.products.find((product) => product.id === id);
}

function addToCart(productId) {
  const product = productById(productId);
  if (!product) return;
  const quantity = state.cart[productId] || 0;
  if (quantity >= product.stock || quantity >= 20) {
    showNotice(`There are only ${product.stock} ${product.name} available.`);
    return;
  }
  state.cart[productId] = quantity + 1;
  saveCart();
  updateCartCount();
  renderCart();
  showNotice(`${product.name} added to your bag.`);
}

function renderCart() {
  const entries = Object.entries(state.cart).filter(([id, quantity]) => productById(id) && quantity > 0);
  elements.cartLines.replaceChildren();
  let total = 0;

  entries.forEach(([id, quantity]) => {
    const product = productById(id);
    total += product.price_cents * quantity;

    const line = makeElement("article", "cart-line");
    const image = makeElement("img");
    image.src = product.image_url;
    image.alt = "";
    image.loading = "lazy";
    image.addEventListener("error", () => image.remove(), { once: true });

    const details = makeElement("div", "cart-line-details");
    details.append(
      makeElement("p", "cart-line-name", product.name),
      makeElement("p", "cart-line-price", money(product.price_cents)),
    );
    const controls = makeElement("div", "quantity-controls");
    const decrease = makeElement("button", "", "−");
    decrease.type = "button";
    decrease.dataset.cartAction = "decrease";
    decrease.dataset.productId = id;
    decrease.setAttribute("aria-label", `Remove one ${product.name}`);
    const quantityText = makeElement("span", "", String(quantity));
    const increase = makeElement("button", "", "+");
    increase.type = "button";
    increase.dataset.cartAction = "increase";
    increase.dataset.productId = id;
    increase.disabled = quantity >= product.stock || quantity >= 20;
    increase.setAttribute("aria-label", `Add one ${product.name}`);
    controls.append(decrease, quantityText, increase);
    const remove = makeElement("button", "remove-item", "Remove");
    remove.type = "button";
    remove.dataset.cartAction = "remove";
    remove.dataset.productId = id;
    details.append(controls, remove);

    line.append(image, details, makeElement("p", "cart-line-total", money(product.price_cents * quantity)));
    elements.cartLines.append(line);
  });

  const hasItems = entries.length > 0;
  elements.cartEmpty.hidden = hasItems;
  elements.cartSummary.hidden = !hasItems;
  elements.checkoutForm.hidden = !hasItems;
  elements.subtotal.textContent = money(total);
  elements.checkoutTotal.textContent = money(total);
  updateCartCount();
}

function changeCart(productId, action) {
  const product = productById(productId);
  const quantity = state.cart[productId] || 0;
  if (!product || !quantity) return;

  if (action === "remove" || (action === "decrease" && quantity === 1)) {
    delete state.cart[productId];
  } else if (action === "decrease") {
    state.cart[productId] = quantity - 1;
  } else if (action === "increase") {
    if (quantity >= product.stock || quantity >= 20) {
      elements.checkoutError.textContent = `There are only ${product.stock} ${product.name} available.`;
      elements.checkoutError.hidden = false;
      return;
    }
    state.cart[productId] = quantity + 1;
  }

  elements.checkoutError.hidden = true;
  saveCart();
  renderCart();
}

function showAccountForm(formName) {
  const showRegister = formName === "register";
  elements.signInForm.hidden = showRegister;
  elements.registerForm.hidden = !showRegister;
  elements.signInSwitch.hidden = !showRegister;
  elements.registerSwitch.hidden = showRegister;
  elements.signInForm.querySelector(".checkout-error").hidden = true;
  elements.registerForm.querySelector(".checkout-error").hidden = true;
}

function renderAccount() {
  const user = state.user;
  elements.accountLabel.textContent = user ? user.name.split(" ")[0] : "Sign in";
  elements.accountSignedOut.hidden = Boolean(user);
  elements.accountSignedIn.hidden = !user;

  if (user) {
    elements.accountName.textContent = user.name;
    elements.accountEmail.textContent = user.email;
    const form = elements.checkoutForm;
    if (!form.customer_name.value) form.customer_name.value = user.name;
    if (!form.customer_email.value) form.customer_email.value = user.email;
  }
}

async function loadAccount() {
  try {
    const response = await fetch("/api/auth/me");
    state.user = response.ok ? await response.json() : null;
  } catch (error) {
    console.error("Could not check the account:", error);
    state.user = null;
  }
  renderAccount();
}

async function submitAccount(event, path) {
  event.preventDefault();
  const form = event.currentTarget;
  const errorBox = form.querySelector(".checkout-error");
  const submitButton = form.querySelector("button[type=submit]");
  errorBox.hidden = true;
  submitButton.disabled = true;

  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = Array.isArray(result.detail)
        ? result.detail.map((issue) => issue.msg).join(" ")
        : result.detail;
      throw new Error(message || "Your account request could not be completed. Please try again.");
    }

    state.user = result;
    form.reset();
    showAccountForm("sign-in");
    renderAccount();
    elements.accountDialog.close();
    showNotice(`Signed in as ${result.name} (${result.email}).`);
  } catch (error) {
    console.error("Could not complete the account request:", error);
    errorBox.textContent = error.message;
    errorBox.hidden = false;
  } finally {
    submitButton.disabled = false;
  }
}

async function signOut() {
  try {
    await fetch("/api/auth/logout", { method: "POST" });
  } catch (error) {
    console.error("Could not sign out:", error);
  }
  state.user = null;
  elements.checkoutForm.customer_name.value = "";
  elements.checkoutForm.customer_email.value = "";
  renderAccount();
  elements.accountDialog.close();
  showNotice("You are signed out.");
}

async function loadShop() {
  try {
    const [productsResponse, categoriesResponse] = await Promise.all([
      fetch("/api/products"),
      fetch("/api/categories"),
    ]);
    if (!productsResponse.ok || !categoriesResponse.ok) {
      throw new Error("The shop catalog could not be loaded.");
    }
    state.products = await productsResponse.json();
    state.categories = await categoriesResponse.json();
    state.cart = Object.fromEntries(
      Object.entries(state.cart).filter(([id, quantity]) => {
        const product = productById(id);
        return product && quantity <= product.stock;
      }),
    );
    saveCart();
    renderCategories();
    renderProducts();
    renderCart();
  } catch (error) {
    console.error("Could not load the shop:", error);
    showNotice("We couldn't load the collection just now. Please refresh the page to try again.");
    elements.resultCount.textContent = "Collection unavailable";
  }
}

async function placeOrder(event) {
  event.preventDefault();
  if (Object.keys(state.cart).length === 0) return;

  elements.checkoutError.hidden = true;
  elements.placeOrder.disabled = true;
  elements.placeOrder.firstChild.textContent = "Placing your order… ";

  const formData = new FormData(elements.checkoutForm);
  const payload = {
    customer_name: formData.get("customer_name"),
    customer_email: formData.get("customer_email"),
    shipping_address: formData.get("shipping_address"),
    items: Object.entries(state.cart).map(([product_id, quantity]) => ({ product_id, quantity })),
  };

  try {
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (!response.ok) {
      const message = Array.isArray(result.detail)
        ? result.detail.map((issue) => issue.msg).join(" ")
        : result.detail;
      throw new Error(message || "Your order could not be placed. Please try again.");
    }

    state.cart = {};
    saveCart();
    await loadShop();
    elements.checkoutForm.hidden = true;
    elements.cartSummary.hidden = true;
    elements.cartLines.hidden = true;
    elements.cartEmpty.hidden = true;
    elements.confirmationCopy.textContent = `Order #${result.order_id} is confirmed for ${money(result.total_cents)}. A confirmation would be sent to ${payload.customer_email}. No payment was collected.`;
    elements.confirmation.hidden = false;
  } catch (error) {
    console.error("Could not place the order:", error);
    elements.checkoutError.textContent = error.message || "Your order could not be placed. Please try again.";
    elements.checkoutError.hidden = false;
  } finally {
    elements.placeOrder.disabled = false;
    elements.placeOrder.firstChild.textContent = "Place order ";
  }
}

elements.search.addEventListener("input", (event) => {
  state.search = event.target.value;
  renderProducts();
});

elements.grid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-product-id]");
  if (button && !button.disabled) addToCart(button.dataset.productId);
});

elements.cartLines.addEventListener("click", (event) => {
  const button = event.target.closest("[data-cart-action]");
  if (button) changeCart(button.dataset.productId, button.dataset.cartAction);
});

document.querySelector("#open-cart").addEventListener("click", () => {
  renderCart();
  elements.cartDialog.showModal();
});
document.querySelector("#close-cart").addEventListener("click", () => elements.cartDialog.close());
document.querySelector("#keep-shopping").addEventListener("click", () => elements.cartDialog.close());
document.querySelector("#continue-shopping").addEventListener("click", () => {
  elements.confirmation.hidden = true;
  elements.cartLines.hidden = false;
  elements.checkoutForm.reset();
  elements.cartDialog.close();
});
elements.cartDialog.addEventListener("click", (event) => {
  if (event.target === elements.cartDialog) elements.cartDialog.close();
});
elements.checkoutForm.addEventListener("submit", placeOrder);

document.querySelector("#open-account").addEventListener("click", () => {
  renderAccount();
  elements.accountDialog.showModal();
});
document.querySelector("#close-account").addEventListener("click", () => elements.accountDialog.close());
document.querySelector("#show-register").addEventListener("click", () => showAccountForm("register"));
document.querySelector("#show-sign-in").addEventListener("click", () => showAccountForm("sign-in"));
document.querySelector("#sign-out").addEventListener("click", signOut);
elements.accountDialog.addEventListener("click", (event) => {
  if (event.target === elements.accountDialog) elements.accountDialog.close();
});
elements.signInForm.addEventListener("submit", (event) => submitAccount(event, "/api/auth/login"));
elements.registerForm.addEventListener("submit", (event) => submitAccount(event, "/api/auth/register"));

renderCart();
loadAccount();
loadShop();